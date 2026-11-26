"use client"

import { useEffect, useState } from "react"

// Some coins ship a grey "LOGO" placeholder, a plain text logo or a wide banner letterboxed
// into a square. Those look broken as art, so we score each image once in the browser
// (same-origin via /api/img) and fall back to a ticker monogram.
type Verdict = "ok" | "bad"
const cache = new Map<string, Verdict>()
const waiting = new Map<string, Promise<Verdict>>()
const listeners = new Set<() => void>()

const score = (src: string): Promise<Verdict> => {
  const hit = cache.get(src)
  if (hit) return Promise.resolve(hit)
  const pending = waiting.get(src)
  if (pending) return pending
  const p = new Promise<Verdict>((resolve) => {
    const img = new Image()
    img.decoding = "async"
    img.onload = () => {
      try {
        const N = 24
        const w = img.naturalWidth
        const h = img.naturalHeight
        if (!w || !h) return resolve("bad")
        const ratio = w / h
        if (ratio > 1.3 || ratio < 0.77) return resolve("bad")
        const c = document.createElement("canvas")
        c.width = N
        c.height = N
        const ctx = c.getContext("2d", { willReadFrequently: true })
        if (!ctx) return resolve("ok")
        ctx.drawImage(img, 0, 0, N, N)
        const d = ctx.getImageData(0, 0, N, N).data
        let sat = 0
        let flat = 0
        for (let y = 0; y < N; y++) {
          let sum = 0
          let sq = 0
          for (let x = 0; x < N; x++) {
            const i = (y * N + x) * 4
            const r = d[i], g = d[i + 1], b = d[i + 2]
            sat += (Math.max(r, g, b) - Math.min(r, g, b)) / 255
            const l = 0.3 * r + 0.59 * g + 0.11 * b
            sum += l
            sq += l * l
          }
          const mean = sum / N
          if (Math.sqrt(Math.max(0, sq / N - mean * mean)) < 6) flat++
        }
        sat /= N * N
        resolve(sat < 0.02 || flat >= 12 ? "bad" : "ok")
      } catch {
        resolve("ok")
      }
    }
    img.onerror = () => resolve("bad")
    img.src = src
  }).then((v) => {
    cache.set(src, v)
    waiting.delete(src)
    listeners.forEach((f) => f())
    return v
  })
  waiting.set(src, p)
  return p
}

// verdict for one image: null while checking
export const useImageOk = (src: string | null) => {
  const [v, setV] = useState<Verdict | null>(src ? cache.get(src) ?? null : null)
  useEffect(() => {
    if (!src) return
    let live = true
    score(src).then((r) => live && setV(r))
    return () => {
      live = false
    }
  }, [src])
  return v
}

// keep only coins whose art passed; coins still being checked are held back
export const useGoodCoins = <T,>(coins: T[], srcOf: (c: T) => string) => {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    coins.forEach((c) => score(srcOf(c)))
    return () => {
      listeners.delete(f)
    }
  }, [coins, srcOf])
  return coins.filter((c) => cache.get(srcOf(c)) === "ok")
}
