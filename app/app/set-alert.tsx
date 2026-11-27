"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CONSENT } from "../../config/brand"
import { apiSend } from "../../lib/api"
import { signPhantomMessage, waitForPhantom } from "../../lib/phantom"
import CountrySelect, { type Country } from "../../components/country-select"
import Device from "../../components/device"
import CallScreen from "../../components/call-screen"
import { CoinImg } from "../../components/coin"
import { usd, price, compact } from "../../lib/fmt"
import { capLabel, checkLevel } from "../../lib/level"
import SaveTilly from "../../components/save-tilly"
import { TILLY_BASE } from "../../components/use-tilly"

type Coin = { ca: string; ticker: string; name: string; priceUsd: number | null; marketCap: number | null; image?: string | null }
type TierInfo = { tier?: { name?: string; allowanceLabel?: string }; held?: number; remaining?: number; limit?: number; window?: string; mintSet?: boolean; wallet?: string | null }
type Step = "phone" | "code" | "coin" | "level" | "confirm" | "done"

const ORDER: Step[] = ["phone", "code", "coin", "level", "confirm"]
const FALLBACK: Country[] = [
  { iso: "GB", name: "United Kingdom", dial: "44" },
  { iso: "US", name: "United States and Canada", dial: "1" },
]

const CoinPic = ({ coin, size = 40 }: { coin: Coin; size?: number }) => <CoinImg coin={coin} size={size} />

