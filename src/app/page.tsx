"use client"

import React, { useState } from "react"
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
  render: () => React.ReactNode
  /** compact live preview shown inside the tile */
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
  const [selected, setSelected] = useState<AsciiItem | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="sr-only">ASCII-Timepass</h1>

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 lg:flex-row lg:items-start">
        {/* Sidebar: numbered list of works */}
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
        </aside>

        <div className="min-w-0 flex-1">
          <ChromaGrid
            items={TILES}
            activeId={activeId ?? undefined}
            onSelect={(item) => {
              setActiveId(item.id)
              setSelected(ASCII_COLLECTION.find((i) => i.id === item.id) ?? null)
            }}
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

      {/* Separate Showcase Card Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-2xl border border-[#ffd382]/30 bg-[#050609] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Card Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.14em] text-[#ffd382]">
                  {selected.tag}
                </p>
                <h2 className="text-lg sm:text-xl font-semibold text-white mt-0.5">
                  {selected.title}
                </h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                aria-label="Close card"
                className="rounded-lg border border-white/10 bg-white/5 p-2 text-neutral-400 transition-colors hover:border-[#ffd382]/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Interactive ASCII Stage */}
            <div className="relative w-full h-[420px] sm:h-[500px] bg-[#020204]">
              {selected.render()}
            </div>

            {/* Card Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-xs text-neutral-400">
              <span className="font-mono text-[11px] text-neutral-500">{selected.file}</span>
              <span>{selected.description}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}