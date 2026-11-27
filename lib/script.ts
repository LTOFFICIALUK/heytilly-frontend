import { clearedLevel, nextLevel, pct, spoken, spokenPct, usd } from "./fmt"

export type Turn = { role: "tilly" | "you"; text: string }
export type ScriptCoin = {
  ca: string
  ticker: string
  name: string
  image?: string | null
  priceUsd: number | null
  marketCap: number | null
  change1h: number | null
  change24h: number | null
  volume24h: number | null
}

// The example conversation. Every number in it is read from the coin's live snapshot.
export const buildCall = (coin: ScriptCoin) => {
  const level = clearedLevel(coin.marketCap)
  const next = nextLevel(coin.marketCap)
  const t = `$${coin.ticker}`
  const up1h = coin.change1h != null && coin.change1h >= 0.5
  const up24h = coin.change24h != null && coin.change24h >= 0.5
  const move = up1h ? ` And it's up ${spokenPct(coin.change1h)} this hour.` : up24h ? ` And it's up ${spokenPct(coin.change24h)} on the day.` : ""
  const chapters: Turn[][] = [
    [],
    [
      { role: "tilly", text: `Hey, it's Tilly. ${t} is past your ${spoken(level)} level.` },
      { role: "tilly", text: `It's at ${spoken(coin.marketCap)} market cap right now.` },
    ],
    [{ role: "you", text: coin.volume24h ? "Nice. How's the volume looking?" : "Nice. How's it looking?" }],
    [{ role: "tilly", text: coin.volume24h ? `${cap(spoken(coin.volume24h))} dollars traded in the last day.${move}` : `It's holding at ${spoken(coin.marketCap)} market cap.${move}` }],
    [
      { role: "you", text: `Call me again at ${spoken(next)}.` },
      { role: "tilly", text: `Done. I'll ring you when ${t} gets to ${spoken(next)}.` },
    ],
  ]
  return {
    level,
    next,
    levelLabel: usd(level),
    nextLabel: usd(next),
    nowLabel: usd(coin.marketCap),
    moveLabel: up1h ? `${pct(coin.change1h)} 1h` : up24h ? `${pct(coin.change24h)} 24h` : "",
    chapters,
  }
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

// Things you can ask on a call, each answered from the same live snapshot.
export const buildAsks = (coin: ScriptCoin): { q: string; a: string; reads: string }[] => {
  const t = `$${coin.ticker}`
  const next = nextLevel(coin.marketCap)
  const out: { q: string; a: string; reads: string }[] = [
    { q: "What's the market cap now?", a: `${t} is at ${spoken(coin.marketCap)} right now.`, reads: "Market cap" },
    { q: "What level did it just clear?", a: `${t} went past ${spoken(clearedLevel(coin.marketCap))} market cap. It's at ${spoken(coin.marketCap)} now.`, reads: "Your level" },
  ]
  if (coin.volume24h) out.push({ q: "How much has traded today?", a: `${cap(spoken(coin.volume24h))} dollars in the last twenty four hours.`, reads: "24h volume" })
  if (coin.change1h != null && coin.change1h >= 0.5) out.push({ q: "How's the last hour been?", a: `It's up ${spokenPct(coin.change1h)} this hour.`, reads: "1h change" })
  if (coin.change24h != null && coin.change24h >= 0.5) out.push({ q: "And on the day?", a: `Up ${spokenPct(coin.change24h)} since this time yesterday.`, reads: "24h change" })
  out.push({ q: `Call me again at ${spoken(next)}.`, a: `Done. I'll ring you when ${t} gets to ${spoken(next)}.`, reads: "New alert, set by voice" })
  out.push({ q: "Text me next time instead.", a: "Sure. Your next alert comes as a text.", reads: "Call or text" })
  return out
}

// The coin the examples use: the first hot coin that is moving up, with volume.
export const pickExample = <T extends ScriptCoin>(coins: T[]): T | null =>
  coins.find((c) => c.marketCap && c.volume24h && c.change1h != null && c.change1h >= 0.5) ?? coins.find((c) => c.marketCap && c.volume24h) ?? coins[0] ?? null

// A free-form chat, for the "talk to Tilly" example: what she says when you ask what's moving.
// Picks the strongest riser on the hot list so every number is live and reads well out loud.
export const pickMover = <T extends ScriptCoin>(coins: T[], skip?: string | null): T | null => {
  const pool = coins.filter((c) => c.ca !== skip && c.marketCap && c.volume24h)
  const hour = pool.filter((c) => c.change1h != null && c.change1h >= 0.5).sort((a, b) => (b.change1h ?? 0) - (a.change1h ?? 0))[0]
  const day = pool.filter((c) => c.change24h != null && c.change24h >= 0.5).sort((a, b) => (b.change24h ?? 0) - (a.change24h ?? 0))[0]
  return hour ?? day ?? pool[0] ?? null
}

export const buildChat = (coin: ScriptCoin): Turn[] => {
  const t = `$${coin.ticker}`
  const up1h = coin.change1h != null && coin.change1h >= 0.5
  const up24h = coin.change24h != null && coin.change24h >= 0.5
  const move = up1h ? `${t} is up ${spokenPct(coin.change1h)} this hour.` : up24h ? `${t} is up ${spokenPct(coin.change24h)} on the day.` : `${t} has ${spoken(coin.volume24h)} dollars traded today.`
  return [
    { role: "you", text: "Hey Tilly, what's moving?" },
    { role: "tilly", text: `Hey! ${move} It's at ${spoken(coin.marketCap)} market cap.` },
  ]
}

// The same call with no market figures in it, for when the coin's numbers can't be shown
// (before launch, or if its market can't be read for a moment). Nothing here states a number.
export const plainCall = (ticker: string): Turn[][] => {
  const t = `$${ticker}`
  return [
    [],
    [
      { role: "tilly", text: `Hey, it's Tilly. ${t} just hit your level.` },
      { role: "tilly", text: "Want the numbers? I've got them right here." },
    ],
    [{ role: "you", text: "Go on then. How's it looking?" }],
    [{ role: "tilly", text: "I'll read you the market cap, the volume and the move, exactly as they are this second." }],
    [
      { role: "you", text: "Call me again at the next level." },
      { role: "tilly", text: `Done. I'll ring you when ${t} gets there.` },
    ],
  ]
}

export const plainChat = (ticker: string): Turn[] => [
  { role: "you", text: `Hey Tilly, how's $${ticker} doing?` },
  { role: "tilly", text: "Hey! I'm watching it for you. I'll ring you the second it hits your level." },
]

export const chatAbout = (coin: ScriptCoin): Turn[] => {
  const t = `$${coin.ticker}`
  const up1h = coin.change1h != null && coin.change1h >= 0.5
  const up24h = coin.change24h != null && coin.change24h >= 0.5
  const move = up1h ? ` It's up ${spokenPct(coin.change1h)} this hour.` : up24h ? ` It's up ${spokenPct(coin.change24h)} on the day.` : ""
  return [
    { role: "you", text: `Hey Tilly, how's ${t} doing?` },
    { role: "tilly", text: `Hey! ${t} is at ${spoken(coin.marketCap)} market cap.${move}` },
  ]
}
