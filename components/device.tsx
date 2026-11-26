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

  return (
    <div className={`device ${className}`} ref={box} style={{ aspectRatio: `${meta.w} / ${meta.h}` }} data-shot={shot}>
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
