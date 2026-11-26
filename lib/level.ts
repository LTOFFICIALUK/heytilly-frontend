import { price } from "./fmt"

// One place that reads a typed level ("500k", "2M", "1.5B", "$0.012") and says, in plain words, what to fix.
export type Metric = "mcap" | "price"
export type Direction = "above" | "below"
export type LevelCheck = { ok: true; value: number; label: string; send: string } | { ok: false; message: string }

const MCAP_MIN = 1_000
const MCAP_MAX = 1e12
const PRICE_MIN = 1e-10
const PRICE_MAX = 1e6

const cut = (n: number, unit: string) => `${n >= 100 ? n.toFixed(0) : n.toFixed(n >= 10 ? 1 : 2).replace(/\.?0+$/, "")}${unit}`
export const capLabel = (v: number) => (v >= 1e12 ? `$${cut(v / 1e12, "T")}` : v >= 1e9 ? `$${cut(v / 1e9, "B")}` : v >= 1e6 ? `$${cut(v / 1e6, "M")}` : v >= 1e3 ? `$${cut(v / 1e3, "K")}` : `$${v.toFixed(0)}`)
const plain = (v: number) => v.toLocaleString("en-US", { useGrouping: false, maximumSignificantDigits: 12, maximumFractionDigits: 14 })

export const parseLevel = (text: string): number | null => {
  const m = text.trim().replace(/[$,\s_]/g, "").match(/^(\d{1,30}(?:\.\d{1,14})?|\.\d{1,14})([kmbt])?$/i)
  if (!m) return null
  const unit = (m[2] ?? "").toLowerCase()
  const n = Number(m[1]) * (unit === "k" ? 1e3 : unit === "m" ? 1e6 : unit === "b" ? 1e9 : unit === "t" ? 1e12 : 1)
  return Number.isFinite(n) ? n : null
}

export const checkLevel = (text: string, o: { metric: Metric; direction?: Direction; now?: number | null; ticker?: string }): LevelCheck => {
  if (!text.trim()) return { ok: false, message: "" }
  const v = parseLevel(text)
  const hint = o.metric === "mcap" ? "Type a number, like 500K, 2M or 1.5B." : "Type a price in dollars, like 0.01 or 2.50."
  if (/^[\s$]*-/.test(text)) return { ok: false, message: "The level needs to be more than zero." }
  if (v == null) return { ok: false, message: hint }
  if (v <= 0) return { ok: false, message: "The level needs to be more than zero." }
  if (o.metric === "mcap" && (v < MCAP_MIN || v > MCAP_MAX)) return { ok: false, message: "Pick a market cap between $1K and $1T." }
  if (o.metric === "price" && (v < PRICE_MIN || v > PRICE_MAX)) return { ok: false, message: "Pick a price between $0.0000000001 and $1M." }
  const label = o.metric === "mcap" ? capLabel(v) : price(v)
  if (o.direction && o.now && Number.isFinite(o.now)) {
    const nowLabel = o.metric === "mcap" ? capLabel(o.now) : price(o.now)
    const who = o.ticker ? `$${o.ticker}` : "It"
    if (o.direction === "above" && v <= o.now) return { ok: false, message: `${who} is at ${nowLabel} now. Pick a level above that, or switch to a level it comes down to.` }
    if (o.direction === "below" && v >= o.now) return { ok: false, message: `${who} is at ${nowLabel} now. Pick a level below that, or switch to a level it goes up to.` }
  }
  return { ok: true, value: v, label, send: plain(v) }
}
