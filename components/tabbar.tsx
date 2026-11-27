"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

// Phone-only bottom bar. Icons are drawn at one stroke weight.
const ITEMS = [
  { href: "/", label: "Tilly", d: "M6.5 4.5h2.7l1.5 4-2 1.3a10 10 0 0 0 5.5 5.5l1.3-2 4 1.5v2.7a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.7a2 2 0 0 1 2-2.2z" },
  { href: "/app", label: "Set", d: "M12 5v14M5 12h14" },
  { href: "/alerts", label: "Alerts", d: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" },
  { href: "/holders", label: "Holders", d: "M12 3.5l2.6 5.3 5.900.900-4.3 4.1 1 5.800-5.200-2.700-5.2 2.7 1-5.800-4.300-4.1 5.900-.9z" },
]

const TabBar = () => {
  const path = usePathname()
  return (
    <nav className="tabbar" aria-label="Sections">
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={item.d} /></svg>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  )
}

export default TabBar
