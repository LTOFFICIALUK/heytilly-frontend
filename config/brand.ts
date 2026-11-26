const x = process.env.NEXT_PUBLIC_X || "heymiafun"

export const BRAND = {
  name: "HeyMia",
  domain: "heymia.fun",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://heymia.vercel.app",
  x,
  xUrl: `https://x.com/${x}`,
  ca: process.env.NEXT_PUBLIC_TOKEN_MINT || "",
  tagline: "Your coin hits the level. Mia calls you.",
  description:
    "Mia is an AI who phones you when a Solana coin hits your level, then stays on the line. Ask her anything about the coin and she answers with live numbers.",
  rule: "set a level. mia calls.",
}

export const CONSENT =
  "I agree HeyMia can call and text this number with an AI voice about alerts I set and calls I ask for. Reply STOP or press 9 on a call to stop."

// the same consent, said to the reader, for places with no tick box
export const CONSENT_YOU =
  "By continuing you agree HeyMia can call and text this number with an AI voice about alerts you set and calls you ask for. Reply STOP or press 9 on a call to stop."

// Holder tiers. Alerts and call minutes are the two allowances; the API's own figures win when it sends them (lib/tier.ts).
export type Per = "week" | "day"
export type Tier = { name: string; held: number; alerts: number; alertsPer: Per; minutes: number; minutesPer: Per; allowance: string; extra: string }
export const TIERS: Tier[] = [
  { name: "Free", held: 0, alerts: 1, alertsPer: "week", minutes: 5, minutesPer: "week", allowance: "1 alert a week", extra: "Calls and texts" },
  { name: "Holder", held: 100_000, alerts: 2, alertsPer: "day", minutes: 10, minutesPer: "day", allowance: "2 alerts a day", extra: "Calls and texts" },
  { name: "Plus", held: 1_000_000, alerts: 10, alertsPer: "day", minutes: 30, minutesPer: "day", allowance: "10 alerts a day", extra: "Wallet alerts" },
  { name: "Pro", held: 5_000_000, alerts: 30, alertsPer: "day", minutes: 60, minutesPer: "day", allowance: "30 alerts a day", extra: "Group lines" },
  { name: "Max", held: 10_000_000, alerts: 100, alertsPer: "day", minutes: 120, minutesPer: "day", allowance: "100 alerts a day", extra: "First in the queue" },
]

export const COLOURWAYS = [
  { id: "lilac", name: "Lilac", accent: "#B9A2FF" },
  { id: "mint", name: "Mint", accent: "#7EF0C2" },
] as const

export const STORE = { colourway: "heymia-colourway" }
