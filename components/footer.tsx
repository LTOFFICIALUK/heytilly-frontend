"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { BRAND, COLOURWAYS, STORE } from "../config/brand"
import { Mark, Wordmark } from "./marks"

const Footer = () => {
  const [copied, setCopied] = useState(false)
  const [cw, setCw] = useState<string>(COLOURWAYS[0].id)

  useEffect(() => {
    setCw(document.documentElement.dataset.cw || COLOURWAYS[0].id)
  }, [])

  const pick = (id: string) => {
    setCw(id)
    document.documentElement.dataset.cw = id
    try {
      localStorage.setItem(STORE.colourway, id)
    } catch {
      // the choice still holds for this visit
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BRAND.ca)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <footer className="foot">
      <div className="foot-in">
        <Link href="/" className="brand foot-brand" aria-label="HeyMia home">
          <Mark size={18} />
          <Wordmark height={15} />
        </Link>
        {BRAND.ca ? (
          <div className="foot-ca">
            <span className="foot-label">CA</span>
            <code>{BRAND.ca}</code>
            <button type="button" className="icon-btn" onClick={copy} aria-label={copied ? "Copied" : "Copy the contract address"}>
              {copied ? (
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6.5A2 2 0 0 0 13.5 4.5H6.5A2 2 0 0 0 4.5 6.5v7a2 2 0 0 0 2 2h2" /></svg>
              )}
            </button>
          </div>
        ) : null}
        <nav className="foot-links" aria-label="Footer">
          <a href={BRAND.xUrl} target="_blank" rel="noreferrer" aria-label="HeyMia on X">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.4L5.400 21H2.300l7.200-8.300L1.800 3h6.400l4.400 5.800zm-1.100 16.200h1.700L7.400 4.700H5.600z" /></svg>
            <span>@{BRAND.x}</span>
          </a>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
        <div className="cw" role="radiogroup" aria-label="Accent colour">
          {COLOURWAYS.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={cw === c.id} aria-label={c.name} title={c.name} onClick={() => pick(c.id)}>
              <i style={{ background: c.accent }} />
            </button>
          ))}
        </div>
      </div>
    </footer>
  )
}

export default Footer
