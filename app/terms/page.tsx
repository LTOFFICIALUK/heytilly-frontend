import type { Metadata } from "next"

export const metadata: Metadata = { title: "Terms · HeyTilly" }

const Page = () => (
  <div className="prose">
    <h1>Terms</h1>
    <p>HeyTilly phones or texts you when a coin you pick reaches a level you set. Tilly is an AI voice. She reads market data from public sources such as DexScreener and answers questions about it during the call.</p>
    <p>Prices move fast and data can arrive late, so a call can reach you after the level has passed. HeyTilly is an alert and information service. It doesn't trade for you, hold your funds or give financial advice. Holding $tilly raises how many alerts you can set. It doesn't pay you anything.</p>
    <p>You agree HeyTilly can call and text the number you check. Reply STOP to a text, press 9 on a call, or use Stop everything in your settings to end all calls and texts.</p>
  </div>
)

export default Page
