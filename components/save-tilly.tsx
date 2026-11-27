"use client"

import { useEffect, useMemo, useState } from "react"
import qrcode from "qrcode-generator"
import { BRAND } from "../config/brand"
import { apiSend } from "../lib/api"
import CallScreen from "./call-screen"
import { TILLY_BASE } from "./use-tilly"

// "Save Tilly to your contacts": once she is a contact, a call from her shows her name and the Mm face,
// and a saved contact can be allowed through Do Not Disturb. One tap opens the contact card
// (iPhone opens its add-contact sheet, Android downloads the card). On a computer there is a code to scan.
const CARD = "/api/contact.vcf"
const KEY = "heytilly-tilly-saved"

export const tillySaved = () => {
  try {
    return localStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}

const Qr = ({ text }: { text: string }) => {
  const cells = useMemo(() => {
    const q = qrcode(0, "M")
    q.addData(text)
    q.make()
    const n = q.getModuleCount()
    let d = ""
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
    return { n, d }
  }, [text])
  return (
    <svg className="save-qr" viewBox={`-2 -2 ${cells.n + 4} ${cells.n + 4}`} role="img" aria-label="Code to open Tilly's contact card on your phone" shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={cells.n + 4} height={cells.n + 4} rx="2" fill="#fff" />
      <path d={cells.d} fill="#000" />
    </svg>
  )
}

const SaveTilly = ({ onSkip, skipLabel = "Not now", className = "" }: { onSkip?: () => void; skipLabel?: string; className?: string }) => {
  const [kind, setKind] = useState<"ios" | "android" | "desktop">("desktop")
  const [saved, setSaved] = useState(false)
  const [origin, setOrigin] = useState(BRAND.url)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState("")

  // On a computer the card can also be texted to the checked number (the server allows two a day).
  const textIt = async () => {
    setSending(true)
    setSent("")
    const r = await apiSend("contact/send", {})
    setSending(false)
    if (r.ok) {
      mark()
      return setSent("Sent. Open the text on your phone and tap the card.")
    }
    setSent(r.status === 401 ? "Check your number first, then Tilly can text you her card." : r.error || "That text didn't go out. Scan the code instead.")
  }

  useEffect(() => {
    const ua = navigator.userAgent
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    setKind(ios ? "ios" : /Android/.test(ua) ? "android" : "desktop")
    setOrigin(window.location.origin)
    setSaved(tillySaved())
  }, [])

  const mark = () => {
    setSaved(true)
    try {
      localStorage.setItem(KEY, "1")
    } catch {
      // still shown as saved for this visit
    }
  }

  return (
    <section className={`save ${className}`} aria-label="Save Tilly to your contacts">
      <div className="save-phone" aria-hidden="true">
        <div className="save-screen">
          <CallScreen mode="ringing" coin={TILLY_BASE} reason="Your level just hit" />
        </div>
      </div>
      <div className="save-copy">
        <h3>{saved ? "Tilly's in your contacts." : "Save Tilly to your contacts."}</h3>
        <p>{saved ? "Her name and face show up the next time she rings." : "So it says Tilly when I call, with my face on it, and I can get through Do Not Disturb."}</p>
        {kind === "desktop" ? (
          <div className="save-desk">
            <Qr text={`${origin}${CARD}`} />
            <p>Point your phone's camera at the code to open Tilly's contact card.</p>
          </div>
        ) : null}
        <div className="save-acts">
          {/* iPhone opens the card in its own add-contact sheet; a download attribute would get in the way there */}
          <a className={kind === "desktop" ? "btn ghost" : "btn"} href={CARD} {...(kind === "ios" ? {} : { download: "Tilly.vcf" })} onClick={mark}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="8.500" r="3.500" /><path d="M3.500 19.500a6.500 6.500 0 0 1 13 0M18.500 7.500v5M16 10h5" /></svg>
            {kind === "desktop" ? "Download the contact card" : saved ? "Open the card again" : "Save Tilly"}
          </a>
          {kind === "desktop" ? <button type="button" className="link" disabled={sending} onClick={textIt}>{sending ? "Sending" : "Text it to my phone"}</button> : null}
          {onSkip ? <button type="button" className="link" onClick={onSkip}>{saved ? "Done" : skipLabel}</button> : null}
        </div>
        {sent ? <p className="save-sent" role="status">{sent}</p> : null}
      </div>
    </section>
  )
}

export default SaveTilly
