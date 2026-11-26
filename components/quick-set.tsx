"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { apiSend } from "../lib/api"
import { compact, nextLevel, usd } from "../lib/fmt"
import { CoinImg } from "./coin"

// The real set-up in three moves: coin, level, call or text. It hands over to /app,
// which checks the number and arms the alert.
export type QuickCoin = { ca: string; ticker: string; name: string; image?: string | null; marketCap?: number | null }

const QuickSet = ({ coin, onCoin }: { coin: QuickCoin | null; onCoin: (c: QuickCoin) => void }) => {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<QuickCoin[]>([])
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState("")
  const [via, setVia] = useState<"call" | "sms">("call")
  const [searching, setSearching] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const l = nextLevel(coin?.marketCap ?? null)
    setLevel(l ? compact(l) : "")
  }, [coin?.ca, coin?.marketCap])

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setHits([])
      return
    }
    const t = window.setTimeout(async () => {
      setSearching(true)
      const r = await apiSend(`coins?q=${encodeURIComponent(q)}`, undefined, "GET")
      setSearching(false)
      setHits(Array.isArray(r.payload.coins) ? (r.payload.coins as QuickCoin[]).slice(0, 6) : [])
      setOpen(true)
    }, 260)
    return () => window.clearTimeout(t)
  }, [query])

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [])

  const go = (e: React.FormEvent) => {
    e.preventDefault()
    if (!coin) return
    const q = new URLSearchParams({ ca: coin.ca, via })
    if (level.trim()) q.set("level", level.trim())
    router.push(`/app?${q.toString()}`)
  }

  return (
    <form className="qs" onSubmit={go} aria-label="Set an alert">
      <div className="qs-row" ref={box}>
        <label className="qs-k" htmlFor="qs-coin">Coin</label>
        <div className="qs-box">
          {coin ? <CoinImg coin={coin} size={22} /> : null}
          <input
            id="qs-coin"
            className="qs-input"
            placeholder={coin ? `$${coin.ticker}` : "Ticker, name or contract address"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => hits.length && setOpen(true)}
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls="qs-hits"
          />
          {searching ? <span className="qs-note">Searching</span> : coin && !query ? <span className="qs-note num">{usd(coin.marketCap)} now</span> : null}
        </div>
        {open && hits.length ? (
          <ul className="qs-hits" id="qs-hits" role="listbox">
            {hits.map((h) => (
              <li key={h.ca}>
                <button type="button" role="option" aria-selected={coin?.ca === h.ca} onClick={() => { onCoin(h); setQuery(""); setOpen(false) }}>
                  <CoinImg coin={h} size={24} />
                  <b>${h.ticker}</b>
                  <span>{h.name}</span>
                  <em className="num">{usd(h.marketCap)}</em>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="qs-row">
        <label className="qs-k" htmlFor="qs-level">Market cap</label>
        <div className="qs-box">
          <span className="qs-unit" aria-hidden="true">$</span>
          <input id="qs-level" className="qs-input num" value={level} onChange={(e) => setLevel(e.target.value)} placeholder="5M" autoComplete="off" />
        </div>
      </div>
      <div className="qs-row">
        <span className="qs-k" id="qs-via">Reach me by</span>
        <div className="seg" role="radiogroup" aria-labelledby="qs-via">
          <button type="button" role="radio" aria-checked={via === "call"} className={via === "call" ? "on" : ""} onClick={() => setVia("call")}>Call from Mia</button>
          <button type="button" role="radio" aria-checked={via === "sms"} className={via === "sms" ? "on" : ""} onClick={() => setVia("sms")}>Text</button>
        </div>
      </div>
      <button className="btn block" type="submit" disabled={!coin}>Set this alert</button>
    </form>
  )
}

export default QuickSet
