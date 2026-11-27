import { NextResponse, type NextRequest } from "next/server"
import { dexHot, dexSearch } from "../../../lib/dex"
import { varied } from "../../../lib/variety"

export const dynamic = "force-dynamic"

const COOKIE = "heytilly_session"
const AWAY = "We can't reach Tilly's line right now. Give it a minute and try again."

// Public market reads keep working from DexScreener when the HeyTilly server can't be reached.
const marketRead = async (path: string, request: NextRequest) => {
  try {
    if (path === "hot") return NextResponse.json(await dexHot())
    if (path === "coins") return NextResponse.json({ coins: await dexSearch(request.nextUrl.searchParams.get("q") ?? "") })
  } catch {
    return NextResponse.json({ error: "Live prices are taking a moment. Try again shortly." }, { status: 503 })
  }
  return null
}

const away = async (path: string[], request: NextRequest) => {
  if (request.method === "GET") {
    const read = await marketRead(path.join("/"), request)
    if (read) return read
    // Signed-out style reads stay a quiet 200 so pages fall back to their first-visit state.
    return NextResponse.json({ signedOut: true, away: true, error: AWAY }, { status: 200 })
  }
  return NextResponse.json({ error: AWAY }, { status: 503 })
}

const proxy = async (request: NextRequest, context: { params: Promise<{ path: string[] }> }) => {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")
  const { path } = await context.params
  if (!base) return away(path, request)

  const url = new URL(`${base}/${path.map(encodeURIComponent).join("/")}`)
  url.search = request.nextUrl.search

  const headers = new Headers()
  const contentType = request.headers.get("content-type")
  if (contentType) headers.set("content-type", contentType)
  const token = request.cookies.get(COOKIE)?.value
  if (token) headers.set("authorization", `Bearer ${token}`)
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) headers.set("x-forwarded-for", forwarded)
  // The server only believes the visitor's address when this proxy proves itself with the shared secret.
  // Vercel sets x-real-ip / x-vercel-forwarded-for itself, so a visitor cannot spoof them.
  const secret = process.env.SITE_PROXY_SECRET
  const visitor = (request.headers.get("x-real-ip") || request.headers.get("x-vercel-forwarded-for") || forwarded || "").split(",")[0]?.trim()
  if (secret && visitor) {
    headers.set("x-heytilly-proxy", secret)
    headers.set("x-heytilly-client-ip", visitor)
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD"
  let response: Response
  try {
    response = await fetch(url, {
      method: request.method,
      headers,
      body: hasBody ? await request.text() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    return away(path, request)
  }
  const text = await response.text()
  let payload: Record<string, unknown> = {}
  try {
    payload = text ? (JSON.parse(text) as Record<string, unknown>) : {}
  } catch {
    // a gateway page instead of the server's own JSON means the server is down
    if (response.status >= 502 && response.status <= 504) return away(path, request)
    return new NextResponse(text, {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "text/plain" },
    })
  }

  if (response.status >= 502 && response.status <= 504 && typeof payload.error !== "string") return away(path, request)

  // Signed-out reads come back as a quiet 200 so the browser console stays clean;
  // apiSend turns it back into ok: false, status 401 for the page.
  if (request.method === "GET" && response.status === 401) {
    return NextResponse.json({ ...payload, signedOut: true }, { status: 200 })
  }

  // the hot list never shows two coins that read as the same thing
  if (path.join("/") === "hot" && Array.isArray(payload.coins)) payload.coins = varied(payload.coins as Parameters<typeof varied>[0])

  const issued = typeof payload.token === "string" ? payload.token : ""
  if (issued) delete payload.token
  // Expected refusals (a mistyped number, a wrong code, an allowance used up) go back as a quiet 200
  // carrying the real status, so the page shows the message inline and the browser console stays clean.
  const refused = response.status >= 400 && response.status < 500
  const out = refused ? NextResponse.json({ ...payload, httpStatus: response.status }, { status: 200 }) : NextResponse.json(payload, { status: response.status })
  if (issued && response.ok) {
    out.cookies.set(COOKIE, issued, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
    })
  }
  return out
}

export const GET = proxy
export const POST = proxy
export const PATCH = proxy
export const DELETE = proxy
