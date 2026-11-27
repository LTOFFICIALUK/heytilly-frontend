import { NextResponse, type NextRequest } from "next/server"

// Same-origin copy of coin images so WebGL can use them as textures.
const HOSTS = new Set(["cdn.dexscreener.com", "dd.dexscreener.com", "ipfs.io", "pump.mypinata.cloud", "gateway.pinata.cloud", "arweave.net"])

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64")
const blank = () => new NextResponse(PIXEL, { headers: { "content-type": "image/png", "cache-control": "public, max-age=300", "x-heytilly-art": "none" } })

export const GET = async (request: NextRequest) => {
  const raw = request.nextUrl.searchParams.get("u") ?? ""
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return NextResponse.json({ error: "Bad image" }, { status: 400 })
  }
  if (url.protocol !== "https:" || !HOSTS.has(url.hostname)) return NextResponse.json({ error: "Bad image" }, { status: 400 })
  // A coin with no art answers with a clear pixel, so the page shows its ticker monogram and the console stays clean.
  let response: Response
  try {
    response = await fetch(url, { headers: { accept: "image/*" }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) })
  } catch {
    return blank()
  }
  if (!response.ok) return blank()
  const type = response.headers.get("content-type") ?? "image/png"
  if (!type.startsWith("image/")) return blank()
  return new NextResponse(await response.arrayBuffer(), {
    headers: { "content-type": type, "cache-control": "public, max-age=3600, s-maxage=86400" },
  })
}
