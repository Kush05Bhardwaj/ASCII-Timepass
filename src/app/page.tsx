"use client"

import React, { useState } from "react"
import { ArrowUpRight, Code2, Sparkles, X } from "lucide-react"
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

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#030305] text-neutral-100 px-4 py-12 sm:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-10 border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-[0.18em] text-[#ffd382] uppercase mb-2 flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5" /> ASCII-Timepass
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              ASCII Art Collection
            </h1>
            <p className="mt-2 text-sm text-neutral-400">
              Click any experiment below to open its interactive ASCII canvas in a dedicated card.
            </p>
          </div>
          <span className="font-mono text-xs text-neutral-500">
            {ASCII_COLLECTION.length} COMPONENTS IN REPO
          </span>
        </header>

        {/* ChromaGrid gallery */}
        <section className="mb-10">
          <ChromaGrid
            items={TILES}
            onSelect={(item) =>
              setSelected(ASCII_COLLECTION.find((i) => i.id === item.id) ?? null)
            }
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
        </section>

        {/* List of ASCII Components */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ASCII_COLLECTION.map((item, idx) => (
            <button
              key={item.id}
              onClick={() => setSelected(item)}
              className="group text-left rounded-xl border border-white/10 bg-[#08090d] p-5 transition-all duration-200 hover:border-[#ffd382]/50 hover:bg-[#0c0d14] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd382]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] tracking-[0.14em] text-[#ffd382]">
                  {String(idx + 1).padStart(2, "0")} · {item.tag}
                </span>
                <ArrowUpRight className="h-4 w-4 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ffd382]" />
              </div>

              <h2 className="mt-2.5 text-lg font-semibold text-white group-hover:text-[#ffd382] transition-colors">
                {item.title}
              </h2>

              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-neutral-400">
                {item.description}
              </p>

              <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-1.5 font-mono text-[11px] text-neutral-500">
                <Code2 className="h-3.5 w-3.5 text-[#ffd382]/70" />
                <span className="truncate">{item.file}</span>
              </div>
            </button>
          ))}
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