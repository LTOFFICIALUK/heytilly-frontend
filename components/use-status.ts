"use client"

import { useEffect, useState } from "react"

// Tilly's own line, when the server has one to give (E.164). Null until then.
export const useLine = () => {
  const [line, setLine] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    fetch("/api/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((body: { lineNumber?: unknown }) => {
        if (live && typeof body.lineNumber === "string" && /^\+\d{7,15}$/.test(body.lineNumber)) setLine(body.lineNumber)
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [])
  return line
}

// +14155550100 -> +1 (415) 555-0100, +447700900123 -> +44 7700 900123. Other countries stay in groups of three.
export const prettyLine = (e164: string) => {
  const us = e164.match(/^\+1(\d{3})(\d{3})(\d{4})$/)
  if (us) return `+1 (${us[1]}) ${us[2]}-${us[3]}`
  const uk = e164.match(/^\+44(\d{4})(\d{6})$/)
  if (uk) return `+44 ${uk[1]} ${uk[2]}`
  const m = e164.match(/^\+(\d{1,3}?)(\d+)$/)
  if (!m) return e164
  return `+${m[1]} ${m[2].replace(/(\d{3})(?=\d)/g, "$1 ")}`
}
