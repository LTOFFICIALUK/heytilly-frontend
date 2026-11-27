"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { CONSENT_YOU } from "../config/brand"
import { apiSend } from "../lib/api"
import CountrySelect, { type Country } from "./country-select"
import { Mark } from "./marks"
import SaveTilly from "./save-tilly"
import MinutesGauge from "./minutes-gauge"
import { minutesFrom, refillWord, type Minutes } from "../lib/tier"

// "Call me now": phone, code, then Tilly rings you for a free-form chat (POST /talk).
// One sheet for the whole site. Open it with openTalk().
export const openTalk = () => window.dispatchEvent(new CustomEvent("heytilly:talk"))

type Step = "check" | "phone" | "code" | "ready" | "ringing"
const FALLBACK: Country[] = [
  { iso: "GB", name: "United Kingdom", dial: "44" },
  { iso: "US", name: "United States and Canada", dial: "1" },
]

const Talk = () => {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>("check")
  const [countries, setCountries] = useState<Country[]>(FALLBACK)
  const [iso, setIso] = useState("GB")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [via, setVia] = useState<"sms" | "call">("sms")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [line, setLine] = useState<string | null>(null)
  const [mins, setMins] = useState<Minutes | null>(null)
  const [sample, setSample] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)

  const close = useCallback(() => {
    setOpen(false)
    setError("")
  }, [])

  const start = useCallback(async () => {
    setOpen(true)
    setError("")
    // Design review only: ?review=sample or ?review=spent shows the signed-in sheet with labelled sample talk time.
    const review = new URLSearchParams(window.location.search).get("review")
    if (review === "sample" || review === "spent") {
      setSample(true)
      setMins({ total: 10, per: "day", left: review === "spent" ? 0 : 7, used: review === "spent" ? 10 : 3, resetAt: new Date(new Date(Date.now() + 86_400_000).setHours(0, 0, 0, 0)).toISOString() })
      return setStep("ready")
    }
    setStep("check")
    const [tier, status, list] = await Promise.all([apiSend("tier", undefined, "GET"), apiSend("status", undefined, "GET"), apiSend("countries", undefined, "GET")])
    if (typeof status.payload.lineNumber === "string") setLine(status.payload.lineNumber)
    const rows = list.payload.countries
    if (Array.isArray(rows) && rows.length) {
      const seen = new Set<string>()
      setCountries((rows as Country[]).filter((c) => (seen.has(c.iso) ? false : (seen.add(c.iso), true))))
    }
    setMins(tier.ok ? minutesFrom(tier.payload) : null)
    setStep(tier.ok ? "ready" : "phone")
  }, [])

  useEffect(() => {
    const on = () => start()
    window.addEventListener("heytilly:talk", on)
    if (new URLSearchParams(window.location.search).get("call") === "1") start()
    return () => window.removeEventListener("heytilly:talk", on)
  }, [start])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === "Escape" && close()
    document.addEventListener("keydown", key)
    sheet.current?.focus()
    return () => document.removeEventListener("keydown", key)
  }, [open, close])

  const callFirst = !countries.find((c) => c.iso === iso)?.local

  const ring = async () => {
    if (sample) return setStep("ringing")
    setBusy(true)
    setError("")
    const r = await apiSend("talk", {})
    setBusy(false)
    if (!r.ok) {
      if (r.status === 401) return setStep("phone")
      return setError(r.error || "Tilly couldn't place that call. Try again in a moment.")
    }
    setStep("ringing")
  }

  const sendCode = async (channel: "sms" | "call") => {
    setBusy(true)
    setError("")
    setVia(channel)
    const r = await apiSend("verify/start", { phone, country: iso, channel })
    setBusy(false)
    if (!r.ok) return setError(r.error || "We couldn't reach that number. Check it and try again.")
    setVia((r.payload.channel as "sms" | "call") || channel)
    setStep("code")
  }

  const checkCode = async () => {
    setBusy(true)
    setError("")
    const r = await apiSend("verify/check", { phone, country: iso, code })
    if (!r.ok) {
      setBusy(false)
      return setError(r.error || "That code didn't match. Try it once more.")
    }
    setBusy(false)
    const tier = await apiSend("tier", undefined, "GET")
    const m = tier.ok ? minutesFrom(tier.payload) : null
    setMins(m)
    if (m && m.left != null && m.left <= 0) return setStep("ready")
    await ring()
  }

  if (!open) return null

  const at = step === "phone" ? 0 : step === "code" ? 1 : 2
  const heads: Record<Step, [string, string]> = {
    check: ["One second.", "Checking if Tilly already has your number."],
    phone: ["Where should Tilly call?", "She checks the number once with a code, then rings you straight away."],
    code: ["Enter the code.", via === "call" ? "You're getting a call now with a 6-digit code." : "A 6-digit code is on its way by text."],
    ready: ["Ready when you are.", "Tilly will ring the number you checked. Pick up and say hi."],
    ringing: ["Tilly is calling you.", "Pick up and talk. Ask her about any Solana coin, or tell her a level to watch."],
  }
  const spent = Boolean(mins && mins.left != null && mins.left <= 0)
  const [title, help] = step === "ready" && spent && mins ? ["You and Tilly have talked it all through.", `Your talk time refills ${refillWord(mins.resetAt, mins.per)}. Your alerts still call you as normal.`] : heads[step]

  return (
    <div className="sheet-wrap" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="talk-title" tabIndex={-1} ref={sheet}>
        <div className="sheet-head">
          <Mark size={30} />
          <button type="button" className="icon-btn" onClick={close} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {step !== "check" ? (
          <div className="steps" aria-label={`Step ${at + 1} of 3`}>
            {[0, 1, 2].map((i) => <span key={i} className={i <= at ? "on" : ""} />)}
          </div>
        ) : null}
        {sample ? <p className="sample-bar" role="note"><b>Sample</b><span>Design review view. The talk time shown is an example.</span></p> : null}
        <h2 id="talk-title">{title}</h2>
        <p className="muted">{help}</p>

        {step === "check" ? <div className="skel line" /> : null}

        {step === "phone" ? (
          <>
            <label className="lab">Country</label>
            <CountrySelect countries={countries} value={iso} onChange={setIso} />
            <label className="lab" htmlFor="talk-phone">Mobile number</label>
            <input id="talk-phone" className="field" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your mobile number" />
            <button className="btn block" type="button" disabled={busy || !phone.trim()} onClick={() => sendCode(callFirst ? "call" : "sms")}>
              {callFirst ? "Call me with a code" : "Text me a code"}
            </button>
            <button className="link" type="button" disabled={busy || !phone.trim()} onClick={() => sendCode(callFirst ? "sms" : "call")}>
              {callFirst ? "Text me a code instead" : "Call me with a code instead"}
            </button>
            <p className="muted small sheet-free">Five minutes with Tilly a week are free. Holders get up to two hours a day.</p>
            <p className="muted small sheet-terms">{CONSENT_YOU}</p>
          </>
        ) : null}

        {step === "code" ? (
          <>
            <label className="lab" htmlFor="talk-code">Code</label>
            <input id="talk-code" className="field code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6 digits" />
            <button className="btn block" type="button" disabled={busy || code.length < 6} onClick={checkCode}>Check code and call me</button>
            <button className="link" type="button" disabled={busy} onClick={() => setStep("phone")}>Back</button>
          </>
        ) : null}

        {step === "ready" ? (
          <>
            {mins ? <MinutesGauge m={mins} /> : null}
            {spent && mins ? (
              <a className="btn ghost block" href="/holders">See how holders get more time</a>
            ) : (
              <button className="btn block" type="button" disabled={busy} onClick={ring}>{busy ? "Calling" : "Call me now"}</button>
            )}
          </>
        ) : null}

        {step === "ringing" ? (
          <>
            <div className="ringing-row" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            <SaveTilly onSkip={close} skipLabel="Skip for now" />
          </>
        ) : null}

        {error ? <p className="err" role="alert">{error}</p> : null}
        {line && step !== "ringing" ? <p className="muted small sheet-line">Or ring her yourself on <a href={`tel:${line}`}>{line}</a>.</p> : null}
      </div>
    </div>
  )
}

export default Talk

export const TalkButton = ({ className = "btn", children = "Call me now" }: { className?: string; children?: React.ReactNode }) => (
  <button type="button" className={className} onClick={openTalk}>
    <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M6.6 3.5h2.9l1.6 4.3-2.1 1.4a10.5 10.5 0 0 0 5.8 5.8l1.4-2.1 4.3 1.6v2.9a2.1 2.1 0 0 1-2.3 2.1A16.5 16.5 0 0 1 4.5 5.8a2.1 2.1 0 0 1 2.100-2.300z" /></svg>
    {children}
  </button>
)
