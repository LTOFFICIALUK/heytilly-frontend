"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { TIERS } from "../../config/brand"
import { apiSend } from "../../lib/api"
import { signPhantomMessage, waitForPhantom } from "../../lib/phantom"
import { compact } from "../../lib/fmt"

type TierInfo = { tier?: { name?: string; allowanceLabel?: string }; held?: number; remaining?: number; limit?: number; window?: string; wallet?: string | null }

const Holders = () => {
  const [tier, setTier] = useState<TierInfo | null>(null)
  const [ready, setReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    apiSend("tier", undefined, "GET").then((r) => {
      if (r.ok) {
        setSignedIn(true)
        setTier(r.payload as TierInfo)
      }
      setReady(true)
    })
  }, [])

  const link = async () => {
    setBusy(true)
    setError("")
    try {
      const provider = await waitForPhantom()
      if (!provider) return setError("Open this page in the Phantom app, or add Phantom to this browser, then try again.")
      const address = (await provider.connect()).publicKey.toString()
      const nonce = await apiSend(`auth/nonce?address=${encodeURIComponent(address)}`, undefined, "GET")
      const message = typeof nonce.payload.message === "string" ? nonce.payload.message : ""
      if (!message) return setError(nonce.error || "We couldn't start that. Try again in a moment.")
      const signature = await signPhantomMessage(provider, message)
      if (!signature) return setError("Phantom didn't sign the message. Try again.")
      const r = await apiSend("wallet", { address, signature })
      if (!r.ok) return setError(r.error || "We couldn't read that wallet. Try again in a moment.")
      setTier(r.payload as TierInfo)
    } catch {
      setError("The Phantom request was closed. Open it again when you're ready.")
    } finally {
      setBusy(false)
    }
  }

  const current = tier?.tier?.name
  const top = TIERS[TIERS.length - 1].held

  return (
    <div className="holders">
      <div className="holders-head">
        <h1>Hold more, hear from Mia more.</h1>
        <p className="lede">Everyone gets one alert a week. Hold the HeyMia coin and your allowance goes up on its own. Your balance is read from Phantom with a signed message. No transaction, nothing to claim.</p>
      </div>
      <div className="ladder" role="list" aria-label="Holder tiers">
        {TIERS.map((t) => (
          <div key={t.name} role="listitem" className={current === t.name ? "rung on" : "rung"}>
            <div className="rung-bar" aria-hidden="true"><i style={{ height: `${12 + (Math.log10(t.held + 1) / Math.log10(top + 1)) * 88}%` }} /></div>
            <b>{t.name}</b>
            <span className="num rung-held">{t.held ? `${compact(t.held)} held` : "No coin needed"}</span>
            <span className="rung-allow">{t.allowance}</span>
            <span className="rung-extra">{t.extra}</span>
            {current === t.name ? <span className="rung-you">Your tier</span> : null}
          </div>
        ))}
      </div>
      <div className="panel holders-panel">
        {!ready ? (
          <div className="skel line" />
        ) : !signedIn ? (
          <>
            <div><b>Start with your number</b><p className="muted">Add your number first, then link Phantom so Mia knows your tier.</p></div>
            <Link className="btn" href="/app">Add my number</Link>
          </>
        ) : tier?.wallet ? (
          <>
            <div><b>{current ?? "Free"} tier</b><p className="muted num">Holding {compact(tier.held ?? 0)}. {tier.remaining ?? 0} of {tier.limit ?? 0} alerts left this {tier.window ?? "week"}.</p></div>
            <Link className="btn" href="/app">Set an alert</Link>
          </>
        ) : (
          <>
            <div><b>Link Phantom</b><p className="muted">One signed message. Mia reads your balance and sets your tier.</p></div>
            <button className="btn phantom" type="button" disabled={busy} onClick={link}>
              <img src="/phantom.svg" alt="" width={20} height={20} /> Link Phantom
            </button>
          </>
        )}
        {error ? <p className="err" role="alert">{error}</p> : null}
      </div>
    </div>
  )
}

export default Holders
