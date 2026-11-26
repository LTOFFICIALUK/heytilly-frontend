"use client"

import { useEffect, useRef } from "react"
import { apply, homography, hull, inside, invert, type Pt } from "../lib/homography"
import { SHOTS, type ShotName } from "./shots"

// The stage floor: a field of fine points lying on the same floor plane as the render,
// projected with the render's camera. When Mia rings, the ring travels out across the floor
// from the foot of the phone. The floor also lifts exactly under the cursor, and above the
// horizon rings of points travel out from the cursor through the air.
type Dot = { wx: number; wy: number; x: number; y: number; s: number; r: number; a: number }

const Floor = ({ shot, ringing, target }: { shot: ShotName; ringing: boolean; target: string }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  const ring = useRef(ringing)
  ring.current = ringing

  useEffect(() => {
    const canvas = ref.current
    const stage = canvas?.parentElement
    if (!canvas || !stage) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const meta = SHOTS[shot]
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let dots: Dot[] = []
    let H: number[] = []
    let Hinv: number[] = []
    let W = 0
    let Hh = 0
    let dpr = 1
    let horizon = 0
    let cursor: { x: number; y: number } | null = null
    let raf = 0
    let visible = true
    let accent = [185, 162, 255]
    const rings: number[] = []
    let lastRing = -10

    const readAccent = () => {
      const v = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()
      const m = v.match(/^#([0-9a-f]{6})$/i)
      if (m) accent = [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)]
    }

    const build = () => {
      const dev = stage.querySelector<HTMLElement>(target)
      const sr = stage.getBoundingClientRect()
      W = sr.width
      Hh = sr.height
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(Hh * dpr)
      if (!dev) return
      const dr = dev.getBoundingClientRect()
      const ox = dr.left - sr.left
      const oy = dr.top - sr.top
      const toPx = ([u, v]: number[]): Pt => [ox + u * dr.width, oy + v * dr.height]
      H = homography(meta.floor.map((f) => f[0] as Pt), meta.floor.map((f) => toPx(f[1])))
      Hinv = invert(H)
      // the horizon is where the floor's far points converge
      horizon = apply(H, 0, 4000)[1]
      const body = hull(meta.body.map(toPx))
      const small = W < 700
      const step = small ? 0.2 : 0.135
      const next: Dot[] = []
      for (let wy = -5.2; wy < 26; wy += step * (wy > 8 ? 2 : 1)) {
        for (let wx = -9; wx <= 9; wx += step * (wy > 8 ? 2 : 1)) {
          const [x, y, w] = apply(H, wx, wy)
          if (w <= 0 || x < -20 || x > W + 20 || y < horizon || y > Hh + 20) continue
          if (inside(body, x, y)) continue
          const [x2] = apply(H, wx + 0.1, wy)
          const scale = Math.abs(x2 - x) / 0.1
          const far = Math.min(1, Math.max(0, (y - horizon) / (Hh * 0.16)))
          next.push({ wx, wy, x, y, s: scale, r: Math.hypot(wx, wy), a: far })
        }
      }
      dots = next
      readAccent()
    }

    const draw = (ms: number) => {
      raf = 0
      const t = ms / 1000
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, Hh)
      if (ring.current && !still) {
        // two short pulses, then a rest: the rhythm of a phone ringing on a table
        const phase = t % 2.6
        if (t - lastRing > 0.3 && (phase < 0.05 || (phase > 0.42 && phase < 0.47))) {
          rings.push(t)
          lastRing = t
        }
      }
      while (rings.length && t - rings[0] > 5) rings.shift()
      let cw: [number, number] | null = null
      if (cursor && cursor.y > horizon + 2) {
        const [fx, fy, fw] = apply(Hinv, cursor.x, cursor.y)
        if (fw !== 0) cw = [fx, fy]
      }
      const [ar, ag, ab] = accent
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i]
        let wave = 0
        for (let k = 0; k < rings.length; k++) {
          const age = t - rings[k]
          const front = (d.r - age * 2.4) / 0.2
          wave += Math.exp(-front * front) * Math.exp(-age * 0.75)
        }
        let touch = 0
        if (cw) {
          const dx = d.wx - cw[0]
          const dy = d.wy - cw[1]
          touch = Math.exp(-(dx * dx + dy * dy) / 0.16)
        }
        const e = Math.min(1, wave + touch)
        const size = Math.min(1.7, Math.max(0.5, d.s * 0.0026)) * (1 + wave * 0.9 + touch * 1.6)
        const lift = wave * 0.016 * d.s
        const alpha = d.a * (0.2 + e * 0.8)
        if (e > 0.02) ctx.fillStyle = `rgba(${Math.round(255 + (ar - 255) * e)},${Math.round(255 + (ag - 255) * e)},${Math.round(255 + (ab - 255) * e)},${alpha})`
        else ctx.fillStyle = `rgba(255,255,255,${alpha})`
        if (size < 0.8) ctx.fillRect(d.x - size, d.y - lift - size, size * 2, size * 2)
        else {
          ctx.beginPath()
          ctx.arc(d.x, d.y - lift, size, 0, 6.2832)
          ctx.fill()
        }
      }
      // Above the horizon there is no floor to lift, so the air answers instead:
      // rings of the same fine points travel out from exactly where the cursor is, like a ringtone.
      // They fade out over the first band of floor, where the points are still too faint to show a lift.
      const air = cursor ? Math.max(0, Math.min(1, 1 - (cursor.y - horizon - Hh * 0.05) / (Hh * 0.1))) : 0
      if (cursor && air > 0.01) {
        const N = 3
        for (let k = 0; k < N; k++) {
          const ph = still ? (k + 1) / (N + 1) : (t * 0.45 + k / N) % 1
          const rad = 10 + ph * 74
          const fade = Math.sin(ph * Math.PI)
          const count = Math.max(10, Math.round(rad * 0.62))
          ctx.fillStyle = `rgba(${ar},${ag},${ab},${0.85 * fade * air})`
          for (let j = 0; j < count; j++) {
            const ang = (j / count) * 6.2832 + k * 0.4
            const px = cursor.x + Math.cos(ang) * rad
            const py = cursor.y + Math.sin(ang) * rad * 0.94
            ctx.fillRect(px - 0.8, py - 0.8, 1.6, 1.6)
          }
        }
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${0.95 * air})`
        ctx.beginPath()
        ctx.arc(cursor.x, cursor.y, 1.8, 0, 6.2832)
        ctx.fill()
      }
      if (!still && visible) raf = requestAnimationFrame(draw)
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      cursor = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom ? { x: e.clientX - r.left, y: e.clientY - r.top } : null
      if (still) kick()
    }
    const leave = () => {
      cursor = null
      if (still) kick()
    }
    const rebuild = () => {
      build()
      kick()
    }
    const ro = new ResizeObserver(rebuild)
    ro.observe(stage)
    const dev = stage.querySelector<HTMLElement>(target)
    if (dev) ro.observe(dev)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) kick()
    })
    io.observe(canvas)
    const mo = new MutationObserver(() => {
      readAccent()
      kick()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-cw"] })
    window.addEventListener("pointermove", move, { passive: true })
    document.addEventListener("pointerleave", leave)
    rebuild()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      window.removeEventListener("pointermove", move)
      document.removeEventListener("pointerleave", leave)
    }
  }, [shot, target])

  return <canvas ref={ref} className="floor" aria-hidden="true" />
}

export default Floor
