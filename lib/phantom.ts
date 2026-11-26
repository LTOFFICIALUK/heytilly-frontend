type PhantomKey = { toString: () => string }

export type PhantomProvider = {
  isPhantom?: boolean
  publicKey?: PhantomKey | null
  connect: (options?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: PhantomKey }>
  signMessage?: (message: Uint8Array) => Promise<Uint8Array | { signature: Uint8Array }>
}

export const signPhantomMessage = async (provider: PhantomProvider, message: string) => {
  if (!provider.signMessage) return null
  const signed = await provider.signMessage(new TextEncoder().encode(message))
  const bytes = signed instanceof Uint8Array ? signed : signed.signature
  let binary = ""
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

type SolanaWindow = Window & {
  phantom?: { solana?: PhantomProvider }
  solana?: PhantomProvider
}

export const phantomProvider = () => {
  if (typeof window === "undefined") return null
  const solana = window as SolanaWindow
  if (solana.phantom?.solana?.isPhantom) return solana.phantom.solana
  if (solana.solana?.isPhantom) return solana.solana
  return null
}

export const waitForPhantom = async () => {
  const ready = phantomProvider()
  if (ready) return ready
  return new Promise<PhantomProvider | null>((resolve) => {
    const finish = () => resolve(phantomProvider())
    window.addEventListener("phantom#initialized", finish, { once: true })
    window.setTimeout(finish, 1200)
  })
}
