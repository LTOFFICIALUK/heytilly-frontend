"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { apiSend } from "../../lib/api"
import { signPhantomMessage, waitForPhantom } from "../../lib/phantom"
import { compact, nextLevel, price, usd, when } from "../../lib/fmt"
import { useHot, type HotCoin } from "../../components/use-hot"
import { CoinImg, coinSrc } from "../../components/coin"
import { useGoodCoins } from "../../components/coin-check"
import { useTilly } from "../../components/use-tilly"
import TimePick from "../../components/time-pick"
import { sampleData } from "./sample"
import MinutesGauge from "../../components/minutes-gauge"
import SaveTilly, { tillySaved } from "../../components/save-tilly"
import { minutesFrom } from "../../lib/tier"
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
const statusWord = (s: string) => (s === "fired" ? "Tilly called" : s === "paused" ? "Paused" : s === "held" ? "Held for quiet hours" : s === "waiting" ? "Waiting to come back" : "Watching")

const Pic = ({ a }: { a: AlertRow }) => <CoinImg coin={a} size={44} />
const srcOf = (c: HotCoin) => coinSrc(c)

const Via = ({ how }: { how: "call" | "sms" | "both" }) => (
  <span className="via">
    {how === "sms" ? (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.500v-3.500a2 2 0 0 1-2-2z" /></svg>
    ) : (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6.5 4.5h2.700l1.500 4-2 1.300a10 10 0 0 0 5.500 5.500l1.300-2 4 1.500v2.700a2 2 0 0 1-2.200 2A15.500 15.500 0 0 1 4.500 6.700a2 2 0 0 1 2-2.200z" /></svg>
    )}
    {how === "sms" ? "Text" : "Call from Tilly"}
  </span>
)

