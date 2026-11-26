"use client"

import { coinImage } from "./use-hot"
import { useImageOk } from "./coin-check"

type Coin = { ca: string; ticker: string; image?: string | null }

export const coinSrc = (coin: Coin) => `/api/img?u=${encodeURIComponent(coinImage(coin))}`
export const monogram = (ticker: string) => ticker.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "?"

// A coin's real logo, round, with a ticker monogram when the art is missing or unusable.
export const CoinImg = ({ coin, size = 32, className = "" }: { coin: Coin; size?: number; className?: string }) => {
  const ok = useImageOk(coinSrc(coin))
  return ok !== "bad" ? (
    <img className={`coin ${className}`} src={coinSrc(coin)} alt="" width={size} height={size} loading="lazy" />
  ) : (
    <span className={`coin none ${className}`} style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }}>{monogram(coin.ticker)}</span>
  )
}

export const SolMark = ({ size = 14 }: { size?: number }) => (
  <img className="chain" src="/solana.svg" alt="Solana" width={size} height={size} />
)
