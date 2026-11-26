import { NextResponse, type NextRequest } from "next/server"

// Same-origin copy of coin images so WebGL can use them as textures.
const HOSTS = new Set(["cdn.dexscreener.com", "dd.dexscreener.com", "ipfs.io", "pump.mypinata.cloud", "gateway.pinata.cloud", "arweave.net"])

export const GET = async (request: NextRequest) => {
  const raw = request.nextUrl.searchParams.get("u") ?? ""
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return NextResponse.json({ error: "Bad image" }, { status: 400 })
  }
  if (url.protocol !== "https:" || !HOSTS.has(url.hostname)) return NextResponse.json({ error: "Bad image" }, { status: 400 })
  const response = await fetch(url, { headers: { accept: "image/*" }, next: { revalidate: 3600 } })
  if (!response.ok) return NextResponse.json({ error: "Missing" }, { status: 404 })
  const type = response.headers.get("content-type") ?? "image/png"
  if (!type.startsWith("image/")) return NextResponse.json({ error: "Bad image" }, { status: 400 })
  return new NextResponse(await response.arrayBuffer(), {
    headers: { "content-type": type, "cache-control": "public, max-age=3600, s-maxage=86400" },
  })
}
