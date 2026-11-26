"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { BRAND, TIERS } from "../config/brand"
import { clock, compact, pct, usd } from "../lib/fmt"
import { buildAsks, buildCall, pickExample, type Turn } from "../lib/script"
import CallScreen from "./call-screen"
import { CoinImg, SolMark, coinSrc } from "./coin"
import { useGoodCoins } from "./coin-check"
import Device from "./device"
import Floor from "./floor"
import QuickSet, { type QuickCoin } from "./quick-set"
import { TalkButton } from "./talk"
import Tokens from "./tokens"
import { useHot, type HotCoin } from "./use-hot"

const CHAPTERS = [
  { id: "ring", title: "", body: "" },
  { id: "answer", title: "You pick up. She tells you.", body: "A real phone call, the second your level hits. Mia opens with the coin and the number, in plain words." },
  { id: "ask", title: "Then you just talk.", body: "She stays on the line. Ask what you'd ask a friend who's watching the chart for you." },
  { id: "reply", title: "She answers with live numbers.", body: "Mia reads the market while you're talking. Market cap, price, volume and the move, as they are right now." },
  { id: "next", title: "Set the next alert by saying it.", body: "Tell her a level. She sets it before you hang up, and rings again when it hits." },
]

const FAQ = [
  { q: "Is this a real phone call?", a: "Yes. Your phone rings like any other call. Pick up and Mia is on the line, talking and listening in real time." },
  { q: "Which coins can Mia watch?", a: "Any Solana coin with a live pair on DexScreener. Search by ticker or name, or paste the contract address." },
  { q: "What can I ask her?", a: "Anything about the coin's numbers: market cap, price, volume and how it has moved. You can also set a new alert or switch to texts, just by saying it." },
  { q: "Does Mia give financial advice?", a: "She reads you the numbers and keeps you company on the chart. What you do with them is always your call." },
  { q: "What does it cost?", a: "One alert a week is free, with no wallet needed. Holders get more alerts. Linking Phantom is a signed message, never a transaction." },
  { q: "How do I stop the calls?", a: "Press 9 during a call, reply STOP to a text, or use Stop everything in your settings. It takes effect straight away." },
]

const useChapter = (count: number) => {
  const refs = useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = useState(0)
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const line = window.innerHeight * (window.innerWidth < 900 ? 0.8 : 0.6)
      let next = 0
      refs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top < line) next = i
      })
      setActive(Math.min(count - 1, next))
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
      cancelAnimationFrame(raf)
    }
  }, [count])
  return { refs, active }
}

const srcOf = (c: HotCoin) => coinSrc(c)

