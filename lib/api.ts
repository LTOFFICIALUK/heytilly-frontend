export const AWAY = "We can't reach Tilly's line right now. Give it a minute and try again."

export const apiSend = async (path: string, body?: unknown, method = "POST") => {
  try {
    const response = await fetch(`/api/${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>
    const error = typeof payload.error === "string" ? payload.error : ""
    const away = payload.away === true || response.status === 503
    if (payload.signedOut === true) return { ok: false, status: 401, payload, error, away }
    if (typeof payload.httpStatus === "number") return { ok: false, status: payload.httpStatus, payload, error, away }
    return { ok: response.ok, status: response.status, payload, error, away }
  } catch {
    return { ok: false, status: 0, payload: {} as Record<string, unknown>, error: AWAY, away: true }
  }
}
