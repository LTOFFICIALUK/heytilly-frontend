import type { Metadata, Viewport } from "next"
import { Funnel_Display, Funnel_Sans, Red_Hat_Mono } from "next/font/google"
import { BRAND, STORE } from "../config/brand"
import Nav from "../components/nav"
import Footer from "../components/footer"
import TabBar from "../components/tabbar"
import Talk from "../components/talk"
import "./globals.css"

const display = Funnel_Display({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--f-display", display: "swap" })
const text = Funnel_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-text", display: "swap" })
const mono = Red_Hat_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-mono", display: "swap" })

const image = "/og-heymia-the-call-1200x630.png"
const title = "HeyMia. Your coin hits the level, Mia calls you."

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title,
  description: BRAND.description,
  applicationName: BRAND.name,
  icons: { icon: [{ url: "/heymia-icon.svg", type: "image/svg+xml" }, { url: "/heymia-icon-32.png", sizes: "32x32" }], apple: "/heymia-touch-icon.png" },
  openGraph: {
    siteName: BRAND.name,
    title,
    description: BRAND.description,
    url: BRAND.url,
    images: [{ url: image, width: 1200, height: 630, alt: "A phone on a black stage with an incoming call from Mia" }],
  },
  twitter: { card: "summary_large_image", site: `@${BRAND.x}`, title: BRAND.name, description: BRAND.description, images: [image] },
}

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark", width: "device-width", initialScale: 1 }

// Sets the saved accent colourway before first paint.
const INIT = `(function(){try{var c=localStorage.getItem('${STORE.colourway}');document.documentElement.dataset.cw=(c==='mint'||c==='lilac')?c:'lilac'}catch(e){document.documentElement.dataset.cw='lilac'}})();`

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="en" data-cw="lilac" className={`${display.variable} ${text.variable} ${mono.variable}`} suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: INIT }} />
    </head>
    <body>
      <div className="shell">
        <Nav />
        <main className="main">{children}</main>
        <Footer />
      </div>
      <TabBar />
      <Talk />
    </body>
  </html>
)

export default RootLayout
