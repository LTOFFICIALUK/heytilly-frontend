import type { Metadata } from "next"
import MyAlerts from "./my-alerts"

export const metadata: Metadata = { title: "My alerts · HeyTilly" }

const Page = () => <MyAlerts />

export default Page
