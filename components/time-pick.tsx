"use client"

import { useEffect, useRef, useState } from "react"

// A styled time picker in half-hour steps. Never the native time input.
const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)

const TimePick = ({ value, onChange, label, empty = "Off" }: { value: string; onChange: (v: string) => void; label: string; empty?: string }) => {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", key)
    }
  }, [])
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(".on")?.scrollIntoView({ block: "center" })
  }, [open])
  const shown = value ? value.slice(0, 5) : ""
  return (
    <div className={open ? "picker open" : "picker"} ref={box}>
      <button type="button" className="field picker-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${shown || empty}`} onClick={() => setOpen(!open)}>
        <span className="picker-k">{label}</span>
        <span className="num">{shown || empty}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" /></svg>
      </button>
      {open ? (
        <div className="picker-pop">
          <ul role="listbox" aria-label={label} ref={list}>
            <li><button type="button" role="option" aria-selected={!shown} className={!shown ? "on" : ""} onClick={() => { onChange(""); setOpen(false) }}><span>{empty}</span></button></li>
            {TIMES.map((t) => (
              <li key={t}>
                <button type="button" role="option" aria-selected={shown === t} className={shown === t ? "on" : ""} onClick={() => { onChange(t); setOpen(false) }}><span className="num">{t}</span></button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export default TimePick
