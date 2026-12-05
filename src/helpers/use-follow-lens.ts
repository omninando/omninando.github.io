import { useCallback, useEffect, useRef, useState } from 'react'

const CARD = 76
const OFFSET_X = 28
const HALF = CARD / 2
const STIFFNESS = 220
const DAMPING = 22
const MASS = 1
const MAX_TILT = 9

type Point = { x: number; y: number }

function clampPoint(clientX: number, clientY: number): Point {
  return {
    x: Math.min(clientX + OFFSET_X, window.innerWidth - CARD - 12),
    y: Math.max(8, clientY - HALF),
  }
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Cursor-follow lens like ashkashyap.me project previews:
 * fixed card at pointer + 28px / vertically centered, springy with slight tilt.
 */
export function useFollowLens(active: boolean) {
  const target = useRef<Point>({ x: 0, y: 0 })
  const pos = useRef({ x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0 })
  const jumping = useRef(true)
  const [style, setStyle] = useState({
    x: 0,
    y: 0,
    rotate: 0,
    ready: false,
  })

  const moveTo = useCallback((clientX: number, clientY: number, jump = false) => {
    const next = clampPoint(clientX, clientY)
    target.current = next
    if (jump || prefersReducedMotion()) {
      jumping.current = true
      pos.current = { x: next.x, y: next.y, vx: 0, vy: 0, rot: 0, vrot: 0 }
      setStyle({ x: next.x, y: next.y, rotate: 0, ready: true })
    }
  }, [])

  useEffect(() => {
    if (!active) {
      jumping.current = true
      setStyle((s) => ({ ...s, ready: false, rotate: 0 }))
      return
    }

    if (prefersReducedMotion()) return

    let frame = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      const p = pos.current
      const t = target.current

      if (jumping.current) {
        jumping.current = false
        p.x = t.x
        p.y = t.y
        p.vx = 0
        p.vy = 0
        p.rot = 0
        p.vrot = 0
      } else {
        const ax = (STIFFNESS * (t.x - p.x) - DAMPING * p.vx) / MASS
        const ay = (STIFFNESS * (t.y - p.y) - DAMPING * p.vy) / MASS
        p.vx += ax * dt
        p.vy += ay * dt
        p.x += p.vx * dt
        p.y += p.vy * dt

        const tiltTarget = Math.max(
          -MAX_TILT,
          Math.min(MAX_TILT, (p.vx / 1400) * MAX_TILT)
        )
        const arot = (STIFFNESS * (tiltTarget - p.rot) - DAMPING * p.vrot) / MASS
        p.vrot += arot * dt
        p.rot += p.vrot * dt
      }

      setStyle({ x: p.x, y: p.y, rotate: p.rot, ready: true })
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active])

  return { style, moveTo, cardSize: CARD }
}