const SetAlert = () => {
  const [step, setStep] = useState<Step>("phone")
  const [ready, setReady] = useState(false)
  const [countries, setCountries] = useState<Country[]>(FALLBACK)
  const [iso, setIso] = useState("GB")
  const [phone, setPhone] = useState("")
  const [codeVia, setCodeVia] = useState<"sms" | "call">("sms")
  const [code, setCode] = useState("")
  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<Coin[]>([])
  const [searching, setSearching] = useState(false)
  const [coin, setCoin] = useState<Coin | null>(null)
  const [metric, setMetric] = useState<"mcap" | "price">("mcap")
  const [direction, setDirection] = useState<"above" | "below">("above")
  const [levelText, setLevelText] = useState("")
  const [delivery, setDelivery] = useState<"call" | "sms">("call")
  const [consent, setConsent] = useState(false)
  const [tier, setTier] = useState<TierInfo | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [past, setPast] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const ca = params.get("ca")
    const level = params.get("level")
    if (level) setLevelText(level.slice(0, 24))
    const via = params.get("via")
    if (via === "sms" || via === "call") setDelivery(via)
    ;(async () => {
      const t = await apiSend("tier", undefined, "GET")
      if (t.ok) {
        setTier(t.payload as TierInfo)
        setStep("coin")
      }
      if (ca) {
        const r = await apiSend(`coins?q=${encodeURIComponent(ca)}`, undefined, "GET")
        const list = Array.isArray(r.payload.coins) ? (r.payload.coins as Coin[]) : []
        const found = list.find((c) => c.ca === ca) ?? list[0]
        if (found) setCoin(found)
      }
      setReady(true)
    })()
    apiSend("countries", undefined, "GET").then((r) => {
      const list = r.payload.countries
      if (Array.isArray(list) && list.length) {
        const seen = new Set<string>()
        const next = (list as Country[]).filter((c) => (seen.has(c.iso) ? false : (seen.add(c.iso), true)))
        setCountries(next)
      }
    })
  }, [])

  useEffect(() => {
    const handle = window.setTimeout(async () => {
      if (query.trim().length < 2) {
        setHits([])
        return
      }
      setSearching(true)
      const r = await apiSend(`coins?q=${encodeURIComponent(query.trim())}`, undefined, "GET")
      setSearching(false)
      setHits(Array.isArray(r.payload.coins) ? (r.payload.coins as Coin[]) : [])
    }, 260)
    return () => window.clearTimeout(handle)
  }, [query])

  // Text codes are only the default where we have a local number. Everywhere else (the UK today) a call gets through more reliably.
  const callFirst = !countries.find((c) => c.iso === iso)?.local

  const loadTier = async () => {
    const r = await apiSend("tier", undefined, "GET")
    if (r.ok) setTier(r.payload as TierInfo)
  }

  const sendCode = async (via: "sms" | "call") => {
    setBusy(true)
    setError("")
    setCodeVia(via)
    const r = await apiSend("verify/start", { phone, country: iso, channel: via })
    setBusy(false)
    if (!r.ok) return setError(r.error || "We couldn't reach that number. Check it and try again.")
    setCodeVia((r.payload.channel as "sms" | "call") || via)
    setStep("code")
  }

  const checkCode = async () => {
    setBusy(true)
    setError("")
    const r = await apiSend("verify/check", { phone, country: iso, code })
    setBusy(false)
    if (!r.ok) return setError(r.error || "That code didn't match. Try it once more.")
    await loadTier()
    setStep(coin ? "level" : "coin")
  }

  const phantomSign = async (path: "auth/wallet" | "wallet") => {
    const provider = await waitForPhantom()
    if (!provider) {
      setError("Open this page in the Phantom app, or add Phantom to this browser, then try again.")
      return null
    }
    const connected = await provider.connect()
    const address = connected.publicKey.toString()
    const nonce = await apiSend(`auth/nonce?address=${encodeURIComponent(address)}`, undefined, "GET")
    const message = typeof nonce.payload.message === "string" ? nonce.payload.message : ""
    if (!nonce.ok || !message) {
      setError(nonce.error || "We couldn't start that sign in. Try again in a moment.")
      return null
    }
    const signature = await signPhantomMessage(provider, message)
    if (!signature) {
      setError("Phantom didn't sign the message. Try again.")
      return null
    }
    return apiSend(path, { address, signature })
  }

  const signInWithPhantom = async () => {
    setBusy(true)
    setError("")
    try {
      const r = await phantomSign("auth/wallet")
      if (!r) return
      if (!r.ok) return setError(r.error || "We couldn't sign you in. Try again in a moment.")
      if (r.payload.needsPhone) return setError("That wallet isn’t linked yet. Add your number first, then link Phantom.")
      await loadTier()
      setStep(coin ? "level" : "coin")
    } catch {
      setError("The Phantom request was closed. Open it again when you're ready.")
    } finally {
      setBusy(false)
    }
  }

  const linkPhantom = async () => {
    setBusy(true)
    setError("")
    try {
      const r = await phantomSign("wallet")
      if (!r) return
      if (!r.ok) return setError(r.error || "We couldn't read that wallet. Try again in a moment.")
      setTier(r.payload as TierInfo)
    } catch {
      setError("The Phantom request was closed. Open it again when you're ready.")
    } finally {
      setBusy(false)
    }
  }

  const create = async (wait: boolean) => {
    if (!coin) return
    setBusy(true)
    setError("")
    if (!checked.ok) return setStep("level")
    const r = await apiSend("alerts", { ca: coin.ca, levelText: checked.send, metric, direction, delivery, rings: 3, consent, ifAlreadyPast: wait ? "wait" : undefined })
    setBusy(false)
    if (r.status === 409) {
      setPast(true)
      return setError(r.error)
    }
    if (!r.ok) return setError(r.error || "We couldn't set that alert. Try again in a moment.")
    await loadTier()
    setStep("done")
  }

  const at = step === "done" ? ORDER.length : ORDER.indexOf(step)
  const now = coin ? (metric === "mcap" ? coin.marketCap : coin.priceUsd) : null
  const checked = checkLevel(levelText, { metric, direction, now, ticker: coin?.ticker })
  const level = checked.ok ? checked.value : null
  const progress = level && now ? (direction === "above" ? now / level : level / now) : null
  const levelLabel = checked.ok ? checked.label : "your level"
  const nowLabel = now == null ? "" : metric === "mcap" ? capLabel(now) : price(now)
  // the confirm step never shows with a level that doesn't check out
  useEffect(() => {
    if (step === "confirm" && !checked.ok) setStep("level")
  }, [step, checked.ok])
  const back = () => {
    const prev = ORDER[Math.max(0, at - 1)]
    setError("")
    setStep(tier && (prev === "code" || prev === "phone") ? "coin" : prev)
  }

  if (!ready) return <div className="flow"><div className="flow-main"><div className="skel h1" /><div className="skel line" /><div className="skel panel" /></div></div>

  const heads: Record<Step, [string, string]> = {
    phone: ["What’s your number?", "Tilly checks it once with a code. Her calls go to this number."],
    code: ["Enter the code.", codeVia === "call" ? "You’re getting a call now with a 6-digit code." : "A 6-digit code is on its way by text."],
    coin: ["Which coin?", "Ticker, name, or paste the contract address."],
    level: ["What’s the level?", "Market cap or price, going up or coming down. Type 2M for two million."],
    confirm: ["Call or text?", "Read it back, then set it."],
    done: ["Your alert is set.", "Put the phone down. Tilly is watching it."],
  }
  const [title, help] = heads[step]

  return (
    <div className="flow">
      <div className="flow-main">
        {step !== "done" ? (
          <div className="steps" aria-label={`Step ${at + 1} of ${ORDER.length}`}>
            {ORDER.map((s, i) => <span key={s} className={i <= at ? "on" : ""} />)}
          </div>
        ) : null}
        <h1>{title}</h1>
        <p className="muted">{help}</p>

        <div className="panel">
          {step === "phone" ? (
            <>
              <label className="lab">Country</label>
              <CountrySelect countries={countries} value={iso} onChange={setIso} />
              <label className="lab" htmlFor="phone">Mobile number</label>
              <input id="phone" className="field" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your mobile number" />
              <div className="row2">
                {callFirst ? (
                  <>
                    <button className="btn block" type="button" disabled={busy || !phone.trim()} onClick={() => sendCode("call")}>Call me with a code</button>
                    <button className="btn ghost block" type="button" disabled={busy || !phone.trim()} onClick={() => sendCode("sms")}>Text me a code</button>
                  </>
                ) : (
                  <>
                    <button className="btn block" type="button" disabled={busy || !phone.trim()} onClick={() => sendCode("sms")}>Text me a code</button>
                    <button className="btn ghost block" type="button" disabled={busy || !phone.trim()} onClick={() => sendCode("call")}>Call me with a code</button>
                  </>
                )}
              </div>
              <div className="or"><span>Already set up?</span></div>
              <button className="btn ghost block phantom" type="button" disabled={busy} onClick={signInWithPhantom}>
                <img src="/phantom.svg" alt="" width={20} height={20} /> Sign in with Phantom
              </button>
            </>
          ) : null}

          {step === "code" ? (
            <>
              <label className="lab" htmlFor="code">Code</label>
              <input id="code" className="field code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6 digits" />
              <button className="btn block" type="button" disabled={busy || code.length < 6} onClick={checkCode}>Check code</button>
              <button className="link" type="button" disabled={busy} onClick={() => sendCode(codeVia === "sms" ? "call" : "sms")}>
                {codeVia === "sms" ? "No text? Call me instead" : "Text me instead"}
              </button>
            </>
          ) : null}

          {step === "coin" ? (
            <>
              <label className="lab" htmlFor="coin">Coin</label>
              <input id="coin" className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ticker, name or contract address" autoFocus />
              {searching ? <p className="muted small">Searching DexScreener.</p> : query.trim().length >= 2 && !hits.length ? <p className="muted small">Try the full contract address for a brand-new coin.</p> : null}
              {hits.length ? (
                <div className="hits" role="listbox" aria-label="Coins">
                  {hits.map((hit) => (
                    <button key={hit.ca} type="button" role="option" aria-selected={coin?.ca === hit.ca} className={coin?.ca === hit.ca ? "hit on" : "hit"} onClick={() => setCoin(hit)}>
                      <CoinPic coin={hit} />
                      <span className="hit-main"><b>${hit.ticker}</b><small>{hit.name}</small></span>
                      <span className="hit-cap"><b>{usd(hit.marketCap)}</b><small>{price(hit.priceUsd)}</small></span>
                    </button>
                  ))}
                </div>
              ) : null}
              {coin && !hits.some((h) => h.ca === coin.ca) ? (
                <div className="hit on static"><CoinPic coin={coin} /><span className="hit-main"><b>${coin.ticker}</b><small>{coin.name}</small></span><span className="hit-cap"><b>{usd(coin.marketCap)}</b><small>{price(coin.priceUsd)}</small></span></div>
              ) : null}
              <button className="btn block" type="button" disabled={!coin} onClick={() => setStep("level")}>Next</button>
            </>
          ) : null}

          {step === "level" && coin ? (
            <>
              <div className="coinbar"><CoinPic coin={coin} size={32} /><b>${coin.ticker}</b><span>{usd(coin.marketCap)} market cap now</span></div>
              <label className="lab">Watch</label>
              <div className="seg" role="group" aria-label="Market cap or price">
                <button type="button" className={metric === "mcap" ? "on" : ""} onClick={() => setMetric("mcap")}>Market cap</button>
                <button type="button" className={metric === "price" ? "on" : ""} onClick={() => setMetric("price")}>Price</button>
              </div>
              <label className="lab">Reach me when it</label>
              <div className="seg" role="group" aria-label="Direction">
                <button type="button" className={direction === "above" ? "on" : ""} onClick={() => setDirection("above")}>Goes up to</button>
                <button type="button" className={direction === "below" ? "on" : ""} onClick={() => setDirection("below")}>Comes down to</button>
              </div>
              <label className="lab" htmlFor="level">{metric === "mcap" ? "Market cap" : "Price in USD"}</label>
              <input id="level" className="field big" inputMode="decimal" autoComplete="off" maxLength={24} value={levelText} onChange={(e) => setLevelText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && checked.ok) setStep("confirm") }} placeholder={metric === "mcap" ? "2M" : "0.01"} aria-invalid={!checked.ok && Boolean(checked.message)} aria-describedby="level-help" />
              <p id="level-help" className={!checked.ok && checked.message ? "field-help bad" : "field-help"} role={!checked.ok && checked.message ? "alert" : undefined}>
                {checked.ok ? `Tilly ${delivery === "sms" ? "texts" : "calls"} when ${metric === "mcap" ? "market cap" : "the price"} ${direction === "below" ? "comes down to" : "goes up to"} ${checked.label}.` : checked.message || (metric === "mcap" ? "Shorthand works: 500K, 2M, 1.5B." : "Type the price in dollars.")}
              </p>
              {metric === "mcap" && coin.marketCap ? (
                <div className="quick" role="group" aria-label="Quick levels">
                  {(direction === "above" ? [1.5, 2, 3, 5, 10] : [0.75, 0.5]).map((x) => (
                    <button key={x} type="button" onClick={() => setLevelText(compact((coin.marketCap ?? 0) * x))}>{x >= 1 ? `${x}x` : `-${Math.round((1 - x) * 100)}%`}</button>
                  ))}
                </div>
              ) : null}
              <button className="btn block" type="button" disabled={!checked.ok} onClick={() => checked.ok && setStep("confirm")}>Next</button>
            </>
          ) : null}

          {step === "confirm" && coin ? (
            <>
              <div className="pick2" role="group" aria-label="Call or text">
                <button type="button" className={delivery === "call" ? "on" : ""} onClick={() => setDelivery("call")}><b>Call from Tilly</b><span>Your phone rings. She tells you, then stays on for questions.</span></button>
                <button type="button" className={delivery === "sms" ? "on" : ""} onClick={() => setDelivery("sms")}><b>Text</b><span>A quiet message you read when you’re ready.</span></button>
              </div>
              <dl className="receipt">
                <div><dt>Coin</dt><dd><CoinPic coin={coin} size={20} /> ${coin.ticker}</dd></div>
                <div><dt>When</dt><dd className="num">{metric === "mcap" ? "Market cap" : "Price"} {direction === "below" ? "comes down to" : "goes up to"} {levelLabel}</dd></div>
                {nowLabel ? <div><dt>Now</dt><dd className="num">{nowLabel}</dd></div> : null}
                <div><dt>Then</dt><dd>{delivery === "sms" ? "Tilly texts you once" : "Tilly calls you and stays on the line"}</dd></div>
                {tier?.tier?.name ? <div><dt>Allowance</dt><dd className="num">{tier.remaining ?? 0} of {tier.limit ?? 0} left {tier.window === "day" ? "today" : `this ${tier.window ?? "week"}`}</dd></div> : null}
              </dl>
              <label className="check">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>{CONSENT}</span>
              </label>
              <button className="btn block" type="button" disabled={busy || !consent || !checked.ok} onClick={() => create(false)}>{busy ? "Setting it" : "Set the alert"}</button>
              {past ? <button className="link" type="button" onClick={() => create(true)}>It’s already past that. Wait for it to come back</button> : null}
            </>
          ) : null}

          {step === "done" ? (
            <>
              <p className="summary">{tier?.tier?.name ?? "Free"} tier. {tier?.tier?.allowanceLabel ?? "1 alert a week"}. {tier?.remaining ?? 0} left.</p>
              <Link className="btn block" href="/alerts">See my alerts</Link>
              <button className="btn ghost block" type="button" onClick={() => { setCoin(null); setQuery(""); setLevelText(""); setConsent(false); setPast(false); setStep("coin") }}>Set another</button>
              {tier?.wallet ? null : (
                <button className="btn ghost block phantom" type="button" disabled={busy} onClick={linkPhantom}>
                  <img src="/phantom.svg" alt="" width={20} height={20} /> Holder? Link Phantom for more alerts
                </button>
              )}
<SaveTilly className="in-panel" />
            </>
          ) : null}

          {error ? <p className="err" role="alert">{error}</p> : null}
        </div>
        {at > 0 && step !== "done" && !(tier && step === "coin") ? (
          <button className="link back" type="button" onClick={back}>Back</button>
        ) : null}
      </div>

      <aside className="flow-side">
        <figure className="flow-phone">
          <Device shot="front">
            <CallScreen
              mode={delivery === "sms" && coin ? "text" : "ringing"}
              coin={coin ?? TILLY_BASE}
              note={coin ? undefined : "Pick a coin and your own call shows here."}
              reason={!coin ? "Your level just hit" : (level != null ? `${direction === "below" ? "Down to" : "Up to"} your ${levelLabel} ${metric === "mcap" ? "market cap " : "price "}level` : "Pick a level next")}
              stats={coin ? [{ k: "Market cap", v: usd(coin.marketCap) }, { k: "Price", v: price(coin.priceUsd) }] : []}
              textLine={coin ? `Hey, it's Tilly. $${coin.ticker} ${direction === "below" ? "came down to" : "got to"} ${levelLabel}${metric === "mcap" ? " market cap" : ""}. Call me if you want the details.` : ""}
            />
          </Device>
          <figcaption>{coin ? (delivery === "sms" ? "Your text, as it lands" : "Your call, as it rings") : "A preview of your alert"}</figcaption>
        </figure>
        {coin && progress != null ? (
          <div className="flow-meter" aria-label={`Now ${nowLabel}`}>
            <i><span style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} /></i>
            <span className="num">Now {nowLabel}. Tilly rings at {levelLabel}.</span>
          </div>
        ) : null}
        {tier ? (
          <div className="tierbox">
            <b>{tier.tier?.name ?? "Free"} tier</b>
            <span>{tier.wallet ? `Holding ${compact(tier.held ?? 0)}` : "Link Phantom as a holder for more alerts"}</span>
            <span className="num">{tier.remaining ?? 0} of {tier.limit ?? 0} left {tier.window === "day" ? "today" : `this ${tier.window ?? "week"}`}</span>
          </div>
        ) : null}
      </aside>
    </div>
  )
}

export default SetAlert
