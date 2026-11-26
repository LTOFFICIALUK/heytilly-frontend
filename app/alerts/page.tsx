import type { Metadata } from "next"
import MyAlerts from "./my-alerts"

export const metadata: Metadata = { title: "My alerts · HeyMia" }

const Page = () => <MyAlerts />

export default Page
