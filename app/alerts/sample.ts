import { clearedLevel, nextLevel } from "../../lib/fmt"
import { buildCall, buildChat, pickMover, type ScriptCoin } from "../../lib/script"

// Design-review data for /alerts?review=sample. It is never used by default and the page labels it "Sample".
// Coins, logos and prices are the live hot list; the levels, the account and the conversations are examples.
export const sampleData = (hot: ScriptCoin[]) => {
  const now = Date.now()
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
  const c = (i: number) => hot[i % hot.length]
  const base = (i: number, id: string) => ({ id, ca: c(i).ca, ticker: c(i).ticker, name: c(i).name, image: c(i).image ?? null, marketCap: c(i).marketCap, priceUsd: c(i).priceUsd })
  const alerts = [
    { ...base(0, "s1"), metric: "mcap" as const, direction: "above" as const, level: nextLevel(c(0).marketCap) ?? 1e6, delivery: "call" as const, status: "armed", createdAt: ago(190), firedAt: null },
    { ...base(1, "s2"), metric: "mcap" as const, direction: "above" as const, level: (nextLevel(c(1).marketCap) ?? 1e6) * 0.6, delivery: "sms" as const, status: "armed", createdAt: ago(320), firedAt: null },
    { ...base(2, "s3"), metric: "mcap" as const, direction: "below" as const, level: (clearedLevel(c(2).marketCap) ?? 1e5) * 0.5, delivery: "call" as const, status: "paused", createdAt: ago(1500), firedAt: null },
    { ...base(3, "s4"), metric: "mcap" as const, direction: "above" as const, level: clearedLevel(c(3).marketCap) ?? 1e5, delivery: "call" as const, status: "fired", createdAt: ago(900), firedAt: ago(42) },
  ]
  const mover = pickMover(hot, c(3).ca) ?? c(0)
  const tilly = [
    { id: "m1", at: ago(42), kind: "alert" as const, ticker: c(3).ticker, durationS: 94, turns: buildCall(c(3)).chapters.flat() },
    { id: "m2", at: ago(260), kind: "talk" as const, ticker: mover.ticker, durationS: 38, turns: buildChat(mover) },
    { id: "m3", at: ago(1560), kind: "inbound" as const, ticker: null, durationS: 21, turns: [{ role: "you" as const, text: "Hey Tilly, text me next time instead." }, { role: "tilly" as const, text: "Sure. Your next alert comes as a text." }] },
  ]
  return {
    user: { phone: "+44 7700 900123", name: "Sam", timezone: "Europe/London", quietStart: "23:00", quietEnd: "07:00", ringsDefault: 3, stopped: false, callerNumber: null },
    alerts,
    calls: [{ id: "c1", alertId: "s4", status: "completed", answered: true, createdAt: ago(42) }],
    texts: [{ id: "t1", alertId: "s2", status: "delivered", createdAt: ago(2900) }],
    tier: { tier: { name: "Holder", allowanceLabel: "2 alerts a day", minutes: 10, minutesPer: "day" }, held: 250_000, remaining: 1, limit: 2, window: "day", wallet: "sample", minutesLeft: 7, minutesUsed: 3, minutesResetAt: new Date(new Date(now + 86_400_000).setHours(0, 0, 0, 0)).toISOString() },
    tilly,
  }
}
