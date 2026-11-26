"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { apiSend } from "../../lib/api"
import { signPhantomMessage, waitForPhantom } from "../../lib/phantom"
import { compact, nextLevel, price, usd, when } from "../../lib/fmt"
import { useHot } from "../../components/use-hot"
import { CoinImg } from "../../components/coin"
import { TalkButton } from "../../components/talk"

type AlertRow = {
  id: string
  ca: string
  ticker: string
  name?: string
  metric: "mcap" | "price"
  direction: "above" | "below"
  level: number
  delivery: "call" | "sms" | "both"
  status: string
  createdAt: string
  firedAt?: string | null
  image?: string | null
  marketCap?: number | null
  priceUsd?: number | null
}
type CallRow = { id: string; alertId: string; status?: string | null; answered: boolean; createdAt: string }
type TextRow = { id: string; alertId: string; status?: string | null; createdAt: string }
type User = { phone: string; name: string; timezone: string; quietStart: string | null; quietEnd: string | null; ringsDefault: number; stopped: boolean; callerNumber: string | null }
type TierInfo = { tier?: { name?: string; allowanceLabel?: string; walletAlerts?: boolean }; held?: number; remaining?: number; limit?: number; window?: string; wallet?: string | null }

const ZONES = ["Europe/London", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "UTC"]
const LIVE = new Set(["armed", "waiting", "rearming", "firing"])

const levelText = (a: AlertRow) => (a.metric === "price" ? price(a.level) : usd(a.level))
const nowOf = (a: AlertRow) => (a.metric === "price" ? a.priceUsd ?? null : a.marketCap ?? null)
const progressOf = (a: AlertRow) => {
  const now = nowOf(a)
  if (!now || !a.level) return null
  return Math.max(0, Math.min(1, a.direction === "above" ? now / a.level : a.level / now))
}
const statusWord = (s: string) => (s === "fired" ? "Mia called" : s === "paused" ? "Paused" : s === "held" ? "Held for quiet hours" : s === "waiting" ? "Waiting to come back" : "Watching")

const Pic = ({ a }: { a: AlertRow }) => <CoinImg coin={a} size={40} />

