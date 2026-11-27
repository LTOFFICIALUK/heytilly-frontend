"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Mark, Wordmark } from "./marks"
import { TalkButton } from "./talk"

const LINKS = [
  { href: "/app", label: "Set an alert" },
  { href: "/alerts", label: "My alerts" },
  { href: "/holders", label: "Holders" },
]

const Nav = () => {
  const path = usePathname()
  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label="HeyTilly home">
        <Mark size={22} />
        <Wordmark height={15} />
      </Link>
      <nav className="nav-links" aria-label="Main">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
      <TalkButton className="btn sm nav-cta" />
    </header>
  )
}

export default Nav
