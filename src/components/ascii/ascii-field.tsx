"use client"

import React, { useEffect, useRef, useState } from "react"

const ASCII_CHARS = ["0", "1", "*", "+", "#", "~", ":", ";", "/", "<", ">", "@"]

interface FloatingChar {
  x: number
  y: number
  vx: number
  vy: number
  ch: string
  alpha: number
  phase: number
  speed: number
  size: number
  color: string
}

export default function AsciiField({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    let animId = 0
    let width = 0
    let height = 0
    let dpr = 1
    let particles: FloatingChar[] = []

    const initParticles = () => {
      const count = width < 500 ? 60 : 110
      particles = []
      for (let i = 0; i < count; i++) {
        const r = Math.random()
        particles.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.00025,
          vy: -0.00022 - Math.random() * 0.00035,
          ch: ASCII_CHARS[Math.floor(Math.random() * ASCII_CHARS.length)],
          alpha: 0.35 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 1.5,
          size: r > 0.65 ? 14 : 11.5,
          color: r > 0.55 ? "#ffd382" : r > 0.25 ? "#de885e" : "#ede7de",
        })
      }
    }

    const resize = () => {
      const rect = container.getBoundingClientRect()
      width = Math.max(240, Math.floor(rect.width))
      height = Math.max(240, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      initParticles()
    }

    resize()
    window.addEventListener("resize", resize)

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let lastDraw = 0
    const frameInterval = prefersReducedMotion ? 120 : 33

    const render = (now: number) => {
      animId = requestAnimationFrame(render)
      if (now - lastDraw < frameInterval) return
      lastDraw = now

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.textBaseline = "top"
      const t = now * 0.001

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        if (!prefersReducedMotion) {
          p.x += p.vx
          p.y += p.vy
          if (p.y < -0.02) {
            p.y = 1.02
            p.x = Math.random()
          }
          if (p.x < -0.02) p.x = 1.02
          if (p.x > 1.02) p.x = -0.02
        }

        const pulse = 0.65 + 0.35 * Math.sin(p.phase + t * p.speed)
        ctx.font = `${p.size * dpr}px "JetBrains Mono", "Courier New", monospace`
        ctx.fillStyle = p.color
        ctx.globalAlpha = p.alpha * pulse
        ctx.fillText(p.ch, p.x * canvas.width, p.y * canvas.height)
      }
      ctx.globalAlpha = 1.0
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener("resize", resize)
    }
  }, [mounted])

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[380px] select-none overflow-hidden ${className}`}
      aria-label="Floating random ASCII character field"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  )
}
