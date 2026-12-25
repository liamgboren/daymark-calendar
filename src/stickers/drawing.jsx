import React from 'react'

// All artwork uses a transparent 100 × 100 square, including the canvas preview.
export const ink = '#563835',
  cream = '#fff4dc',
  pink = '#ff969d',
  gold = '#ffc746',
  red = '#f56554',
  green = '#66ba79',
  blue = '#92d5f6',
  mint = '#94dfc0'

export function mirror(child) {
  return (
    <>
      {child}
      <g transform="translate(100 0) scale(-1 1)">{child}</g>
    </>
  )
}
export function radial(count, y, child) {
  return Array.from({ length: count }, (_, i) => (
    <g key={i} transform={`rotate(${(360 * i) / count} 50 ${y})`}>
      {child}
    </g>
  ))
}
export function face(y, width = 1, mood = 'smile') {
  return (
    <g transform={`translate(50 ${y}) scale(${width}) translate(-50 0)`}>
      {mirror(
        <>
          <ellipse cx="30" cy="6" rx="6" ry="3.6" fill="#ff868b" stroke="none" opacity=".88" />
          {mood === 'sleep' ? (
            <path d="M32 -1q4 6 8 0" />
          ) : mood === 'happy' ? (
            <path d="M32 1q4 -7 8 0" />
          ) : (
            <ellipse cx="36" cy="0" rx="2.9" ry="4" fill={ink} stroke="none" />
          )}
        </>,
      )}
      {mood === 'cat' ? (
        <path d="M43 5q3 6 7 0q4 6 7 0M48 3h4l-2 2Z" fill={ink} />
      ) : mood === 'oh' ? (
        <circle cx="50" cy="6" r="2.8" fill={ink} />
      ) : (
        <path d="M45 4q5 7 10 0" />
      )}
    </g>
  )
}
export function sparkle(x, y, s = 1, fill = gold) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={fill}
      strokeWidth={3.3 / Math.max(1, s)}
      d="M0 -12Q1 -2 10 0Q1 2 0 12Q-2 2 -10 0Q-2 -2 0 -12Z"
    />
  )
}

export function StickerArt({ art, width = '100%', height = '100%' }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 100 100"
      fill="none"
      stroke={ink}
      strokeWidth="3.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {art}
    </svg>
  )
}
