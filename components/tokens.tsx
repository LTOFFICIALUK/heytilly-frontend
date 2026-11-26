"use client"

import { useEffect, useMemo, useRef } from "react"
import { quadMatrix, type Pt } from "../lib/homography"
import { usd, pct } from "../lib/fmt"
import { coinSrc } from "./coin"
import { TOKENS, type TokenName } from "./shots"
import type { HotCoin } from "./use-hot"

// Real coin logos set into rendered metal rims, floating at three depths around the phone.
// Each depth shifts against the cursor by its own amount, with no lag.
type Slot = { x: number; y: number; size: number; depth: "far" | "mid" | "near"; rim: TokenName; tag?: "r" | "l"; phone?: boolean }

const SLOTS: Slot[] = [
  { x: 84, y: 21, size: 104, depth: "mid", rim: "token-a", tag: "r", phone: true },
  { x: 41, y: 15, size: 54, depth: "far", rim: "token-b" },
  { x: 93, y: 62, size: 190, depth: "near", rim: "token-c" },
  { x: 31, y: 85, size: 84, depth: "mid", rim: "token-b", tag: "r" },
  { x: 73, y: 11, size: 46, depth: "far", rim: "token-c" },
  { x: 97, y: 36, size: 58, depth: "far", rim: "token-a" },
  { x: 2.5, y: 90, size: 170, depth: "near", rim: "token-a" },
  { x: 14, y: 16, size: 64, depth: "mid", rim: "token-c", phone: true },
]
const SHIFT = { far: 10, mid: 26, near: 58 }

const Tokens = ({ coins, clear = false }: { coins: HotCoin[]; clear?: boolean }) => {
  const ref = useRef<HTMLDivElement>(null)
  const list = useMemo(() => SLOTS.map((slot, i) => ({ slot, coin: coins[i] })).filter((t) => t.coin), [coins])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const mx = ((e.clientX - r.left) / r.width) * 2 - 1
      const my = ((e.clientY - r.top) / r.height) * 2 - 1
      el.style.setProperty("--mx", String(Math.max(-1.2, Math.min(1.2, mx))))
      el.style.setProperty("--my", String(Math.max(-1.2, Math.min(1.2, my))))
    }
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [])

  return (
    <div className={clear ? "tokens clear" : "tokens"} ref={ref} aria-hidden="true">
      {list.map(({ slot, coin }, i) => {
        const face = TOKENS[slot.rim].face.map(([x, y]) => [x * slot.size, y * slot.size] as Pt)
        return (
          <div
            key={coin.ca}
            className={`tok tok-${slot.depth}${slot.phone ? " tok-phone" : ""}${slot.x < 56 ? " tok-text" : ""}`}
            style={{ left: `${slot.x}%`, top: `${slot.y}%`, ["--s" as string]: `${slot.size}px`, ["--p" as string]: `${SHIFT[slot.depth]}px`, ["--d" as string]: `${-(i * 1.3)}s` }}
          >
            <div className="tok-in">
              <img className="tok-logo" src={coinSrc(coin)} alt="" style={{ transform: quadMatrix(slot.size, slot.size, face) }} loading="lazy" />
              <picture>
                <source srcSet={`/stage/${slot.rim}.avif`} type="image/avif" />
                <img className="tok-rim" src={`/stage/${slot.rim}.webp`} alt="" loading="lazy" />
              </picture>
            </div>
            {slot.tag ? (
              <span className={`tok-tag tok-tag-${slot.tag}`}>
                <b>${coin.ticker}</b>
                <span>{usd(coin.marketCap)}{coin.change1h != null && coin.change1h > 0 ? <em> {pct(coin.change1h)}</em> : null}</span>
              </span>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

export default Tokens
