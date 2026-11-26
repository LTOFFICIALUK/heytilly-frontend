import { TIERS } from "../config/brand"
import { compact } from "../lib/fmt"
import { Mark } from "./marks"
import { STACKS } from "./props"

// Holder tiers drawn as rendered stacks of HeyMia coins on the stage floor.
// Each stack grows with the tier and carries its alert allowance as the figure above it.
const split = (allowance: string) => {
  const m = allowance.match(/^(\d+)\s+(.*)$/)
  return m ? { n: m[1], unit: m[2] } : { n: "", unit: allowance }
}

const TierStacks = ({ current }: { current?: string | null }) => (
  <div className="tiers">
    <ol className="stacks">
      {TIERS.map((t, i) => {
        const s = STACKS[i]
        const fig = split(t.allowance)
        const [tl, tr, br, bl] = s.face
        const face = { left: `${bl[0] * 100}%`, top: `${tl[1] * 100}%`, width: `${(br[0] - bl[0]) * 100}%`, height: `${(bl[1] - tl[1]) * 100}%` }
        return (
          <li key={t.name} className={`stack${current === t.name ? " on" : ""}`}>
            <div className="stack-pic" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
              <picture>
                <source srcSet={`/stage/stack-${i + 1}.avif`} type="image/avif" />
                <img src={`/stage/stack-${i + 1}.webp`} alt="" width={s.w} height={s.h} loading="lazy" decoding="async" />
              </picture>
              <span className="stack-mark" style={face} aria-hidden="true"><Mark size={40} preserveAspectRatio="none" aria-label={undefined} role="presentation" /></span>
              <p className="stack-fig" style={{ bottom: `calc(${(1 - s.crown[1]) * 100}% + 0.5em)` }}>
                <b className="num">{fig.n}</b>
                <span>{fig.unit}</span>
              </p>
            </div>
            <div className="stack-info">
              <b>{t.name}</b>
              <span className="num">{t.held ? `Hold ${compact(t.held)}` : "No wallet needed"}</span>
              <span>{t.extra}</span>
              {current === t.name ? <em>Your tier</em> : null}
            </div>
          </li>
        )
      })}
    </ol>
    <ul className="tier-list">
      {TIERS.map((t) => (
        <li key={t.name} className={current === t.name ? "on" : ""}>
          <b>{t.name}</b>
          <span className="num">{t.held ? `Hold ${compact(t.held)}` : "No wallet"}</span>
          <span>{t.allowance}</span>
        </li>
      ))}
    </ul>
  </div>
)

export default TierStacks