type Turn = { role: "tilly" | "you"; text: string; at?: string }
type TillyCall = { id: string; at: string; kind: "alert" | "talk" | "inbound"; ticker: string | null; durationS: number | null; turns: Turn[] }
const kindWord = (k: TillyCall["kind"]) => (k === "alert" ? "Alert call" : k === "inbound" ? "You called Tilly" : "Tilly called you")
const lasted = (s: number | null) => (s == null ? "" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`)

const MyAlerts = () => {
  const { coins: allHot } = useHot(60000)
  // only coins whose art passes the same check the landing board uses
  const hot = useGoodCoins(allHot, srcOf)
  const { tilly: tillyCoin, live: tillyLive } = useTilly(60000)
  const [sample, setSample] = useState(false)
  const [sampled, setSampled] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  useEffect(() => {
    let hidden = false
    try {
      hidden = localStorage.getItem("heytilly-save-skipped") === "1"
    } catch {
      hidden = false
    }
    setSaveOpen(!hidden && !tillySaved())
  }, [])
  const skipSave = () => {
    setSaveOpen(false)
    try {
      localStorage.setItem("heytilly-save-skipped", "1")
    } catch {
      // hidden for this visit
    }
  }
  const [ready, setReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [alerts, setAlerts] = useState<AlertRow[]>([])
  const [calls, setCalls] = useState<CallRow[]>([])
  const [texts, setTexts] = useState<TextRow[]>([])
  const [tier, setTier] = useState<TierInfo | null>(null)
  const [tab, setTab] = useState<"live" | "calls" | "history" | "settings">("live")
  const [tilly, setTilly] = useState<TillyCall[]>([])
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
    if (c.ok && Array.isArray(c.payload.calls)) setTilly(c.payload.calls as TillyCall[])
    setReady(true)
  }, [])

  useEffect(() => {
    // Design review only: /alerts?review=sample shows the signed-in views with labelled sample data.
    if (new URLSearchParams(window.location.search).get("review") === "sample") {
      setSample(true)
      return
    }
    load()
    const timer = window.setInterval(load, 20000)
    return () => window.clearInterval(timer)
  }, [load])

  useEffect(() => {
    if (!sample || sampled || hot.length < 4) return
    const d = sampleData(hot)
    setUser(d.user)
    setQuietStart(d.user.quietStart)
    setQuietEnd(d.user.quietEnd)
    setZone(d.user.timezone)
    setName(d.user.name)
    setAlerts(d.alerts)
    setCalls(d.calls)
    setTexts(d.texts)
    setTier(d.tier)
    setTilly(d.tilly)
    setOpenCall(d.tilly[0].id)
    const tabParam = new URLSearchParams(window.location.search).get("tab")
    if (tabParam === "calls" || tabParam === "history" || tabParam === "settings") setTab(tabParam)
    setSignedIn(true)
    setSampled(true)
    setReady(true)
  }, [sample, sampled, hot])

  const flash = (text: string) => {
    setNote(text)
    window.setTimeout(() => setNote(""), 2400)
  }

  const act = async (fn: () => Promise<{ ok: boolean; error: string }>, ok: string) => {
    if (sample) return flash("Sample view. Nothing was changed.")
    setBusy(true)
    setError("")
    const r = await fn()
    setBusy(false)
    if (!r.ok) return setError(r.error || "That didn’t go through. Try again in a moment.")
    flash(ok)
    await load()
  }

  const linkPhantom = async () => {
    if (sample) return flash("Sample view. Nothing was changed.")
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
        <p className="muted">Set your first one and it shows on this page with how close the coin is to your level. Every call with Tilly is kept here too, word for word.</p>
        <div className="cta-row">
          <Link className="btn" href="/app">Set an alert</Link>
          <Link className="btn ghost" href="/app">Sign in</Link>
        </div>
        {away ? <p className="note" role="status">We can’t reach Tilly’s line right now, so sign in is paused. Live prices below are still current.</p> : null}
        {hot.length ? (
          <div className="example" aria-label="How your alerts will look">
            <div className="example-head"><span>How an alert looks</span><span>Live prices, example levels</span></div>
            {/* HeyTilly's own coin leads the example. It shows figures only when its market is live. */}
            {!tillyLive ? (
              <div className="alert-row">
                <CoinImg coin={tillyCoin} size={44} />
                <div className="alert-coin"><b>${tillyCoin.ticker}</b><small>{tillyCoin.name}</small></div>
                <div className="alert-level"><small>Market cap up to</small><b>Your level</b></div>
                <div className="alert-track"><small>Tilly rings the second it hits</small></div>
                <div className="alert-how"><span className="alert-status is-armed">Watching</span><Via how="call" /></div>
              </div>
            ) : null}
            {(tillyLive ? [tillyCoin, ...hot.slice(0, 2)] : hot.slice(0, 2)).map((c, i) => {
              const lv = nextLevel(c.marketCap)
              const p = lv && c.marketCap ? Math.round((c.marketCap / lv) * 100) : 0
              return (
                <div key={c.ca} className="alert-row">
                  <CoinImg coin={c} size={44} />
                  <div className="alert-coin"><b>${c.ticker}</b><small>{c.name}</small></div>
                  <div className="alert-level"><small>Market cap up to</small><b className="num">{usd(lv)}</b></div>
                  <div className="alert-track">
                    <div className="meter" role="img" aria-label={`${p}% of the way`}><span style={{ width: `${p}%` }} /></div>
                    <small className="num">Now {usd(c.marketCap)}</small>
                  </div>
                  <div className="alert-how"><span className="alert-status is-armed">Watching</span><Via how={i === 1 ? "sms" : "call"} /></div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="example"><div className="skel row" /><div className="skel row" /></div>
        )}
        <section className="calls-first">
          <h2>Your calls with Tilly</h2>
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
  const logoFor = (ticker: string | null) => {
    if (!ticker) return null
    return alerts.find((a) => a.ticker === ticker) ?? allHot.find((c) => c.ticker === ticker) ?? null
  }
  return (
    <div className="dash">
      {sample ? (
        <p className="sample-bar" role="note">
          <b>Sample</b>
          <span>Design review view. The account, levels and conversations are examples built on live prices.</span>
          <Link className="link" href="/alerts">Leave sample</Link>
        </p>
      ) : null}
      <div className="dash-hero">
        <div>
          <span className="dash-k">Tilly is watching</span>
          <b className="dash-num num">{watching}</b>
          <span className="muted">{watching === 1 ? "alert" : "alerts"} for {user?.phone}{fired.length ? `. ${fired.length} already called.` : ""}</span>
        </div>
        <div className="dash-actions">
          <Link className="btn" href="/app">Set an alert</Link>
          <TalkButton className="btn ghost" />
        </div>
      </div>

      <div className="dash-tier">
        <div className="dash-allow">
          <span className="mins-k"><b>{tier?.tier?.name ?? "Free"}</b> tier alerts</span>
          <b className="num">{tier?.remaining ?? 0} <small>of {tier?.limit ?? 0} left {tier?.window === "day" ? "today" : `this ${tier?.window ?? "week"}`}</small></b>
          <div className="allow-pips" role="img" aria-label={`${tier?.remaining ?? 0} of ${tier?.limit ?? 0} alerts left`}>
            {Array.from({ length: Math.min(24, Math.max(1, tier?.limit ?? 1)) }, (_, i) => <i key={i} className={i < Math.round(((tier?.remaining ?? 0) / Math.max(1, tier?.limit ?? 1)) * Math.min(24, Math.max(1, tier?.limit ?? 1))) ? "on" : ""} />)}
          </div>
        </div>
        <MinutesGauge m={minutesFrom(tier)} />
        <div className="dash-hold">
          {tier?.wallet ? (
            <span className="num">Holding {compact(tier.held ?? 0)}</span>
          ) : (
            <button className="link" type="button" disabled={busy} onClick={linkPhantom}><img src="/phantom.svg" alt="" width={16} height={16} /> Link Phantom for more alerts and talk time</button>
          )}
          <Link className="link" href="/holders">See the tiers</Link>
        </div>
      </div>

      {saveOpen ? <SaveTilly onSkip={skipSave} /> : null}

      <div className="tabs" role="tablist">
        {(["live", "calls", "history", "settings"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} type="button" onClick={() => setTab(t)}>
            {t === "live" ? `Alerts ${live.length + fired.length}` : t === "calls" ? "Calls with Tilly" : t === "history" ? "Log" : "Settings"}
          </button>
        ))}
      </div>

      {tab === "live" ? (
        live.length + fired.length ? (
          <ul className="alert-list">
            {[...live, ...fired].map((a) => {
              const p = progressOf(a)
              const nowText = a.metric === "price" ? price(nowOf(a)) : usd(nowOf(a))
              return (
                <li key={a.id} className={`alert-row ${a.status}`}>
                  <Pic a={a} />
                  <div className="alert-coin">
                    <b>${a.ticker}</b>
                    {a.name ? <small>{a.name}</small> : null}
                  </div>
                  <div className="alert-level">
                    <small>{a.metric === "price" ? "Price" : "Market cap"} {a.direction === "below" ? "down to" : "up to"}</small>
                    <b className="num">{levelText(a)}</b>
                  </div>
                  <div className="alert-track">
                    {a.status === "fired" ? (
                      <small className="num">{a.firedAt ? `Reached ${when(a.firedAt)}` : "Reached"}</small>
                    ) : p != null ? (
                      <>
                        <div className="meter" role="img" aria-label={`${Math.round(p * 100)}% of the way. Now ${nowText}`}><span style={{ width: `${p * 100}%` }} /></div>
                        <small className="num">Now {nowText}</small>
                      </>
                    ) : null}
                  </div>
                  <div className="alert-how">
                    <span className={`alert-status is-${a.status}`}>{statusWord(a.status)}</span>
                    <Via how={a.delivery} />
                  </div>
                  <div className="alert-acts">
                    {a.status !== "fired" ? (
                      <button className="icon-btn" type="button" disabled={busy} aria-label={a.status === "paused" ? `Resume $${a.ticker}` : `Pause $${a.ticker}`} title={a.status === "paused" ? "Resume" : "Pause"} onClick={() => act(() => apiSend(`alerts/${a.id}`, { status: a.status === "paused" ? "armed" : "paused" }, "PATCH"), a.status === "paused" ? "Watching again" : "Paused")}>
                        {a.status === "paused" ? (
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.500v13l11-6.500z" /></svg>
                        ) : (
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M9 6v12M15 6v12" /></svg>
                        )}
                      </button>
                    ) : null}
                    {confirmId === a.id ? (
                      <button className="link strong" type="button" disabled={busy} onClick={() => act(() => apiSend(`alerts/${a.id}`, undefined, "DELETE"), "Removed")}>Confirm</button>
                    ) : (
                      <button className="icon-btn" type="button" aria-label={`Remove $${a.ticker}`} title="Remove" onClick={() => setConfirmId(a.id)}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.500 11v5M13.500 11v5" /></svg>
                      </button>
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
        tilly.length ? (
          <ul className="calls">
            {tilly.map((c) => {
              const logo = logoFor(c.ticker)
              const isOpen = openCall === c.id
              return (
                <li key={c.id} className={isOpen ? "open" : ""}>
                  <button type="button" className="call-head" aria-expanded={isOpen} onClick={() => setOpenCall(isOpen ? null : c.id)}>
                    <span className={`call-dir ${c.kind}`} aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={c.kind === "inbound" ? "M7 17L17 7M9 7h8v8" : "M17 7L7 17M15 17H7V9"} /></svg>
                    </span>
                    <span className="call-what">
                      <b>{kindWord(c.kind)}</b>
                      <time className="num">{when(c.at)}</time>
                    </span>
                    <span className="call-coin">
                      {c.ticker ? (<>{logo ? <CoinImg coin={logo} size={22} /> : null}${c.ticker}</>) : "Open chat"}
                    </span>
                    <span className="call-len num">{lasted(c.durationS)}</span>
                    <svg className="call-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  {isOpen ? (
                    <div className="said transcript">
                      {c.turns.length ? c.turns.map((t, i) => (
                        <p key={i} className={t.role}><span>{t.role === "tilly" ? "Tilly" : "You"}</span>{t.text}</p>
                      )) : <p className="tilly"><span>Tilly</span>This call was a quick one. Longer chats show word for word.</p>}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="empty-box">
            <p>After your first call with Tilly, the whole conversation appears here: who said what, the coin, and how long you talked.</p>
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
          <div className="empty-box"><p>Every call and text Tilly sends you is listed here, with the time and the result.</p></div>
        )
      ) : null}

      {tab === "settings" && user ? (
        <div className="settings">
          <label className="lab" htmlFor="nm">Name Tilly uses on the call</label>
          <input id="nm" className="field" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Optional" />
          <label className="lab">Quiet hours (texts only, no calls)</label>
          <div className="row2 quiet">
            <TimePick label="From" value={quietStart} onChange={setQuietStart} />
            <TimePick label="Until" value={quietEnd} onChange={setQuietEnd} />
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
<a className="link" href="/api/contact.vcf">Save Tilly to your contacts</a>
          <button className="link" type="button" onClick={async () => { if (!sample) await fetch("/api/logout", { method: "POST" }); window.location.href = sample ? "/alerts" : "/" }}>{sample ? "Leave sample" : "Sign out"}</button>
        </div>
      ) : null}

      {error ? <p className="err" role="alert">{error}</p> : null}
      {note ? <div className="toast" role="status">{note}</div> : null}
    </div>
  )
}

export default MyAlerts
