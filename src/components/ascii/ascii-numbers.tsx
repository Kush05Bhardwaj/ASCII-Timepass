"use client"

import React, { useEffect, useState } from "react"

const ASCII_DIGITS: Record<string, string[]> = {
  "0": [" .d88b. ", "d8P  Y8b", "88    88", "Y8b  d8P", " 'Y88P' "],
  "1": ["  .d88  ", " d8888  ", "   888  ", "   888  ", " d8888b "],
  "2": [" .d88b. ", "d8P  Y8b", "   .d8P ", " .d8P'  ", "d888888P"],
  "3": [" .d88b. ", "d8P  Y8b", "  .d88b ", "d8P  Y8b", " 'Y88P' "],
  "4": ["   .d88 ", "  d8P88 ", " d8P 88 ", "d888888b", "     88 "],
  "5": ["d888888 ", "88'     ", "Y8888b. ", "     88 ", "Y8888P' "],
  "6": [" .d88b. ", "d8P'    ", "88888b. ", "88   88 ", " 'Y88P' "],
  "7": ["d888888P", "    d8P ", "   d8P  ", "  d8P   ", " d8P    "],
  "8": [" .d88b. ", "Y8b  d8P", " .d88b. ", "d8P  Y8b", " 'Y88P' "],
  "9": [" .d88b. ", "d8P  Y8b", " 'Y8888 ", "    d8P ", " .d88P' "],
}

const SCRAMBLE_CHARS = ["#", "@", "8", "*", "+", "d", "P", "b", "Y"]

function toAsciiRows(num: string): string[] {
  const digits = num.split("").map((ch) => ASCII_DIGITS[ch] ?? ASCII_DIGITS["0"])
  return [0, 1, 2, 3, 4].map((row) => digits.map((d) => d[row]).join("  "))
}

export default function AsciiNumbers({
  initial = "01",
  compact = false,
}: {
  initial?: string
  /** small preview mode for cards: no selector buttons, smaller type */
  compact?: boolean
}) {
  const [value, setValue] = useState(initial)
  const targetArt = toAsciiRows(value).join("\n")
  const [renderedArt, setRenderedArt] = useState(targetArt)

  useEffect(() => {
    let frame = 0
    const chars = targetArt.split("")
    const timer = setInterval(() => {
      frame++
      const progress = frame / 12
      if (progress >= 1) {
        setRenderedArt(targetArt)
        clearInterval(timer)
        return
      }
      const out = chars.map((ch) =>
        ch === " " || ch === "\n"
          ? ch
          : Math.random() < progress
            ? ch
            : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
      )
      setRenderedArt(out.join(""))
    }, 40)

    return () => clearInterval(timer)
  }, [targetArt])

  const rows = renderedArt.split("\n")

  return (
    <div
      className={`flex flex-col items-center justify-center w-full h-full gap-8 ${compact ? "p-2" : "min-h-[380px] p-6"
        }`}
    >
      <pre
        className={`font-mono leading-[1.08] tracking-wider select-none whitespace-pre ${compact ? "text-[13px]" : "text-base sm:text-xl md:text-2xl"
          }`}
      >
        {rows.map((row, rIdx) => (
          <span key={rIdx} className="block">
            {row.split("").map((ch, cIdx) =>
              ch === " " ? (
                " "
              ) : (
                <span
                  key={cIdx}
                  className="ascii-glyph-wave"
                  style={{ animationDelay: `${(cIdx * 55 + rIdx * 35) % 1600}ms` }}
                >
                  {ch}
                </span>
              )
            )}
          </span>
        ))}
      </pre>

      {!compact && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {["01", "02", "03", "04", "05", "42", "99"].map((num) => (
            <button
              key={num}
              onClick={() => setValue(num)}
              className={`px-3 py-1 rounded-md font-mono text-xs border transition-colors ${value === num
                  ? "border-[#ffd382] bg-[#ffd382]/15 text-[#ffd382]"
                  : "border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:border-white/25"
                }`}
            >
              {num}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}