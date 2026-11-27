// Read-only market data straight from DexScreener's public API.
// Used by the API proxy for the hot list and coin search when the HeyTilly server can't be reached.
// Real data only. Cached for 45 seconds.

export type DexCoin = {
  ca: string
  ticker: string
  name: string
  image: string | null
  priceUsd: number | null
  marketCap: number | null
  change1h: number | null
  change24h: number | null
  volume24h: number | null
}

import { varied } from "./variety"

const BASE = "https://api.dexscreener.com"
const BLOCKED = /fuck|shit|cunt|nigg|fag|rape|porn|nazi|hitler|cancer|rug|scam|retard|kill|dead/i

const num = (value: unknown): number | null => {
  const parsed = typeof value === "string" ? Number(value) : value
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : null
}

type Pair = Record<string, unknown>

const fromPair = (pair: Pair): (DexCoin & { liquidity: number }) | null => {
  const base = pair.baseToken as { address?: string; symbol?: string; name?: string } | undefined
  if (!base?.address) return null
  const change = (pair.priceChange ?? {}) as { h1?: unknown; h24?: unknown }
  const info = (pair.info ?? {}) as { imageUrl?: unknown }
  return {
    ca: base.address,
    ticker: String(base.symbol ?? "COIN").toUpperCase(),
    name: String(base.name ?? base.symbol ?? "Coin"),
    image: typeof info.imageUrl === "string" ? info.imageUrl : null,
    priceUsd: num(pair.priceUsd),
    marketCap: num(pair.marketCap) ?? num(pair.fdv),
    change1h: num(change.h1),
    change24h: num(change.h24),
    volume24h: num((pair.volume as { h24?: unknown } | undefined)?.h24),
    liquidity: num((pair.liquidity as { usd?: unknown } | undefined)?.usd) ?? 0,
  }
}

const bestByCoin = (pairs: Pair[]) => {
  const best = new Map<string, DexCoin & { liquidity: number }>()
  for (const pair of pairs) {
    if (pair.chainId !== "solana") continue
    const coin = fromPair(pair)
    if (!coin) continue
    const current = best.get(coin.ca)
    if (!current || current.liquidity < coin.liquidity) best.set(coin.ca, coin)
  }
  return best
}

let cache: { at: number; coins: DexCoin[] } | null = null

export const dexHot = async () => {
  if (cache && Date.now() - cache.at < 45_000) return { at: new Date(cache.at).toISOString(), coins: cache.coins }
  const seen: string[] = []
  for (const source of ["/token-boosts/top/v1", "/token-boosts/latest/v1", "/token-profiles/latest/v1"]) {
    const response = await fetch(`${BASE}${source}`, { headers: { accept: "application/json" }, cache: "no-store" })
    if (!response.ok) continue
    const rows = (await response.json().catch(() => [])) as { chainId?: string; tokenAddress?: string }[]
    for (const row of Array.isArray(rows) ? rows : []) {
      if (row.chainId === "solana" && row.tokenAddress && !seen.includes(row.tokenAddress)) seen.push(row.tokenAddress)
    }
    if (seen.length >= 30) break
  }
  const picked = seen.slice(0, 30)
  if (!picked.length) throw new Error("dexscreener_empty")
  const response = await fetch(`${BASE}/tokens/v1/solana/${picked.join(",")}`, { headers: { accept: "application/json" }, cache: "no-store" })
  if (!response.ok) throw new Error(`dexscreener_${response.status}`)
  const pairs = (await response.json()) as Pair[]
  const best = bestByCoin((Array.isArray(pairs) ? pairs : []).map((p) => ({ ...p, chainId: "solana" })))
  const coins = varied(
    picked
      .map((ca) => best.get(ca))
      .filter((coin): coin is DexCoin & { liquidity: number } => Boolean(coin && coin.marketCap && coin.liquidity > 5_000 && !BLOCKED.test(`${coin.ticker} ${coin.name}`))),
  )
    .slice(0, 16)
    .map(({ liquidity: _liquidity, ...coin }) => coin)
  cache = { at: Date.now(), coins }
  return { at: new Date(cache.at).toISOString(), coins }
}

export const dexSearch = async (query: string) => {
  const q = query.trim()
  if (q.length < 2) return []
  const response = await fetch(`${BASE}/latest/dex/search?q=${encodeURIComponent(q)}`, { headers: { accept: "application/json" }, cache: "no-store" })
  if (!response.ok) throw new Error(`dexscreener_${response.status}`)
  const body = (await response.json()) as { pairs?: Pair[] }
  const best = bestByCoin(body.pairs ?? [])
  return [...best.values()]
    .filter((coin) => coin.marketCap && !BLOCKED.test(`${coin.ticker} ${coin.name}`))
    .sort((a, b) => b.liquidity - a.liquidity)
    .slice(0, 8)
    .map(({ liquidity: _liquidity, change1h: _a, change24h: _b, volume24h: _c, ...coin }) => coin)
}
