"use client"

import { useEffect, useState } from "react"
import { varied } from "../lib/variety"

export type HotCoin = {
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

export const useHot = (every = 30000) => {
  const [coins, setCoins] = useState<HotCoin[]>([])
  const [at, setAt] = useState<string>("")
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let stop = false
    const load = async () => {
      try {
        const response = await fetch("/api/hot", { cache: "no-store" })
        const body = (await response.json()) as { coins?: HotCoin[]; at?: string }
        if (stop) return
        if (Array.isArray(body.coins) && body.coins.length) {
          setCoins(varied(body.coins))
          setAt(body.at ?? "")
        }
      } catch {
        // keep the last list
      } finally {
        if (!stop) setReady(true)
      }
    }
    load()
    const timer = window.setInterval(load, every)
    return () => {
      stop = true
      window.clearInterval(timer)
    }
  }, [every])
  return { coins, at, ready }
}

export const coinImage = (coin: { ca: string; image?: string | null }) =>
  coin.image || `https://dd.dexscreener.com/ds-data/tokens/solana/${coin.ca}.png`
