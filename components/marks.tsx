// HeyTilly marks. Black-and-white only: both draw in currentColor so they sit on any surface.
// Mark: an elegant girl's profile — forehead, nose, lips, chin and flowing hair. Symbolic, not literal.
import type { SVGProps } from "react"

const PROFILE = "M46.00 7.00C50.00 6.58 51.50 6.83 54.00 7.50C56.50 8.17 59.08 9.25 61.00 11.00C62.92 12.75 64.67 15.83 65.50 18.00C66.33 20.17 66.62 22.58 66.00 24.00C65.38 25.42 62.13 25.67 61.80 26.50C61.47 27.33 62.80 27.75 64.00 29.00C65.20 30.25 69.25 32.75 69.00 34.00C68.75 35.25 63.17 35.75 62.50 36.50C61.83 37.25 65.12 37.75 65.00 38.50C64.88 39.25 62.22 40.08 61.80 41.00C61.38 41.92 62.13 42.92 62.50 44.00C62.87 45.08 64.75 46.33 64.00 47.50C63.25 48.67 59.50 49.67 58.00 51.00C56.50 52.33 55.17 53.83 55.00 55.50C54.83 57.17 55.67 59.42 57.00 61.00C58.33 62.58 60.17 63.50 63.00 65.00C65.83 66.50 71.17 66.83 74.00 70.00C76.83 73.17 79.00 80.67 80.00 84.00C81.00 87.33 90.00 89.00 80.00 90.00C70.00 91.00 30.33 91.00 20.00 90.00C9.67 89.00 18.83 87.67 18.00 84.00C17.17 80.33 15.92 74.00 15.00 68.00C14.08 62.00 12.67 53.83 12.50 48.00C12.33 42.17 12.75 37.67 14.00 33.00C15.25 28.33 17.33 23.83 20.00 20.00C22.67 16.17 25.67 12.17 30.00 10.00C34.33 7.83 42.00 7.42 46.00 7.00Z"

export function Mark({ size = 32, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="HeyTilly" {...props}>
      <path d={PROFILE} fill="currentColor" />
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
