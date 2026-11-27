// HeyTilly marks. Black-and-white only: both draw in currentColor so they sit on any surface.
// Mark: Tilly — a round head with two hanging pigtails and two dot eyes. One solid path; the eyes
// are knockout cuts (nonzero fill-rule) so they read as holes on any background. Symbolic, not literal.
import type { SVGProps } from "react"

const PIGTAILS = "M74 42C74 55.25 63.25 66 50 66C36.75 66 26 55.25 26 42C26 28.75 36.75 18 50 18C63.25 18 74 28.75 74 42ZM33.41 46.33C36.44 54.63 35.35 62.65 30.99 64.24C26.63 65.82 20.65 60.38 17.63 52.07C14.6 43.77 15.69 35.75 20.05 34.16C24.41 32.58 30.39 38.02 33.41 46.33ZM35.52 42.48C35.52 45.35 33.19 47.68 30.32 47.68C27.45 47.68 25.12 45.35 25.12 42.48C25.12 39.61 27.45 37.28 30.32 37.28C33.19 37.28 35.52 39.61 35.52 42.48ZM82.37 52.07C79.35 60.38 73.37 65.82 69.01 64.24C64.65 62.65 63.56 54.63 66.59 46.33C69.61 38.02 75.59 32.58 79.95 34.16C84.31 35.75 85.4 43.77 82.37 52.07ZM74.88 42.48C74.88 45.35 72.55 47.68 69.68 47.68C66.81 47.68 64.48 45.35 64.48 42.48C64.48 39.61 66.81 37.28 69.68 37.28C72.55 37.28 74.88 39.61 74.88 42.48ZM45.4 38C45.4 35.57 43.43 33.6 41 33.6C38.57 33.6 36.6 35.57 36.6 38C36.6 40.43 38.57 42.4 41 42.4C43.43 42.4 45.4 40.43 45.4 38ZM63.4 38C63.4 35.57 61.43 33.6 59 33.6C56.57 33.6 54.6 35.57 54.6 38C54.6 40.43 56.57 42.4 59 42.4C61.43 42.4 63.4 40.43 63.4 38Z"

export function Mark({ size = 32, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="HeyTilly" {...props}>
      <path d={PIGTAILS} fill="currentColor" fillRule="nonzero" />
    </svg>
  )
}

// Wordmark set in the display face. Inline text so it inherits the loaded webfont and currentColor.
export function Wordmark({ height = 24 }: { height?: number }) {
  const size = Math.round(height * 1.52)
  return (
    <span
      aria-label="HeyTilly"
      role="img"
      style={{ fontFamily: "var(--display)", fontWeight: 600, fontSize: size, lineHeight: 1, letterSpacing: "-0.035em", color: "currentColor", whiteSpace: "nowrap", display: "inline-block" }}
    >
      HeyTilly
    </span>
  )
}
