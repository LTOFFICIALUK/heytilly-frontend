"use client"

import { useEffect, useState } from "react"
import { timer } from "../lib/fmt"
import type { Turn } from "../lib/script"
import { CoinImg } from "./coin"
import { Mark, Wordmark } from "./marks"

export type ScreenCoin = { ca: string; ticker: string; name: string; image?: string | null }
export type ScreenMode = "idle" | "ringing" | "live" | "text"

type Props = {
  mode: ScreenMode
  coin: ScreenCoin | null
  reason?: string // "past $2M market cap"
  note?: string // one line under the coin when there are no figures to show
  stats?: { k: string; v: string; up?: boolean }[]
  turns?: Turn[]
  set?: { title: string; line: string } | null
  stamp?: string
  idleLine?: string
  textLine?: string
  onAnswer?: () => void
}

const useClock = () => {
  const [now, setNow] = useState("")
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))
    tick()
    const t = window.setInterval(tick, 10000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

// Seconds since this mode began. Restarts when the key changes.
const useSeconds = (key: string, cap = 599) => {
  const [s, setS] = useState(0)
  useEffect(() => {
    setS(0)
    const start = Date.now()
    const t = window.setInterval(() => setS(Math.min(cap, Math.floor((Date.now() - start) / 1000))), 250)
    return () => window.clearInterval(t)
  }, [key, cap])
  return s
}

const BARS = [0.35, 0.6, 0.9, 0.5, 0.75, 1, 0.55, 0.8, 0.4, 0.95, 0.6, 0.3, 0.7, 0.85, 0.45, 0.65, 0.9, 0.5, 0.35, 0.75, 0.55, 0.4]

const CallScreen = ({ mode, coin, reason, note, stats, turns = [], set, stamp, idleLine, textLine, onAnswer }: Props) => {
  const clock = useClock()
  const live = mode === "live"
  const secs = useSeconds(live ? "live" : mode)
  const speaking = live && turns.length ? turns[turns.length - 1].role : null

  return (
    <div className={`cs is-${mode}`}>
      <div className="cs-top">
        <span className="cs-clock">{clock}</span>
        <span className="cs-brand"><Wordmark height={10} /></span>
      </div>

      {mode === "idle" ? (
        <div className="cs-idle">
          <Mark size={44} />
          <p>{idleLine ?? "Pick a coin and your call shows here."}</p>
        </div>
      ) : null}

      {mode === "text" ? (
        <div className="cs-text">
          <span className="cs-label">Text message</span>
          <div className="cs-sms">
            <div className="cs-sms-from"><Mark size={16} /><b>Tilly</b><time>{clock}</time></div>
            <p>{textLine}</p>
          </div>
        </div>
      ) : null}

      {mode === "ringing" ? (
        <>
          <div className="cs-who">
            <Mark size={54} className="cs-avatar" />
            <span className="cs-label">Incoming call</span>
            <strong className="cs-name">Tilly</strong>
            <span className="cs-ring">Ringing <b>{timer(secs % 30)}</b></span>
          </div>
          {coin ? (
            <div className="cs-reason">
              <div className="cs-reason-head">
                <CoinImg coin={coin} size={44} />
                <div>
                  <b>${coin.ticker}</b>
                  <span>{reason}</span>
                </div>
              </div>
              {stats?.length ? (
                <dl className="cs-stats">
                  {stats.map((s) => (
                    <div key={s.k}><dt>{s.k}</dt><dd className={s.up ? "up" : ""}>{s.v}</dd></div>
                  ))}
                </dl>
              ) : note ? (
                <p className="cs-note">{note}</p>
              ) : null}
            </div>
          ) : null}
          <div className="cs-actions">
            <span className="cs-decline" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </span>
            <button type="button" className="cs-answer" onClick={onAnswer} tabIndex={onAnswer ? 0 : -1}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6.6 3.5h2.9l1.6 4.300-2.100 1.400a10.500 10.500 0 0 0 5.800 5.800l1.400-2.100 4.300 1.600v2.900a2.100 2.100 0 0 1-2.300 2.100A16.500 16.500 0 0 1 4.500 5.800a2.100 2.100 0 0 1 2.100-2.300z" /></svg>
              Answer
            </button>
          </div>
        </>
      ) : null}

      {live ? (
        <>
          <div className="cs-live-head">
            <Mark size={34} className="cs-avatar" />
            <div>
              <strong>Tilly</strong>
              {coin ? <span className="cs-live-coin"><CoinImg coin={coin} size={16} /> ${coin.ticker}</span> : null}
            </div>
            <span className="cs-timer">{timer(secs + 4)}</span>
          </div>
          <div className={`cs-wave ${speaking === "tilly" ? "on" : speaking === "you" ? "you" : ""}`} aria-hidden="true">
            {BARS.map((h, i) => <i key={i} style={{ ["--h" as string]: h, ["--i" as string]: i }} />)}
          </div>
          <div className="cs-caps" aria-live="off">
            {turns.slice(-4).map((t, i, list) => (
              <p key={`${turns.length - list.length + i}-${t.text}`} className={`cs-cap ${t.role} ${i === list.length - 1 ? "now" : ""}`}>
                <span>{t.role === "tilly" ? "Tilly" : "You"}</span>
                {t.text}
              </p>
            ))}
          </div>
          {set ? (
            <div className="cs-set">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>
              <div><b>{set.title}</b><span>{set.line}</span></div>
            </div>
          ) : null}
          <div className="cs-foot">{stamp}</div>
        </>
      ) : null}
    </div>
  )
}

export default CallScreen
