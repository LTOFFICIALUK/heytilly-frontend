"use client"

import { useEffect, useState } from "react"
import { BRAND } from "../config/brand"
import type { HotCoin } from "./use-hot"

// HeyTilly's own coin, $tilly: the coin every staged example on the site uses.
// Its address comes only from NEXT_PUBLIC_TOKEN_MINT. Until that is set, and whenever its market
// can't be read, the coin carries no figures at all and the examples speak without numbers.
export const TILLY_LOGO = "/heytilly-icon-512.png"
export const TILLY_BASE: HotCoin = { ca: BRAND.ca || "tilly", ticker: BRAND.ticker, name: "Tilly", image: TILLY_LOGO, priceUsd: null, marketCap: null, change1h: null, change24h: null, volume24h: null }

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null)

export const useTilly = (every = 45000) => {
  const [coin, setCoin] = useState<HotCoin>(TILLY_BASE)
  const [at, setAt] = useState("")
  useEffect(() => {
    if (!BRAND.ca) return
    let stop = false
    const load = async () => {
      try {
        const response = await fetch(`/api/coins?q=${encodeURIComponent(BRAND.ca)}`, { cache: "no-store" })
        const body = (await response.json()) as { coins?: Record<string, unknown>[] }
        const hit = (body.coins ?? []).find((c) => c.ca === BRAND.ca)
        if (stop) return
        const cap = hit ? num(hit.marketCap) : null
        if (hit && cap) {
          setCoin({ ...TILLY_BASE, priceUsd: num(hit.priceUsd), marketCap: cap, change1h: num(hit.change1h), change24h: num(hit.change24h), volume24h: num(hit.volume24h) })
          setAt(new Date().toISOString())
        } else {
          setCoin(TILLY_BASE)
          setAt("")
        }
      } catch {
        if (!stop) {
          setCoin(TILLY_BASE)
          setAt("")
        }
      }
    }
    load()
    const timer = window.setInterval(load, every)
    return () => {
      stop = true
      window.clearInterval(timer)
    }
  }, [every])
  return { tilly: coin, live: Boolean(coin.marketCap), at }
}
