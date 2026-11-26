"use client"

import { useEffect, useMemo, useRef, useState } from "react"

export type Country = { iso: string; name: string; dial?: string; local?: boolean }

// A styled country picker with type-to-filter. Never the native select.
const CountrySelect = ({ countries, value, onChange }: { countries: Country[]; value: string; onChange: (iso: string) => void }) => {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const box = useRef<HTMLDivElement>(null)
  const current = countries.find((c) => c.iso === value)
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle ? countries.filter((c) => c.name.toLowerCase().includes(needle) || c.iso.toLowerCase() === needle || (c.dial ?? "").includes(needle.replace("+", ""))) : countries
  }, [countries, q])
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [])
  return (
    <div className={open ? "picker open" : "picker"} ref={box}>
      <button type="button" className="field picker-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{current ? `${current.name}${current.dial ? ` +${current.dial}` : ""}` : "Choose a country"}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
      </button>
      {open ? (
        <div className="picker-pop">
          <input className="field picker-q" autoFocus placeholder="Type a country" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter countries" />
          <ul role="listbox" aria-label="Countries">
            {list.slice(0, 80).map((c) => (
              <li key={`${c.iso}-${c.dial ?? ""}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c.iso === value}
                  className={c.iso === value ? "on" : ""}
                  onClick={() => {
                    onChange(c.iso)
                    setOpen(false)
                    setQ("")
                  }}
                >
                  <span>{c.name}</span>
                  {c.dial ? <small>+{c.dial}</small> : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export default CountrySelect
