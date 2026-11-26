// Keeps a ranked coin list varied: no two coins that read as the same thing.
// Coins are look-alikes when they share an image file, a normalised ticker or name,
// a distinctive name word, or a well-known theme (two Santas, two dogs in hats).
// The first coin of each look-alike group stays, so the list keeps its ranking.

type Named = { ca: string; ticker: string; name: string; image?: string | null }

const FILLER = new Set(["the", "of", "on", "in", "a", "an", "and", "coin", "token", "sol", "solana", "official", "real", "og", "baby", "mini", "little", "big", "inu", "ai", "meme", "cto", "new", "just", "my", "mr", "mrs", "sir", "king", "lord", "dao", "fun", "money", "cash"])

const THEMES: string[][] = [
  ["santa", "claus", "xmas", "christmas", "noel", "rudolph", "reindeer", "elf", "grinch", "snowman", "jingle"],
  ["dog", "doge", "doggo", "shib", "shiba", "pup", "puppy", "wif", "bonk", "dogs"],
  ["cat", "kitty", "kitten", "meow", "neko", "cats", "popcat"],
  ["pepe", "frog", "kek", "toad"],
  ["trump", "maga", "donald", "melania", "barron"],
  ["elon", "musk", "tesla", "grok", "spacex"],
  ["monkey", "ape", "gorilla", "chimp", "kong"],
  ["bear", "panda", "teddy"],
  ["penguin", "pengu", "pingu"],
  ["turkey", "thanksgiving", "gobble"],
  ["gta", "vice", "leonida", "rockstar"],
]
const THEME = new Map<string, string>()
for (const group of THEMES) for (const word of group) THEME.set(word, `theme:${group[0]}`)

export const plain = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

const stem = (word: string) => (word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word)

// the image file without its size and format query, so one upload served two ways still matches
const imageKey = (image?: string | null) => {
  if (!image) return ""
  try {
    const url = new URL(image)
    return `${url.hostname}${url.pathname}`.toLowerCase().replace(/\/+$/, "")
  } catch {
    return image.split("?")[0].toLowerCase()
  }
}

export const lookKeys = (coin: Named) => {
  const keys = new Set<string>()
  const img = imageKey(coin.image)
  if (img) keys.add(`img:${img}`)
  const ticker = plain(coin.ticker).replace(/ /g, "")
  const name = plain(coin.name)
  if (ticker) keys.add(`w:${stem(ticker)}`)
  if (name) keys.add(`n:${name.replace(/ /g, "")}`)
  for (const raw of [...name.split(" "), ticker]) {
    const word = stem(raw)
    if (!word) continue
    const theme = THEME.get(word) ?? THEME.get(raw)
    if (theme) keys.add(theme)
    if (word.length >= 4 && !FILLER.has(word)) keys.add(`w:${word}`)
  }
  // themes hidden inside one-word names and tickers, like SANTACOIN or XMASDOGE
  const packed = `${name.replace(/ /g, "")} ${ticker}`
  for (const [word, theme] of THEME) if (word.length >= 4 && packed.includes(word)) keys.add(theme)
  // seasonal mash-ups like PumpMas or Solmas
  if (/[a-z]{3,}mas\b/.test(packed)) keys.add("theme:santa")
  return keys
}

export const varied = <T extends Named>(coins: T[]): T[] => {
  const taken = new Set<string>()
  const seen = new Set<string>()
  const out: T[] = []
  for (const coin of coins) {
    if (!coin || seen.has(coin.ca)) continue
    seen.add(coin.ca)
    const keys = lookKeys(coin)
    let clash = false
    for (const key of keys) if (taken.has(key)) { clash = true; break }
    if (clash) continue
    for (const key of keys) taken.add(key)
    out.push(coin)
  }
  return out
}
