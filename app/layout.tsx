import type { Metadata, Viewport } from "next"
import { BRAND } from "../config/brand"
import Nav from "../components/nav"
import Footer from "../components/footer"
import TabBar from "../components/tabbar"
import Talk from "../components/talk"
import Switcher from "../components/switcher"
import "./globals.css"

const image = "/og-heytilly-pigtails-1200x630.png"
const title = "HeyTilly. Your coin hits the level, Tilly calls you."

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title,
  description: BRAND.description,
  applicationName: BRAND.name,
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/heytilly-icon.svg", type: "image/svg+xml" }, { url: "/heytilly-icon-32.png", sizes: "32x32" }], apple: "/heytilly-touch-icon.png" },
  openGraph: {
    siteName: BRAND.name,
    title,
    description: BRAND.description,
    url: BRAND.url,
    images: [{ url: image, width: 1200, height: 630, alt: "A phone on a black stage with an incoming call from Tilly" }],
  },
  twitter: { card: "summary_large_image", site: `@${BRAND.x}`, creator: `@${BRAND.x}`, title: BRAND.name, description: BRAND.description, images: [image] },
}

const DIR_SCRIPT = `(function(){try{var T={lilac:'#B9A2FF',rose:'#FF9CC9',ice:'#8FD8FF',gold:'#F4C56B'};var D={a:['lilac','rose'],b:['lilac','ice'],c:['lilac','gold']};var p=new URLSearchParams(location.search);var v=(p.get('v')||'a').toLowerCase();if(!D[v])v='a';var t=(p.get('tone')||'').toLowerCase();if(D[v].indexOf(t)<0)t=D[v][0];var e=document.documentElement;e.setAttribute('data-dir',v);e.style.setProperty('--accent',T[t]);}catch(_){}})();`

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover" }

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="en">
    <head>
      <script dangerouslySetInnerHTML={{ __html: DIR_SCRIPT }} />
      <link rel="preload" href="/fonts/funnel-display.woff2" as="font" type="font/woff2" crossOrigin="" />
      <link rel="preload" href="/fonts/funnel-sans.woff2" as="font" type="font/woff2" crossOrigin="" />
    </head>
    <body>
      <div className="shell">
        <Nav />
        <main className="main">{children}</main>
        <Footer />
      </div>
      <TabBar />
      <Talk />
      <Switcher />
    </body>
  </html>
)

export default RootLayout
