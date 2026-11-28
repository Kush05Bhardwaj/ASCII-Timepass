"use client"

import React, { useEffect, useRef, useState } from "react"

interface AsciiPortraitProps {
  src?: string
  className?: string
}

const RAMP = " .,:;-=+*#%@"
const PALETTE = ["#592619", "#9e4b33", "#de885e", "#ffd382", "#fff4ea"]
const FLOAT_CHARS = [".", ":", "+", "*", "~", ";", "0", "1", "-", "'"]

interface FloatingGlyph {
  x: number
  y: number
  vx: number
  vy: number
  ch: string
  alpha: number
  phase: number
  speed: number
  color: string
}

export default function AsciiPortrait({
  src = "/KB.jpg",
  className = "",
}: AsciiPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Offscreen cache for the static/hovered portrait so floating glyphs cost ~0.1ms/frame
    const portraitCache = document.createElement("canvas")
    const pCtx = portraitCache.getContext("2d")

    const img = new Image()
    img.crossOrigin = "anonymous"
    img.src = src

    let animId = 0
    let isInView = false
    let mouseX = -1
    let mouseY = -1
    let isHovered = false
    let cacheDirty = true

    let gridCols = 0
    let gridRows = 0
    let charData: Array<{ ch: string; val: number }> = []
    let floaters: FloatingGlyph[] = []
    let fontSize = 4.2
    let floatFontSize = 9
    let charW = 2.6
    let charH = 4.6
    let dpr = 1
    let offsetX = 0
    let offsetY = 0

    const initFloaters = (w: number, h: number) => {
      floaters = []
      const count = 42
      for (let i = 0; i < count; i++) {
        const rx = Math.random() * w
        const ry = Math.random() * h
        floaters.push({
          x: rx,
          y: ry,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.15 - Math.random() * 0.3,
          ch: FLOAT_CHARS[Math.floor(Math.random() * FLOAT_CHARS.length)],
          alpha: 0.16 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 1.6,
          color: Math.random() > 0.65 ? "#ffd382" : "#de885e",
        })
      }
    }

    const redrawPortraitCache = () => {
      cacheDirty = false
      if (!pCtx || charData.length === 0) return

      pCtx.clearRect(0, 0, portraitCache.width, portraitCache.height)
      pCtx.font = `${fontSize * dpr}px "JetBrains Mono", "Courier New", monospace`
      pCtx.textBaseline = "top"

      const buckets: Array<Array<{ ch: string; px: number; py: number }>> = [[], [], [], [], []]

      for (let r = 0; r < gridRows; r++) {
        const py = offsetY + r * charH
        for (let c = 0; c < gridCols; c++) {
          const cell = charData[r * gridCols + c]
          if (cell.ch === " ") continue

          const px = offsetX + c * charW
          let v = cell.val

          if (isHovered) {
            const dist = Math.hypot(px - mouseX * dpr, py - mouseY * dpr)
            if (dist < 42 * dpr) {
              v = Math.min(1, v + (1 - dist / (42 * dpr)) * 0.25)
            }
          }

          const tier = v > 0.78 ? 4 : v > 0.56 ? 3 : v > 0.34 ? 2 : v > 0.16 ? 1 : 0
          buckets[tier].push({ ch: cell.ch, px, py })
        }
      }

      for (let t = 0; t < PALETTE.length; t++) {
        const bucket = buckets[t]
        if (bucket.length === 0) continue
        pCtx.fillStyle = PALETTE[t]
        for (let i = 0; i < bucket.length; i++) {
          pCtx.fillText(bucket[i].ch, bucket[i].px, bucket[i].py)
        }
      }
    }

    const buildAsciiGrid = () => {
      if (!img.complete || img.naturalWidth === 0) return

      const rect = container.getBoundingClientRect()
      const w = Math.max(200, Math.floor(rect.width))
      const h = Math.max(200, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)

      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`

      portraitCache.width = canvas.width
      portraitCache.height = canvas.height

      fontSize = w < 360 ? 3.3 : 3.8
      floatFontSize = w < 360 ? 8 : 9.5
      ctx.font = `${fontSize * dpr}px "JetBrains Mono", "Courier New", monospace`
      const measured = ctx.measureText("M").width
      charW = measured > 0 ? measured : fontSize * 0.6 * dpr
      charH = fontSize * 1.12 * dpr

      const imgAspect = img.naturalWidth / img.naturalHeight
      const targetH = canvas.height * 0.98
      const targetW = targetH * imgAspect
      const finalW = Math.min(canvas.width * 0.96, targetW)
      const finalH = finalW / imgAspect

      gridCols = Math.max(40, Math.floor(finalW / charW))
      gridRows = Math.max(40, Math.floor(finalH / charH))

      offsetX = Math.max(0, (canvas.width - gridCols * charW) * 0.5)
      offsetY = Math.max(0, (canvas.height - gridRows * charH) * 0.5)

      const off = document.createElement("canvas")
      off.width = gridCols
      off.height = gridRows
      const octx = off.getContext("2d")
      if (!octx) return

      octx.drawImage(img, 0, 0, gridCols, gridRows)
      const { data } = octx.getImageData(0, 0, gridCols, gridRows)

      // Precompute grayscale luminance array so we can strip studio edge-fringe cleanly
      const lums = new Float32Array(gridCols * gridRows)
      for (let i = 0; i < gridCols * gridRows; i++) {
        const idx = i * 4
        lums[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
      }

      charData = new Array(gridCols * gridRows)
      for (let r = 0; r < gridRows; r++) {
        const bottomFade = r > gridRows * 0.92 ? 1 - (r - gridRows * 0.92) / (gridRows * 0.08) : 1

        for (let c = 0; c < gridCols; c++) {
          const i = r * gridCols + c
          const lum = lums[i]

          // Knock out white studio background + soft anti-aliased outer halo
          const nearWhiteBg =
            (c > 0 && lums[i - 1] > 238) ||
            (c < gridCols - 1 && lums[i + 1] > 238) ||
            (r > 0 && lums[i - gridCols] > 238)

          if (lum > 224 || (nearWhiteBg && lum > 115)) {
            charData[i] = { ch: " ", val: 0 }
            continue
          }

          // Balanced gamma curve so skin tones have rich shading instead of blowing out,
          // while keeping dark shirt & both shoulders clearly visible (min floor ~0.15)
          const norm = Math.max(0, Math.min(1, lum / 235))
          const curved = Math.pow(norm, 1.38)
          const finalVal = Math.max(0.15, curved) * Math.max(0, bottomFade)

          if (finalVal < 0.09) {
            charData[i] = { ch: " ", val: 0 }
          } else {
            const rampIdx = Math.min(RAMP.length - 1, Math.max(1, Math.floor(finalVal * RAMP.length)))
            charData[i] = { ch: RAMP[rampIdx], val: finalVal }
          }
        }
      }

      initFloaters(canvas.width, canvas.height)
      cacheDirty = true
      redrawPortraitCache()
      setLoaded(true)
    }

    let lastDraw = 0
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const frameInterval = prefersReducedMotion ? 120 : 33

    const render = (now: number) => {
      if (!isInView) {
        animId = 0
        return
      }
      animId = requestAnimationFrame(render)

      if (now - lastDraw < frameInterval) return
      lastDraw = now

      if (cacheDirty) {
        redrawPortraitCache()
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // 1. Draw subtle floating random ASCII characters around the portrait
      const t = now * 0.001
      ctx.font = `${floatFontSize * dpr}px "JetBrains Mono", "Courier New", monospace`
      ctx.textBaseline = "top"

      for (let i = 0; i < floaters.length; i++) {
        const f = floaters[i]
        if (!prefersReducedMotion) {
          f.x += f.vx * dpr
          f.y += f.vy * dpr
          if (f.y < -12 * dpr) {
            f.y = canvas.height + 8 * dpr
            f.x = Math.random() * canvas.width
          }
          if (f.x < -10 * dpr) f.x = canvas.width + 8 * dpr
          if (f.x > canvas.width + 10 * dpr) f.x = -8 * dpr
        }

        const pulse = 0.65 + 0.35 * Math.sin(f.phase + t * f.speed)
        ctx.fillStyle = f.color
        ctx.globalAlpha = f.alpha * pulse
        ctx.fillText(f.ch, f.x, f.y)
      }
      ctx.globalAlpha = 1.0

      // 2. Blit cached ASCII portrait in a single draw call
      if (portraitCache.width > 0) {
        ctx.drawImage(portraitCache, 0, 0)
      }
    }

    img.onload = () => {
      buildAsciiGrid()
      if (isInView && !animId) {
        animId = requestAnimationFrame(render)
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting
        if (isInView && !animId) {
          animId = requestAnimationFrame(render)
        }
      },
      { threshold: 0.05 }
    )
    observer.observe(container)

    const onResize = () => buildAsciiGrid()
    window.addEventListener("resize", onResize)

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouseX = e.clientX - rect.left
      mouseY = e.clientY - rect.top
      isHovered = true
      cacheDirty = true
    }
    const onLeave = () => {
      isHovered = false
      cacheDirty = true
    }

    container.addEventListener("mousemove", onMove, { passive: true })
    container.addEventListener("mouseleave", onLeave)

    return () => {
      observer.disconnect()
      if (animId) cancelAnimationFrame(animId)
      window.removeEventListener("resize", onResize)
      container.removeEventListener("mousemove", onMove)
      container.removeEventListener("mouseleave", onLeave)
    }
  }, [src])

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-[275px] sm:h-[290px] select-none overflow-hidden ${className}`}
      aria-label="ASCII art portrait of Kushagra Bhardwaj"
    >
      <canvas
        ref={canvasRef}
        className={`block w-full h-full transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  )
}
