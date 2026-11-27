"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { BRAND } from "../config/brand"
import { DIRS, useDirection } from "../lib/direction"
import { clock, pct, usd } from "../lib/fmt"
import { buildAsks, buildCall, chatAbout, pickExample, plainCall, plainChat, type Turn } from "../lib/script"
import CallScreen from "./call-screen"
import { CoinImg, SolMark, coinSrc } from "./coin"
import { useGoodCoins } from "./coin-check"
import Device from "./device"
import Floor from "./floor"
import Keypad from "./keypad"
import QuickSet, { type QuickCoin } from "./quick-set"
import { TalkButton } from "./talk"
import TierStacks from "./tier-stacks"
import Tokens from "./tokens"
import { useHot, type HotCoin } from "./use-hot"
import { useTilly } from "./use-tilly"
import { prettyLine, useLine } from "./use-status"

const CHAPTERS = [
  { id: "ring", title: "", body: "" },
  { id: "answer", title: "You pick up. She tells you.", body: "A real phone call, the second your level hits. Tilly opens with the coin and the number, in plain words." },
  { id: "ask", title: "Then you just talk.", body: "She stays on the line. Ask what you'd ask a friend who's watching the chart for you." },
  { id: "reply", title: "She answers with live numbers.", body: "Tilly reads the market while you're talking. Market cap, price, volume and the move, as they are right now." },
  { id: "next", title: "Set the next alert by saying it.", body: "Tell her a level. She sets it before you hang up, and rings again when it hits." },
]

const useChapter = (count: number) => {
  const refs = useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = useState(0)
  const [moved, setMoved] = useState(false)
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
      setMoved(window.scrollY > 40)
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
  return { refs, active, moved }
}

const srcOf = (c: HotCoin) => coinSrc(c)