const Landing = () => {
  const { coins: all, at, ready } = useHot(45000)
  const coins = useGoodCoins(all, srcOf)
  // The example coin is held for the visit so the conversation doesn't change under the reader.
  const [exampleCa, setExampleCa] = useState<string | null>(null)
  useEffect(() => {
    if (!exampleCa && coins.length >= Math.min(4, all.length) && coins.length) setExampleCa(pickExample(coins)?.ca ?? null)
  }, [coins, all.length, exampleCa])
  const example = useMemo(() => coins.find((c) => c.ca === exampleCa) ?? null, [coins, exampleCa])
  const call = useMemo(() => (example ? buildCall(example) : null), [example])
  const asks = useMemo(() => (example ? buildAsks(example) : []), [example])
  const stamp = at ? `Example call. DexScreener prices at ${clock(at)}.` : ""

  const { refs, active } = useChapter(CHAPTERS.length)
  const turns = useMemo(() => {
    if (!call) return [] as Turn[]
    return call.chapters.slice(0, active + 1).flat()
  }, [call, active])

  const answer = useCallback(() => {
    refs.current[1]?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })
  }, [refs])

  const [quick, setQuick] = useState<QuickCoin | null>(null)
  useEffect(() => {
    if (!quick && example) setQuick(example)
  }, [example, quick])

  const [ask, setAsk] = useState(0)
  // floating tokens: skip the example coin and look-alikes (same first word in the name)
  const floaters = useMemo(() => {
    const seen = new Set<string>()
    return coins.filter((c) => {
      const key = c.name.trim().toLowerCase().split(/\s+/)[0]
      if (c.ca === exampleCa || seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [coins, exampleCa])
  const board = coins.slice(0, 7)

  const stats = example && call
    ? [
        { k: "Now", v: call.nowLabel },
        ...(call.moveLabel ? [{ k: call.moveLabel.endsWith("1h") ? "1h" : "24h", v: call.moveLabel.split(" ")[0], up: true }] : []),
        { k: "Vol 24h", v: usd(example.volume24h) },
      ]
    : []

  const screen = (interactive: boolean) => (
    <CallScreen
      mode={!example ? "idle" : active === 0 ? "ringing" : "live"}
      idleLine={ready ? "Live prices are loading." : "Connecting to live prices."}
      coin={example}
      reason={call ? `Past your ${call.levelLabel} level` : ""}
      stats={stats}
      turns={turns}
      set={active >= 4 && example && call ? { title: "New alert set", line: `$${example.ticker} at ${call.nextLabel} market cap. Mia calls.` } : null}
      stamp={stamp}
      onAnswer={interactive ? answer : undefined}
    />
  )

  return (
    <div className="landing">
      <section className="call" id="call" aria-label="How a call from Mia goes">
        <div className="stage">
          <Floor shot="hero" ringing={active === 0 && Boolean(example)} target=".device" />
          <Tokens coins={floaters} />
          <Device shot="hero" priority mirror={screen(false)}>{screen(true)}</Device>
        </div>
        <div className="chapters">
          <article className="chapter chapter-hero" ref={(el) => { refs.current[0] = el }}>
            <h1>Your coin moves.<br />Mia calls.</h1>
            <p className="lede">Set a level on any Solana coin. When it hits, Mia phones you, tells you, and stays on the line for your questions.</p>
            <div className="cta-row">
              <TalkButton />
              <Link className="btn ghost" href="/app">Set an alert</Link>
            </div>
            <p className="hero-note"><SolMark /> Any Solana coin. One alert a week is free.</p>
          </article>
          {CHAPTERS.slice(1).map((c, i) => {
            const lines = call?.chapters[i + 1] ?? []
            return (
              <article key={c.id} className={`chapter${active === i + 1 ? " on" : ""}`} ref={(el) => { refs.current[i + 1] = el }}>
                <h2>{c.title}</h2>
                <p className="lede">{c.body}</p>
                {lines.length ? (
                  <div className="said">
                    {lines.map((t) => (
                      <p key={t.text} className={t.role}><span>{t.role === "mia" ? "Mia" : "You"}</span>{t.text}</p>
                    ))}
                  </div>
                ) : null}
                {i === 0 && stamp ? <p className="stamp">{stamp} Numbers are live. The caller is an example.</p> : null}
              </article>
            )
          })}
        </div>
      </section>

      <section className="band alert-band" id="alert">
        <div className="band-head">
          <h2>Set a level. Put the phone down.</h2>
          <p className="lede">Pick a coin, say where you want the call, choose call or text. Mia watches it from there.</p>
        </div>
        <div className="alert-grid">
          <QuickSet coin={quick} onCoin={setQuick} />
          <div className="board">
            <div className="board-head">
              <span>Moving on Solana</span>
              <span className="num">{at ? `DexScreener ${clock(at)}` : ""}</span>
            </div>
            {board.length ? (
              <ul className="board-rows">
                {board.map((c) => (
                  <li key={c.ca}>
                    <button type="button" className={quick?.ca === c.ca ? "on" : ""} onClick={() => setQuick(c)} aria-label={`Use $${c.ticker} in the alert`}>
                      <CoinImg coin={c} size={36} />
                      <span className="board-name"><b>${c.ticker}</b><small>{c.name}</small></span>
                      <span className="board-cap num">{usd(c.marketCap)}</span>
                      <span className={`board-move num${c.change1h != null && c.change1h > 0 ? " up" : ""}`}>{c.change1h != null ? pct(c.change1h) : ""}</span>
                      <span className="board-vol num">{usd(c.volume24h)}<small>24h vol</small></span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="board-wait" role="status">
                {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skel row" />)}
                <span className="sr-only">Loading live coins</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="band ask-band" id="ask">
        <div className="ask-grid">
          <div className="ask-copy">
            <h2>Ask her like you'd ask a friend.</h2>
            <p className="lede">Tap a question. The answer on the phone is built from this minute's numbers{example ? ` for $${example.ticker}` : ""}.</p>
            <ul className="asks">
              {asks.map((a, i) => (
                <li key={a.q}>
                  <button type="button" className={ask === i ? "on" : ""} onClick={() => setAsk(i)} onMouseEnter={() => setAsk(i)} onFocus={() => setAsk(i)}>
                    <span>{a.q}</span>
                    <small>{a.reads}</small>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="ask-stage">
            <Device shot="front">
              <CallScreen
                mode={example && asks.length ? "live" : "idle"}
                idleLine="Live prices are loading."
                coin={example}
                turns={asks[ask] ? [{ role: "you", text: asks[ask].q }, { role: "mia", text: asks[ask].a }] : []}
                stamp={stamp}
              />
            </Device>
          </div>
        </div>
      </section>

      <section className="band tiers-band" id="holders">
        <div className="band-head">
          <h2>Hold more, hear from Mia more.</h2>
          <p className="lede">Everyone starts with one alert a week. Holders get a bigger allowance, read from Phantom with a signed message.</p>
        </div>
        <div className="tiers" role="table" aria-label="Holder tiers">
          <div className="tiers-row tiers-head" role="row">
            <span role="columnheader">Tier</span><span role="columnheader">Hold</span><span role="columnheader">Alerts</span><span role="columnheader">Also</span>
          </div>
          {TIERS.map((t) => (
            <div key={t.name} className="tiers-row" role="row">
              <b role="cell">{t.name}</b>
              <span role="cell" className="num">{t.held ? compact(t.held) : "0"}</span>
              <span role="cell">{t.allowance}</span>
              <span role="cell" className="tiers-extra">{t.extra}</span>
            </div>
          ))}
        </div>
        <Link className="tlink" href="/holders">See your tier</Link>
      </section>

      <section className="band faq-band" id="faq">
        <h2>Good to know.</h2>
        <div className="faq">
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>
                <span>{f.q}</span>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="closing">
        <div className="closing-stage">
          <Device shot="close">
            <CallScreen mode={example ? "ringing" : "idle"} idleLine="Live prices are loading." coin={example} reason={call ? `Past your ${call.levelLabel} level` : ""} stats={stats} />
          </Device>
        </div>
        <div className="closing-copy">
          <h2>Let her ring you.</h2>
          <p className="lede">Hear Mia for yourself. It takes a phone number and one code.</p>
          <div className="cta-row">
            <TalkButton />
            <Link className="btn ghost" href="/app">Set an alert</Link>
          </div>
          <a className="tlink" href={BRAND.xUrl} target="_blank" rel="noreferrer">Follow @{BRAND.x} on X</a>
        </div>
      </section>
    </div>
  )
}

export default Landing
