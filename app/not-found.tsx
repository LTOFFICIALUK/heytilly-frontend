import type { Metadata } from "next"
import Link from "next/link"
import CallScreen from "../components/call-screen"
import Device from "../components/device"
import { TalkButton } from "../components/talk"

export const metadata: Metadata = { title: "Back to Tilly. HeyTilly" }

// Any address the site doesn't have lands here, in the site's own style, with two ways on.
const NotFound = () => (
  <div className="lost">
    <div className="lost-copy">
      <h1>You've wandered off the call.</h1>
      <p className="lede">Tilly is one tap away. Head home, or have her ring you now.</p>
      <div className="cta-row">
        <TalkButton />
        <Link className="btn ghost" href="/">Go to the home page</Link>
      </div>
      <Link className="tlink" href="/app">Set an alert</Link>
    </div>
    <div className="lost-stage">
      <Device shot="front" priority>
        <CallScreen mode="idle" coin={null} idleLine="Tilly is one tap away." />
      </Device>
    </div>
  </div>
)

export default NotFound
