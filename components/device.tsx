"use client"

import { useEffect, useRef, useState } from "react"
import { quadMatrix, type Pt } from "../lib/homography"
import { SHOTS, type ShotName } from "./shots"

// The rendered phone with live HTML laid exactly over its screen.
// The render gives the four screen corners (and their mirror image in the floor);
// a projective transform pins the HTML to them at any size.
export const SCREEN_W = 320
export const SCREEN_H = 698

const Device = ({ shot, children, mirror, className = "", priority = false }: { shot: ShotName; children: React.ReactNode; mirror?: React.ReactNode; className?: string; priority?: boolean }) => {
  const meta = SHOTS[shot]
  const box = useRef<HTMLDivElement>(null)
  const [m, setM] = useState<{ screen: string; mirror: string } | null>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const px = (pts: number[][]) => pts.map(([x, y]) => [x * w, y * h] as Pt)
      setM({ screen: quadMatrix(SCREEN_W, SCREEN_H, px(meta.screen)), mirror: quadMatrix(SCREEN_W, SCREEN_H, px(meta.mirror)) })
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [meta])

  // Where the phone meets the floor: the footprint of its base, used for the contact shadow.
  const foot = [0, 2, 6, 4].map((i) => meta.body[i].join(",")).join(" ")

  // Only the floor in front of the base takes the shadow, so the metal edge keeps its highlight.
  const [a, b] = [meta.body[0], meta.body[4]]
  const front = [a, b, [b[0] + 0.3, b[1] + 0.4], [a[0] - 0.3, a[1] + 0.4]].map((p) => p.join(",")).join(" ")

  return (
    <div className={`device ${className}`} ref={box} style={{ aspectRatio: `${meta.w} / ${meta.h}`, ["--base" as string]: meta.base[1] }} data-shot={shot}>
      <svg className="device-foot" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <filter id={`foot-${shot}`} x="-0.5" y="-0.5" width="2" height="2" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="0.012 0.009" />
          </filter>
          <clipPath id={`floor-${shot}`}><polygon points={front} /></clipPath>
        </defs>
        <g clipPath={`url(#floor-${shot})`}><polygon points={foot} filter={`url(#foot-${shot})`} /></g>
      </svg>
      <picture>
        <source srcSet={`/stage/${shot}.avif`} type="image/avif" />
        <img className="device-img" src={`/stage/${shot}.webp`} alt="A slab phone standing on a black reflective stage" width={meta.w} height={meta.h} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" />
      </picture>
      {m ? (
        <>
          <div className="device-mirror" style={{ width: SCREEN_W, height: SCREEN_H, transform: m.mirror }} aria-hidden="true" inert>
            {mirror ?? children}
          </div>
          <div className="device-screen" style={{ width: SCREEN_W, height: SCREEN_H, transform: m.screen }}>
            {children}
          </div>
        </>
      ) : null}
    </div>
  )
}

export default Device
