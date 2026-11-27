import type { Metadata } from "next"

export const metadata: Metadata = { title: "Privacy · HeyTilly" }

const Page = () => (
  <div className="prose">
    <h1>Privacy</h1>
    <p>HeyTilly keeps your phone number, the alerts you set, a record of the calls and texts Tilly sends you, and the transcript of each call so you can read it back on your alerts page. If you link Phantom, HeyTilly keeps the wallet address so it can read your holder balance.</p>
    <p>Your number is never sold or shared. Twilio places the calls and texts. Tilly's voice and her answers are produced by AI services that process the audio of your call while it happens.</p>
    <p>To delete your data, use Stop everything in your settings and message @heytillyfun on X.</p>
  </div>
)

export default Page
