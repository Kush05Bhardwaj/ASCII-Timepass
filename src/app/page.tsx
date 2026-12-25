"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { X } from "lucide-react"
import AsciiBlackHole from "@/components/ascii/ascii-black-hole"
import AsciiPortrait from "@/components/ascii/ascii-portrait"
import AsciiNumbers from "@/components/ascii/ascii-numbers"
import AsciiField from "@/components/ascii/ascii-field"
import ChromaGrid from "@/components/ui/ChromaGrid"

interface AsciiItem {
  id: string
  title: string
  tag: string
  file: string
  description: string
  accent: string
  /** full-size version, shown in the full-size view */
  render: () => React.ReactNode
  /** compact live version, shown inside the tile */
  preview: () => React.ReactNode
}

const ASCII_COLLECTION: AsciiItem[] = [
  {
    id: "black-hole",
    title: "3D Schwarzschild Black Hole",
    tag: "Raytraced at 60 fps",
    file: "src/components/ascii/ascii-black-hole.tsx",
    description:
      "Precomputed 3D Schwarzschild null-geodesic raytracer with relativistic Doppler beaming, Keplerian swirl, mouse 3D tilt, and 2-pass GPU bloom.",
    accent: "#ffb066",
    render: () => <AsciiBlackHole />,
    preview: () => <AsciiBlackHole className="!min-h-0" />,
  },
  {
    id: "portrait",
    title: "ASCII Portrait (KB.jpg)",
    tag: "Luminance portrait, follows your cursor",
    file: "src/components/ascii/ascii-portrait.tsx",
    description:
      "Pure-luminance ASCII portrait with studio background knockout, gamma shading, cursor hover highlight, and drifting ambient glyphs.",
    accent: "#7fe0b8",
    render: () => (
      <div className="flex h-full min-h-[380px] w-full items-center justify-center p-4">
        <AsciiPortrait src="/KB.jpg" className="max-w-md !h-[360px]" />
      </div>
    ),
    preview: () => <AsciiPortrait src="/KB.jpg" className="!h-full" />,
  },
  {
    id: "numbers",
    title: "Animated ASCII Numerals",
    tag: "Decode effect with a light wave",
    file: "src/components/ascii/ascii-numbers.tsx",
    description:
      "Multi-line ASCII numerals with matrix scramble-in decode animation, sweeping golden light wave, and interactive digit selector.",
    accent: "#ffd382",
    render: () => <AsciiNumbers initial="01" />,
    preview: () => <AsciiNumbers initial="01" compact />,
  },
  {
    id: "field",
    title: "Floating ASCII Field",
    tag: "Drifting particles on canvas",
    file: "src/components/ascii/ascii-field.tsx",
    description:
      "Lightweight 30 FPS canvas particle field rendering drifting and pulsing ASCII characters across dark space.",
    accent: "#7cc4ff",
    render: () => <AsciiField />,
    preview: () => <AsciiField className="!min-h-0" />,
  },
]

// Built once so the live previews are never remounted by re-renders.
const TILES = ASCII_COLLECTION.map(({ id, title, tag, accent, preview }) => ({
  id,
  title,
  subtitle: tag,
  accent,
  content: preview(),
}))

export default function Home() {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const selected = useMemo(
    () => ASCII_COLLECTION.find((i) => i.id === activeId) ?? null,
    [activeId]
  )

  const handleSelect = useCallback(
    (item: { id: string }) => setActiveId((cur) => (cur === item.id ? null : item.id)),
    []
  )
  const handleOpen = useCallback(() => setOpen(true), [])
  const handleClose = useCallback(() => setOpen(false), [])

  // Full-size view: Esc closes, the page behind stops scrolling, focus returns after.
  useEffect(() => {
    if (!open || !selected) return
    returnFocusRef.current = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
      returnFocusRef.current?.focus?.()
    }
  }, [open, selected])

  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="sr-only">ASCII-Timepass</h1>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 lg:flex-row lg:items-start">
        {/* Sidebar: names + details of the selected work */}
        <aside className="w-full shrink-0 rounded-3xl bg-[#1d1b24] p-5 text-zinc-100 lg:sticky lg:top-8 lg:w-80">
          <nav aria-label="Works">
            <ul className="flex flex-col gap-1">
              {ASCII_COLLECTION.map((item, i) => {
                const active = item.id === activeId
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => setActiveId(item.id)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${active ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                        }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: item.accent, opacity: active ? 1 : 0.45 }}
                      />
                      <span className="font-mono text-[11px] text-zinc-500">{String(i + 1).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          {selected && (
            <>
              <div className="my-5 h-px bg-white/10" />

              <section aria-live="polite">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em]" style={{ color: selected.accent }}>
                  {selected.tag}
                </p>
                <h2 className="mt-2 text-2xl font-light leading-tight tracking-tight">{selected.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{selected.description}</p>
                <p className="mt-4 break-all font-mono text-[12px] text-zinc-500">{selected.file}</p>
                <button
                  onClick={handleOpen}
                  className="mt-5 w-full rounded-xl border border-white/15 px-4 py-2.5 text-sm text-zinc-200 transition-colors hover:border-white/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Open full size
                </button>
              </section>
            </>
          )}
        </aside>

        <div className="min-w-0 flex-1">
          <ChromaGrid
            items={TILES}
            activeId={activeId ?? undefined}
            onSelect={handleSelect}
            reveal="spotlight"
            columns={2}
            minCardWidth={260}
            gap={12}
            radius={260}
            aspectRatio="4 / 3"
            cardRadius={22}
            showInfo
            frame={false}
            softness={0.6}
            damping={0.45}
            fadeOut={0.6}
            grayscale={1}
            dim={0.12}
            glow={0.5}
            borderGlow={1}
          />
        </div>
      </div>

      {/* Full-size view */}
      {open && selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={handleClose}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-[#1d1b24] text-zinc-100"
            style={{ boxShadow: `0 0 0 1px ${selected.accent}55, 0 30px 80px -20px rgba(0,0,0,0.8)` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 sm:px-7">
              <h2 className="text-xl font-light tracking-tight sm:text-2xl">{selected.title}</h2>
              <button
                ref={closeRef}
                onClick={handleClose}
                aria-label="Close"
                className="rounded-full border border-white/15 p-2.5 text-zinc-300 transition-colors hover:border-white/40 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative mx-3 mb-3 h-[420px] overflow-hidden rounded-2xl bg-[#0a0806] sm:mx-4 sm:mb-4 sm:h-[500px]">
              {selected.render()}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}