type Turn = { role: "mia" | "you"; text: string; at?: string }
type MiaCall = { id: string; at: string; kind: "alert" | "talk" | "inbound"; ticker: string | null; durationS: number | null; turns: Turn[] }
const kindWord = (k: MiaCall["kind"]) => (k === "alert" ? "Alert call" : k === "inbound" ? "You called Mia" : "Mia called you")
const lasted = (s: number | null) => (s == null ? "" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`)

const MyAlerts = () => {
  const { coins: hot } = useHot(60000)
  const [ready, setReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [alerts, setAlerts] = useState<AlertRow[]>([])
  const [calls, setCalls] = useState<CallRow[]>([])
  const [texts, setTexts] = useState<TextRow[]>([])
  const [tier, setTier] = useState<TierInfo | null>(null)
  const [tab, setTab] = useState<"live" | "calls" | "history" | "settings">("live")
  const [mia, setMia] = useState<MiaCall[]>([])
  const [openCall, setOpenCall] = useState<string | null>(null)
  const [away, setAway] = useState(false)
  const [error, setError] = useState("")
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [quietStart, setQuietStart] = useState("")
  const [quietEnd, setQuietEnd] = useState("")
  const [zone, setZone] = useState("Europe/London")
  const [name, setName] = useState("")

  const load = useCallback(async () => {
    const r = await apiSend("alerts", undefined, "GET")
    if (!r.ok) {
      setSignedIn(false)
      setAway(r.away)
      setReady(true)
      return
    }
    setAway(false)
    setSignedIn(true)
    const u = r.payload.user as User
    setUser(u)
    setQuietStart(u.quietStart ?? "")
    setQuietEnd(u.quietEnd ?? "")
    setZone(u.timezone || "Europe/London")
    setName(u.name ?? "")
    setAlerts((r.payload.alerts as AlertRow[]) ?? [])
    setCalls((r.payload.calls as CallRow[]) ?? [])
    setTexts((r.payload.texts as TextRow[]) ?? [])
    const t = await apiSend("tier", undefined, "GET")
    if (t.ok) setTier(t.payload as TierInfo)
    const c = await apiSend("calls", undefined, "GET")
    if (c.ok && Array.isArray(c.payload.calls)) setMia(c.payload.calls as MiaCall[])
    setReady(true)
  }, [])

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 20000)
    return () => window.clearInterval(timer)
  }, [load])

  const flash = (text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(""), 2400)
  }

  const act = async (fn: () => Promise<{ ok: boolean; error: string }>, ok: string) => {
    setBusy(true)
    setError("")
    const r = await fn()
    setBusy(false)
    if (!r.ok) return setError(r.error || "That didn’t go through. Try again in a moment.")
    flash(ok)
    await load()
  }

  const linkPhantom = async () => {
    setBusy(true)
    setError("")
    try {
      const provider = await waitForPhantom()
      if (!provider) return setError("Open this page in the Phantom app, or add Phantom to this browser, then try again.")
      const address = (await provider.connect()).publicKey.toString()
      const nonce = await apiSend(`auth/nonce?address=${encodeURIComponent(address)}`, undefined, "GET")
      const message = typeof nonce.payload.message === "string" ? nonce.payload.message : ""
      if (!message) return setError(nonce.error || "We couldn’t start that. Try again in a moment.")
      const signature = await signPhantomMessage(provider, message)
      if (!signature) return setError("Phantom didn’t sign the message. Try again.")
      const r = await apiSend("wallet", { address, signature })
      if (!r.ok) return setError(r.error || "We couldn’t read that wallet. Try again in a moment.")
      flash("Phantom linked")
      await load()
    } catch {
      setError("The Phantom request was closed. Open it again when you’re ready.")
    } finally {
      setBusy(false)
    }
  }

  if (!ready) {
    return (
      <div className="dash" role="status" aria-label="Loading your alerts">
        <div className="skel h1" />
        <div className="skel line" />
        <div className="skel row" />
        <div className="skel row" />
      </div>
    )
  }

  if (!signedIn) {
    return (
      <div className="dash first">
        <h1>Your alerts live here.</h1>
        <p className="muted">Set your first one and it shows on this page with how close the coin is to your level. Every call with Mia is kept here too, word for word.</p>
        <div className="cta-row">
          <Link className="btn" href="/app">Set an alert</Link>
          <Link className="btn ghost" href="/app">Sign in</Link>
        </div>
        {away ? <p className="note" role="status">We can’t reach Mia’s line right now, so sign in is paused. Live prices below are still current.</p> : null}
        {hot.length ? (
          <div className="example" aria-label="How your alerts will look">
            <div className="example-head"><span>How an alert looks</span><span>Live prices, example levels</span></div>
            {hot.slice(0, 3).map((c, i) => {
              const lv = nextLevel(c.marketCap)
              const p = lv && c.marketCap ? Math.round((c.marketCap / lv) * 100) : 0
              return (
                <div key={c.ca} className="alert-row">
                  <CoinImg coin={c} size={40} />
                  <div className="alert-main">
                    <div className="alert-top"><b>${c.ticker}</b><span className="alert-status">Watching</span></div>
                    <span className="alert-line num">Market cap up to {usd(lv)}. {i === 1 ? "Text" : "Call from Mia"}.</span>
                    <div className="meter"><span style={{ width: `${p}%` }} /><small className="num">Now {usd(c.marketCap)}</small></div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="example"><div className="skel row" /><div className="skel row" /></div>
        )}
        <section className="calls-first">
          <h2>Your calls with Mia</h2>
          <p className="muted">After your first call, the whole conversation appears here: who said what, the coin, and how long you talked.</p>
          <TalkButton className="btn ghost" />
        </section>
      </div>
    )
  }

  const live = alerts.filter((a) => LIVE.has(a.status) || a.status === "paused" || a.status === "held")
  const fired = alerts.filter((a) => a.status === "fired")
  const history = [
    ...calls.map((c) => ({ id: c.id, at: c.createdAt, kind: "Call", alert: alerts.find((a) => a.id === c.alertId), status: c.answered ? "Answered" : c.status ?? "" })),
    ...texts.map((t) => ({ id: t.id, at: t.createdAt, kind: "Text", alert: alerts.find((a) => a.id === t.alertId), status: t.status ?? "" })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1))

  const watching = live.filter((a) => a.status !== "paused").length
  return (
    <div className="dash">
      <div className="dash-hero">
        <div>
          <span className="dash-k">Mia is watching</span>
          <b className="dash-num num">{watching}</b>
          <span className="muted">{watching === 1 ? "alert" : "alerts"} for {user?.phone}{fired.length ? `. ${fired.length} already called.` : ""}</span>
        </div>
        <div className="dash-actions">
          <Link className="btn" href="/app">Set an alert</Link>
          <TalkButton className="btn ghost" />
        </div>
      </div>

      <div className="dash-tier">
        <span><b>{tier?.tier?.name ?? "Free"}</b> {tier?.tier?.allowanceLabel ?? "1 alert a week"}</span>
        <span className="num">{tier?.remaining ?? 0} of {tier?.limit ?? 0} left this {tier?.window ?? "week"}</span>
        {tier?.wallet ? (
          <span className="num">Holding {compact(tier.held ?? 0)}</span>
        ) : (
          <button className="link" type="button" disabled={busy} onClick={linkPhantom}><img src="/phantom.svg" alt="" width={16} height={16} /> Link Phantom for more alerts</button>
        )}
      </div>

      <div className="tabs" role="tablist">
        {(["live", "calls", "history", "settings"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} type="button" onClick={() => setTab(t)}>
            {t === "live" ? `Alerts ${live.length + fired.length}` : t === "calls" ? "Calls with Mia" : t === "history" ? "Log" : "Settings"}
          </button>
        ))}
      </div>

      {tab === "live" ? (
        live.length + fired.length ? (
          <ul className="alert-list">
            {[...live, ...fired].map((a) => {
              const p = progressOf(a)
              return (
                <li key={a.id} className={`alert-row ${a.status}`}>
                  <Pic a={a} />
                  <div className="alert-main">
                    <div className="alert-top">
                      <b>${a.ticker}</b>
                      <span className="alert-status">{statusWord(a.status)}</span>
                    </div>
                    <span className="alert-line num">
                      {a.metric === "price" ? "Price" : "Market cap"} {a.direction === "below" ? "down to" : "up to"} {levelText(a)}. {a.delivery === "sms" ? "Text" : "Call from Mia"}.
                    </span>
                    {p != null && a.status !== "fired" ? (
                      <div className="meter" aria-label={`${Math.round(p * 100)}% of the way`}>
                        <span style={{ width: `${p * 100}%` }} />
                        <small className="num">Now {a.metric === "price" ? price(nowOf(a)) : usd(nowOf(a))}</small>
                      </div>
                    ) : null}
                    {a.status === "fired" && a.firedAt ? <small className="muted num">Mia called {when(a.firedAt)}</small> : null}
                  </div>
                  <div className="alert-acts">
                    {a.status !== "fired" ? (
                      <button className="link" type="button" disabled={busy} onClick={() => act(() => apiSend(`alerts/${a.id}`, { status: a.status === "paused" ? "armed" : "paused" }, "PATCH"), a.status === "paused" ? "Watching again" : "Paused")}>
                        {a.status === "paused" ? "Resume" : "Pause"}
                      </button>
                    ) : null}
                    {confirmId === a.id ? (
                      <button className="link strong" type="button" disabled={busy} onClick={() => act(() => apiSend(`alerts/${a.id}`, undefined, "DELETE"), "Removed")}>Confirm remove</button>
                    ) : (
                      <button className="link" type="button" onClick={() => setConfirmId(a.id)}>Remove</button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="empty-box">
            <p>Your alerts show here with how close each coin is to your level.</p>
            <Link className="btn" href="/app">Set your first alert</Link>
          </div>
        )
      ) : null}

      {tab === "calls" ? (
        mia.length ? (
          <ul className="calls">
            {mia.map((c) => (
              <li key={c.id} className={openCall === c.id ? "open" : ""}>
                <button type="button" className="call-head" aria-expanded={openCall === c.id} onClick={() => setOpenCall(openCall === c.id ? null : c.id)}>
                  <span className="call-kind">{kindWord(c.kind)}</span>
                  <span className="call-coin">{c.ticker ? `$${c.ticker}` : "Open chat"}</span>
                  <span className="call-len num">{lasted(c.durationS)}</span>
                  <time className="num">{when(c.at)}</time>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </button>
                {openCall === c.id ? (
                  <div className="said">
                    {c.turns.length ? c.turns.map((t, i) => (
                      <p key={i} className={t.role}><span>{t.role === "mia" ? "Mia" : "You"}</span>{t.text}</p>
                    )) : <p className="mia"><span>Mia</span>This call was a quick one. Longer chats show word for word.</p>}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-box">
            <p>After your first call with Mia, the whole conversation appears here: who said what, the coin, and how long you talked.</p>
            <TalkButton />
          </div>
        )
      ) : null}

      {tab === "history" ? (
        history.length ? (
          <table className="table">
            <thead><tr><th>When</th><th>Coin</th><th>How</th><th>Result</th></tr></thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}><td>{when(h.at)}</td><td>{h.alert ? `$${h.alert.ticker}` : ""}</td><td>{h.kind}</td><td>{h.status}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-box"><p>Every call and text Mia sends you is listed here, with the time and the result.</p></div>
        )
      ) : null}

      {tab === "settings" && user ? (
        <div className="settings">
          <label className="lab" htmlFor="nm">Name Mia uses on the call</label>
          <input id="nm" className="field" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Optional" />
          <label className="lab">Quiet hours (texts only, no calls)</label>
          <div className="row2">
            <input className="field" type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} aria-label="Quiet hours start" />
            <input className="field" type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} aria-label="Quiet hours end" />
          </div>
          <label className="lab">Time zone</label>
          <div className="seg wrap" role="group" aria-label="Time zone">
            {ZONES.map((z) => (
              <button key={z} type="button" className={zone === z ? "on" : ""} onClick={() => setZone(z)}>{z.replace("America/", "").replace("Europe/", "").replace("_", " ")}</button>
            ))}
          </div>
          <button
            className="btn block"
            type="button"
            disabled={busy}
            onClick={() => act(() => apiSend("me", { name, timezone: zone, quietStart: quietStart || null, quietEnd: quietEnd || null }, "PATCH"), "Saved")}
          >
            Save settings
          </button>
          <div className="settings-row">
            <span>{user.stopped ? "All calls and texts are stopped." : "Calls and texts are on."}</span>
            <button className="btn ghost" type="button" disabled={busy} onClick={() => act(() => apiSend("me", { stopped: !user.stopped }, "PATCH"), user.stopped ? "Turned back on" : "Stopped")}>
              {user.stopped ? "Turn back on" : "Stop everything"}
            </button>
          </div>
          {user.callerNumber ? <p className="muted small">Mia calls from {user.callerNumber}. <a href="/api/contact.vcf">Save it to contacts</a> and allow it in Focus so it rings through.</p> : null}
          <button className="link" type="button" onClick={async () => { await fetch("/api/logout", { method: "POST" }); window.location.href = "/" }}>Sign out</button>
        </div>
      ) : null}

      {error ? <p className="err" role="alert">{error}</p> : null}
      {note ? <div className="toast" role="status">{note}</div> : null}
    </div>
  )
}

export default MyAlerts
