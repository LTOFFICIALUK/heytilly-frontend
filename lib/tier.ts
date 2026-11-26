import { TIERS, type Per, type Tier } from "../config/brand"

// Call minutes ("talk time") per tier and for the signed-in user.
// The server's figures are used whenever GET /tier sends them; the config in brand.ts is the fallback.
// The reader is tolerant about where the server puts each field, so a small shape change doesn't blank the page.
type Bag = Record<string, unknown>
const bag = (v: unknown): Bag => (v && typeof v === "object" ? (v as Bag) : {})
const num = (...vals: unknown[]): number | null => {
  for (const v of vals) if (typeof v === "number" && Number.isFinite(v)) return v
  return null
}
const per = (...vals: unknown[]): Per | null => {
  for (const v of vals) if (v === "day" || v === "week") return v
  return null
}
const str = (...vals: unknown[]): string | null => {
  for (const v of vals) if (typeof v === "string" && v) return v
  return null
}

// The tier ladder: config, with any per-tier minutes the API lists laid over it by name.
export const tiersFrom = (payload: unknown): Tier[] => {
  const list = bag(payload).tiers
  if (!Array.isArray(list)) return TIERS
  return TIERS.map((t) => {
    const hit = bag(list.find((x) => String(bag(x).name ?? "").toLowerCase() === t.name.toLowerCase()))
    return { ...t, minutes: num(hit.minutes) ?? t.minutes, minutesPer: per(hit.minutesPer) ?? t.minutesPer }
  })
}

export type Minutes = { total: number; per: Per; left: number | null; used: number | null; resetAt: string | null }

// The signed-in user's talk time. `left` stays null until the server reports usage, so nothing is guessed.
export const minutesFrom = (payload: unknown): Minutes => {
  const p = bag(payload)
  const t = bag(p.tier)
  const u = bag(p.usage)
  const name = String(t.name ?? "Free").toLowerCase()
  const base = TIERS.find((x) => x.name.toLowerCase() === name) ?? TIERS[0]
  const total = num(t.minutes, p.minutes, u.minutes) ?? base.minutes
  const used = num(p.minutesUsed, u.minutesUsed, t.minutesUsed)
  const leftRaw = num(p.minutesLeft, u.minutesLeft, t.minutesLeft)
  const left = leftRaw ?? (used != null ? Math.max(0, total - used) : null)
  return { total, per: per(t.minutesPer, p.minutesPer, u.minutesPer) ?? base.minutesPer, left: left == null ? null : Math.max(0, left), used, resetAt: str(p.minutesResetAt, u.minutesResetAt, t.minutesResetAt) }
}

export const perWord = (p: Per) => (p === "day" ? "a day" : "a week")
export const leftWord = (p: Per) => (p === "day" ? "today" : "this week")
export const minWord = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} min`

// "at 00:00" today or tomorrow, otherwise "on 28 Nov at 00:00"
export const refillWord = (iso: string | null, p: Per) => {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return p === "day" ? "tomorrow" : "next week"
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
  if (days <= 0) return `at ${time}`
  if (days === 1) return `tomorrow at ${time}`
  return `on ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} at ${time}`
}
