import { leftWord, minWord, perWord, refillWord, type Minutes } from "../lib/tier"

// Talk time drawn as the call waveform: lit bars are minutes left, quiet bars are minutes used.
const BARS = [0.4, 0.65, 0.9, 0.55, 0.75, 1, 0.6, 0.8, 0.45, 0.95, 0.6, 0.35, 0.7, 0.85, 0.5, 0.65, 0.9, 0.55, 0.4, 0.75, 0.55, 0.45, 0.8, 0.6]

const MinutesGauge = ({ m, compact = false }: { m: Minutes; compact?: boolean }) => {
  const known = m.left != null
  const share = known ? Math.max(0, Math.min(1, (m.left as number) / Math.max(1, m.total))) : 1
  const lit = Math.round(share * BARS.length)
  const out = known && (m.left as number) <= 0
  return (
    <div className={`mins${compact ? " compact" : ""}${known ? "" : " plain"}`}>
      <div className="mins-text">
        <span className="mins-k">Talk time</span>
        {known ? (
          <b className="num">{minWord(m.left as number)} <small>of {m.total} left {leftWord(m.per)}</small></b>
        ) : (
          <b className="num">{m.total} min <small>with Tilly {perWord(m.per)}</small></b>
        )}
      </div>
      <div className="mins-wave" role="img" aria-label={known ? `${minWord(m.left as number)} of ${m.total} left ${leftWord(m.per)}` : `${m.total} minutes with Tilly ${perWord(m.per)}`}>
        {BARS.map((h, i) => <i key={i} className={i < lit ? "on" : ""} style={{ height: `${h * 100}%` }} />)}
      </div>
      {out ? <p className="mins-note">You've had all your talk time for now. It refills {refillWord(m.resetAt, m.per)}.</p> : null}
    </div>
  )
}

export default MinutesGauge
