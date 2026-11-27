"use client"

import { useState } from "react"
import { KEY } from "./props"

// Good-to-know, set on a phone keypad: press a key, Tilly answers.
// The keys are one rendered slab key; the lit key takes the accent like the Answer button.
const KEYS = [
  { label: "Real call", q: "Is this a real phone call?", a: "Yes. Your phone rings like any other call. Pick up and I'm on the line, talking and listening in real time." },
  { label: "Coins", q: "Which coins can you watch?", a: "Any Solana coin with a live pair on DexScreener. Search by ticker or name, or paste the contract address." },
  { label: "Questions", q: "What can I ask you?", a: "Anything about the coin's numbers: market cap, price, volume and how it has moved. You can also set a new alert or switch to texts, just by saying it." },
  { label: "Advice", q: "Do you give financial advice?", a: "I read you the numbers and keep you company on the chart. What you do with them is always your call." },
  { label: "Cost", q: "What does it cost?", a: "One alert and five minutes of talk time a week are free, with no wallet needed. Holders get more of both, every day, up to a hundred alerts and two hours with me. Linking Phantom is a signed message, never a transaction." },
  { label: "Stop", q: "How do I stop the calls?", a: "Press 9 during a call, reply STOP to a text, or use Stop everything in your settings. It takes effect straight away." },
]

const [tl, , br] = KEY.face
const FACE = { left: `${tl[0] * 100}%`, top: `${tl[1] * 100}%`, width: `${(br[0] - tl[0]) * 100}%`, height: `${(br[1] - tl[1]) * 100}%` }

const Keypad = () => {
  const [on, setOn] = useState(0)
  const move = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? 3 : e.key === "ArrowUp" ? -3 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + KEYS.length) % KEYS.length
    setOn(next)
    document.getElementById(`pad-key-${next}`)?.focus()
  }
  const k = KEYS[on]
  return (
    <div className="faq-pad">
      <div className="pad-read" role="tabpanel" id="pad-read" aria-labelledby={`pad-key-${on}`}>
        <p className="you" key={`q${on}`}><span>You</span>{k.q}</p>
        <p className="tilly" key={`a${on}`}><span>Tilly</span>{k.a}</p>
      </div>
      <div className="pad" role="tablist" aria-label="Questions">
        {KEYS.map((key, i) => (
          <button key={key.label} id={`pad-key-${i}`} type="button" role="tab" aria-selected={on === i} aria-controls="pad-read" tabIndex={on === i ? 0 : -1} className={`pad-key${on === i ? " on" : ""}`} onClick={() => setOn(i)} onKeyDown={(e) => move(e, i)}>
            <picture>
              <source srcSet="/stage/key.avif" type="image/avif" />
              <img src="/stage/key.webp" alt="" width={KEY.w} height={KEY.h} loading="lazy" decoding="async" />
            </picture>
            <span className="pad-face" style={FACE}>
              <b className="num">{i + 1}</b>
              <small>{key.label}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default Keypad
