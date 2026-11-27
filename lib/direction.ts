"use client"

import { useEffect, useState } from "react"

// Three design directions, each selectable with ?v=a|b|c, each with a second colour via ?tone=.
// Black stage throughout; lilac is the signature accent and the default of every direction.
export type Dir = "a" | "b" | "c"

export const TONES: Record<string, string> = {
  lilac: "#B9A2FF",
  rose: "#FF9CC9",
  ice: "#8FD8FF",
  gold: "#F4C56B",
}

export type DirMeta = { key: Dir; name: string; blurb: string; head: string; lede: string; tones: string[] }

export const DIRS: Record<Dir, DirMeta> = {
  a: {
    key: "a",
    name: "The Call",
    blurb: "3D phone ringing on the stage",
    head: "Your coin moves.\nTilly calls.",
    lede: "Set a level on any Solana coin. When it hits, Tilly phones you, tells you, and stays on the line for your questions.",
    tones: ["lilac", "rose"],
  },
  b: {
    key: "b",
    name: "The Signal",
    blurb: "Voice-first, soundwave hero",
    head: "She calls.\nThen she talks.",
    lede: "The second your level hits, Tilly rings — a real voice on a real call. Stay on the line and ask her anything about the coin.",
    tones: ["lilac", "ice"],
  },
  c: {
    key: "c",
    name: "The Line",
    blurb: "Warm, the-second-it-hits framing",
    head: "A call, the\nsecond it hits.",
    lede: "Pick a coin. Say where you want the call. Tilly watches it and phones the instant it lands, reading you the numbers out loud.",
    tones: ["lilac", "gold"],
  },
}

export const DIR_LIST: Dir[] = ["a", "b", "c"]

export const resolve = (v: string | null, t: string | null): { dir: Dir; tone: string } => {
  const dir = (DIR_LIST.includes((v || "").toLowerCase() as Dir) ? (v as string).toLowerCase() : "a") as Dir
  let tone = (t || "").toLowerCase()
  if (!DIRS[dir].tones.includes(tone)) tone = DIRS[dir].tones[0]
  return { dir, tone }
}

export const useDirection = () => {
  const [state, setState] = useState<{ dir: Dir; tone: string }>({ dir: "a", tone: "lilac" })
  useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(window.location.search)
      setState(resolve(p.get("v"), p.get("tone")))
    }
    read()
    window.addEventListener("popstate", read)
    return () => window.removeEventListener("popstate", read)
  }, [])
  return state
}
