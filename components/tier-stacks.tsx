import { TIERS, type Tier } from "../config/brand"
import { compact } from "../lib/fmt"
import { Mark } from "./marks"
import { STACKS } from "./props"

// Holder tiers drawn as rendered stacks of HeyMia coins on the stage floor.
// Each stack grows with the tier and carries its two allowances above it: alerts and call minutes.
const per = (p: "week" | "day") => (p === "day" ? "a day" : "a week")

const Bell = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 20.500a2 2 0 0 0 4 0" /></svg>
)
const Phone = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6.500 4.500h2.700l1.500 4-2 1.300a10 10 0 0 0 5.500 5.500l1.300-2 4 1.500v2.700a2 2 0 0 1-2.200 2A15.500 15.500 0 0 1 4.500 6.700a2 2 0 0 1 2-2.200z" /></svg>
)

const TierStacks = ({ current, tiers = TIERS }: { current?: string | null; tiers?: Tier[] }) => (
  <div className="tiers">
    <ol className="stacks">
      {tiers.map((t, i) => {
        const s = STACKS[i]
        const [tl, , br, bl] = s.face
        const face = { left: `${bl[0] * 100}%`, top: `${tl[1] * 100}%`, width: `${(br[0] - bl[0]) * 100}%`, height: `${(bl[1] - tl[1]) * 100}%` }
        const same = t.alertsPer === t.minutesPer
        return (
          <li key={t.name} className={`stack${current === t.name ? " on" : ""}`}>
            <div className="stack-pic" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
              <picture>
                <source srcSet={`/stage/stack-${i + 1}.avif`} type="image/avif" />
                <img src={`/stage/stack-${i + 1}.webp`} alt="" width={s.w} height={s.h} loading="lazy" decoding="async" />
              </picture>
              <span className="stack-mark" style={face} aria-hidden="true"><Mark size={40} preserveAspectRatio="none" aria-label={undefined} role="presentation" /></span>
              <div className="stack-fig" style={{ bottom: `calc(${(1 - s.crown[1]) * 100}% + 12px)` }}>
                <p className="stack-figs">
                  <span><b className="num">{t.alerts}</b><i><Bell />{t.alerts === 1 ? "alert" : "alerts"}{same ? "" : ` ${per(t.alertsPer)}`}</i></span>
                  <span><b className="num">{t.minutes}</b><i><Phone />min{same ? "" : ` ${per(t.minutesPer)}`}</i></span>
                </p>
                {same ? <span className="stack-per">{per(t.alertsPer)}</span> : null}
              </div>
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
      {tiers.map((t) => (
        <li key={t.name} className={current === t.name ? "on" : ""}>
          <b>{t.name}</b>
          <span className="num">{t.held ? `Hold ${compact(t.held)}` : "No wallet"}</span>
          <span>{t.alerts} {t.alerts === 1 ? "alert" : "alerts"} {per(t.alertsPer)}</span>
          <span>{t.minutes} min with Mia {per(t.minutesPer)}</span>
        </li>
      ))}
    </ul>
  </div>
)

export default TierStacks
