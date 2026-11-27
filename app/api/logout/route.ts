import { NextResponse } from "next/server"

export const POST = async () => {
  const out = NextResponse.json({ ok: true })
  out.cookies.set("heytilly_session", "", { path: "/", maxAge: 0 })
  return out
}
