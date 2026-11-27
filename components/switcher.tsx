"use client"

import { useEffect, useState } from "react"
import { DIRS, DIR_LIST, TONES, resolve, type Dir } from "../lib/direction"

// A small review control. It only appears when the URL carries ?v, ?tone or ?preview,
// so the live site stays clean. Each choice is a plain link that reloads, so the whole
// stage — including the floor's accent — rebuilds on the chosen colour.
const Switcher = () => {
  const [show, setShow] = useState(false)
  const [cur, setCur] = useState<{ dir: Dir; tone: string }>({ dir: "a", tone: "lilac" })
  const [open, setOpen] = useState(true)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    setShow(p.has("v") || p.has("tone") || p.has("preview"))
    setCur(resolve(p.get("v"), p.get("tone")))
  }, [])

  if (!show) return null

  const href = (dir: Dir, tone: string) => `?v=${dir}&tone=${tone}&preview=1`

  return (
    <div className={`switch ${open ? "on" : ""}`} aria-label="Design directions">
      <button type="button" className="switch-tab" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="switch-dot" style={{ background: TONES[cur.tone] }} />
        {open ? "Directions" : `${DIRS[cur.dir].name}`}
      </button>
      {open ? (
        <div className="switch-body">
          {DIR_LIST.map((d) => (
            <div key={d} className="switch-row">
              <div className="switch-name">
                <b>{DIRS[d].name}</b>
                <small>{DIRS[d].blurb}</small>
              </div>
              <div className="switch-tones">
                {DIRS[d].tones.map((t) => {
                  const active = cur.dir === d && cur.tone === t
                  return (
                    <a key={t} href={href(d, t)} className={`switch-chip ${active ? "active" : ""}`} aria-current={active ? "true" : undefined} title={`${DIRS[d].name} · ${t}`}>
                      <span style={{ background: TONES[t] }} />
                      {t}
                    </a>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export default Switcher