const Landing = () => {
  const { dir } = useDirection()
  const meta = DIRS[dir]
  const { coins: all, at } = useHot(45000)
  const coins = useGoodCoins(all, srcOf)
  // Every staged call is about HeyTilly's own coin. With its market live, each figure comes from that snapshot;
  // without it, the call is told with no figures at all.
  const { tilly, live, at: tillyAt } = useTilly()
  const example = tilly
  const call = useMemo(() => (live ? buildCall(tilly) : null), [live, tilly])
  const chapters = useMemo(() => call?.chapters ?? plainCall(tilly.ticker), [call, tilly.ticker])
  const stamp = live && tillyAt ? `Example call. DexScreener prices at ${clock(tillyAt)}.` : "Example call."
  // The "ask her" section is the one place a visitor picks the coin: it uses $tilly once its market is live,
  // and a live coin from the board until then. The coin is held for the visit.
  const [pickedCa, setPickedCa] = useState<string | null>(null)
  useEffect(() => {
    if (!pickedCa && coins.length >= Math.min(4, all.length) && coins.length) setPickedCa(pickExample(coins)?.ca ?? null)
  }, [coins, all.length, pickedCa])
  const picked = useMemo(() => coins.find((c) => c.ca === pickedCa) ?? null, [coins, pickedCa])
  const askCoin = live ? tilly : picked
  const asks = useMemo(() => (askCoin ? buildAsks(askCoin) : []), [askCoin])
  const askStamp = live ? stamp : at ? `Example call. DexScreener prices at ${clock(at)}.` : ""

  const { refs, active, moved } = useChapter(CHAPTERS.length)
  const turns = useMemo(() => {
    return chapters.slice(0, active + 1).flat() as Turn[]
  }, [chapters, active])

  const answer = useCallback(() => {
    refs.current[1]?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })
  }, [refs])

  const [quick, setQuick] = useState<QuickCoin | null>(null)
  useEffect(() => {
    if (!quick && (live ? tilly : picked)) setQuick(live ? tilly : picked)
  }, [live, tilly, picked, quick])

  const [ask, setAsk] = useState(0)
  const line = useLine()
  const chat = useMemo(() => (live ? chatAbout(tilly) : plainChat(tilly.ticker)), [live, tilly])
  const floaters = coins
  const board = coins.slice(0, 7)

  const stats = call
    ? [
        { k: "Now", v: call.nowLabel },
        ...(call.moveLabel ? [{ k: call.moveLabel.endsWith("1h") ? "1h" : "24h", v: call.moveLabel.split(" ")[0], up: true }] : []),
        ...(tilly.volume24h ? [{ k: "Vol 24h", v: usd(tilly.volume24h) }] : []),
      ]
    : []
  const reason = call ? `Past your ${call.levelLabel} level` : "Your level just hit"
  const note = call ? undefined : "Pick up and she reads you the numbers."

  const screen = (interactive: boolean) => (
    <CallScreen
      mode={active === 0 ? "ringing" : "live"}
      coin={example}
      reason={reason}
      note={note}
      stats={stats}
      turns={turns}
      set={active >= 4 ? { title: "New alert set", line: call ? `$${example.ticker} at ${call.nextLabel} market cap. Tilly calls.` : `$${example.ticker} at your next level. Tilly calls.` } : null}
      stamp={stamp}
      onAnswer={interactive ? answer : undefined}
    />
  )

  return (
    <div className="landing">
      <section className="call" id="call" aria-label="How a call from Tilly goes">
        <div className="stage">
          <div className="ambient" aria-hidden="true" />
          <Floor shot="hero" ringing={active === 0} target=".device" />
          <Tokens coins={floaters} clear={moved} />
          <Device shot="hero" priority mirror={screen(false)}>{screen(true)}</Device>
        </div>
        <div className="chapters">
          <article className="chapter chapter-hero" ref={(el) => { refs.current[0] = el }}>
            <h1>{meta.head.split("\n").map((l, i) => (<span key={i}>{i > 0 ? <br /> : null}{l}</span>))}</h1>
            <p className="lede">{meta.lede}</p>
            <div className="cta-row">
              <TalkButton />
              <Link className="btn ghost" href="/app">Set an alert</Link>
            </div>
            <p className="hero-note"><SolMark /> Any Solana coin. One alert a week is free.</p>
          </article>
          {CHAPTERS.slice(1).map((c, i) => {
            const lines = chapters[i + 1] ?? []
            return (
              <article key={c.id} className={`chapter${active === i + 1 ? " on" : ""}`} ref={(el) => { refs.current[i + 1] = el }}>
                <h2>{c.title}</h2>
                <p className="lede">{c.body}</p>
                {lines.length ? (
                  <div className="said">
                    {lines.map((t) => (
                      <p key={t.text} className={t.role}><span>{t.role === "tilly" ? "Tilly" : "You"}</span>{t.text}</p>
                    ))}
                  </div>
                ) : null}
                {i === 0 ? <p className="stamp">{live ? `${stamp} Numbers are live. The caller is an example.` : "Example call. The caller is an example."}</p> : null}
              </article>
            )
          })}
        </div>
      </section>

      <section className="band alert-band" id="alert">
        <div className="band-head">
          <h2>Set a level. Put the phone down.</h2>
          <p className="lede">Pick a coin, say where you want the call, choose call or text. Tilly watches it from there.</p>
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
                      <span className="board-move num up">{c.change1h != null && c.change1h > 0 ? `${pct(c.change1h)} 1h` : c.change24h != null && c.change24h > 0 ? `${pct(c.change24h)} 24h` : ""}</span>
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
            <p className="lede">Tap a question. The answer on the phone is built from this minute's numbers{askCoin ? ` for $${askCoin.ticker}` : ""}.</p>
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
                mode={askCoin && asks.length ? "live" : "idle"}
                idleLine="Live prices are loading."
                coin={askCoin}
                turns={asks[ask] ? [{ role: "you", text: asks[ask].q }, { role: "tilly", text: asks[ask].a }] : []}
                stamp={askStamp}
              />
            </Device>
          </div>
        </div>
      </section>

      <section className="band talk-band" id="talk">
        <div className="talk-grid">
          <div className="talk-stage">
            <Device shot="talk">
              <CallScreen mode="live" coin={tilly} turns={chat} stamp={live && tillyAt ? `Example chat. DexScreener prices at ${clock(tillyAt)}.` : "Example chat."} />
            </Device>
          </div>
          <div className="talk-copy">
            <h2>Talk to Tilly whenever you like.</h2>
            <p className="lede">Tilly is a character you can get on the phone and chat to. Ask what's moving, talk a coin through, or set an alert out loud. You don't need an alert to hear from her.</p>
            <ul className="talk-points">
              <li>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h2M8 8v8M12 5v14M16 9v6M20 11v2" /></svg>
                <p><b>She talks back.</b> A real two-way call, in real time.</p>
              </li>
              <li>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 17l5-5 4 3 7-8M15 7h5v5" /></svg>
                <p><b>She reads the market.</b> Every answer uses the numbers as they are that second.</p>
              </li>
              <li>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>
                <p><b>She knows you.</b> Tilly remembers your name and what you asked last time.</p>
              </li>
            </ul>
            <div className="talk-act">
              <TalkButton />
              {line ? (
                <a className="talk-line" href={`tel:${line}`} aria-label={`Call Tilly on ${prettyLine(line)}`}>
                  <small>Or ring her line</small>
                  <span className="num">{prettyLine(line)}</span>
                </a>
              ) : (
                <p className="talk-note">Tilly rings your phone in a few seconds.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="band tiers-band" id="holders">
        <div className="band-head">
          <h2>Hold more, hear from Tilly more.</h2>
          <p className="lede">Everyone starts with one alert and five minutes with Tilly a week. Hold $tilly for a bigger allowance of alerts and talk time, read from Phantom with a signed message.</p>
        </div>
        <TierStacks />
        <Link className="tlink" href="/holders">See your tier</Link>
      </section>

      <section className="band faq-band" id="faq">
        <h2>Good to know.</h2>
        <Keypad />
      </section>

      <section className="closing">
        <Floor shot="close" ringing target=".device" />
        <div className="closing-stage">
          <Device shot="close">
            <CallScreen mode="ringing" coin={example} reason={reason} note={note} stats={stats} />
          </Device>
        </div>
        <div className="closing-copy">
          <h2>Let her ring you.</h2>
          <p className="lede">Hear Tilly for yourself. It takes a phone number and one code.</p>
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
