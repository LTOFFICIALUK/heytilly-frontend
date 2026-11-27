export const compact = (value: number | null | undefined) => {
  if (value == null || !Number.isFinite(value)) return ""
  const abs = Math.abs(value)
  const cut = (n: number, unit: string) => `${n >= 100 ? n.toFixed(0) : n.toFixed(n >= 10 ? 1 : 2).replace(/\.?0+$/, "")}${unit}`
  if (abs >= 1e9) return cut(value / 1e9, "B")
  if (abs >= 1e6) return cut(value / 1e6, "M")
  if (abs >= 1e3) return cut(value / 1e3, "K")
  return value.toFixed(0)
}

export const usd = (value: number | null | undefined) => (value == null ? "" : `$${compact(value)}`)

export const price = (value: number | null | undefined) => {
  if (value == null || !Number.isFinite(value)) return ""
  if (value >= 1) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
  // small prices are written out in full, never as 1.2e-7
  return `$${value.toLocaleString("en-US", { useGrouping: false, maximumSignificantDigits: 3, maximumFractionDigits: 14 })}`
}

export const pct = (value: number | null | undefined) => {
  if (value == null || !Number.isFinite(value)) return ""
  const sign = value > 0 ? "+" : ""
  return `${sign}${Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(1)}%`
}

export const clock = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
}

export const when = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return clock(iso)
  return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${clock(iso)}`
}

// A friendly next level above the current market cap: the next round number past 2x.
export const nextLevel = (mcap: number | null | undefined) => {
  if (!mcap || !Number.isFinite(mcap)) return null
  const target = mcap * 2
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8]
  const power = 10 ** Math.floor(Math.log10(target))
  for (const step of steps) if (step * power >= target) return step * power
  return 10 * power
}

// Numbers the way Tilly says them: "two point four million", "eighty one thousand".
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]

const under1000 = (n: number): string => {
  if (n < 20) return ONES[n]
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`
  return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${under1000(n % 100)}` : ""}`
}

const withPoint = (value: number): string => {
  // under ten keeps one decimal ("two point four"); bigger numbers are said whole
  if (value < 10) {
    const tenths = Math.round(value * 10)
    const whole = Math.floor(tenths / 10)
    const dec = tenths % 10
    return dec ? `${ONES[whole]} point ${ONES[dec]}` : ONES[whole]
  }
  return under1000(Math.round(value))
}

export const spoken = (value: number | null | undefined): string => {
  if (value == null || !Number.isFinite(value) || value < 0) return ""
  if (value >= 999.5e6) return `${withPoint(value / 1e9)} billion`
  if (value >= 999.5e3) return `${withPoint(value / 1e6)} million`
  if (value >= 1000) return `${withPoint(value / 1e3)} thousand`
  return withPoint(value)
}

export const spokenPct = (value: number | null | undefined): string => {
  if (value == null || !Number.isFinite(value)) return ""
  return `${withPoint(Math.abs(value))} percent`
}

// The round level a coin has most recently cleared (so "it's past X" is true at the snapshot).
export const clearedLevel = (mcap: number | null | undefined) => {
  if (!mcap || !Number.isFinite(mcap)) return null
  const power = 10 ** Math.floor(Math.log10(mcap))
  const steps = [8, 7.5, 6, 5, 4, 3, 2.5, 2, 1.5, 1]
  for (const step of steps) if (step * power <= mcap * 0.985) return step * power
  return power * 0.8
}

export const timer = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`
