# ASCII-Timepass

An interactive ASCII art gallery built with Next.js 14 (App Router), TypeScript, and Tailwind CSS. Live ASCII experiments render inside a `ChromaGrid` of monochrome tiles that reveal colour under a cursor spotlight, paired with a sidebar for inspecting details and opening each work full size.

## Works

1. **3D Schwarzschild Black Hole** (`src/components/ascii/ascii-black-hole.tsx`) — Precomputed 3D Schwarzschild null-geodesic raytracer with relativistic Doppler beaming, Keplerian swirl, mouse 3D tilt, and 2-pass GPU bloom.
2. **ASCII Portrait (KB.jpg)** (`src/components/ascii/ascii-portrait.tsx`) — Pure-luminance ASCII portrait with studio background knockout, gamma shading, cursor hover highlight, and drifting ambient glyphs.
3. **Animated ASCII Numerals** (`src/components/ascii/ascii-numbers.tsx`) — Multi-line ASCII numerals with matrix scramble-in decode animation, sweeping golden light wave, and interactive digit selector.
4. **Floating ASCII Field** (`src/components/ascii/ascii-field.tsx`) — Lightweight 30 FPS canvas particle field rendering drifting and pulsing ASCII characters across dark space.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

- `src/app/` — Next.js App Router pages, layout, and global styles (`page.tsx`, `layout.tsx`, `globals.css`).
- `src/components/ascii/` — Interactive ASCII art experiments.
- `src/components/ui/` — Shared UI components (`ChromaGrid.tsx`, `ChromaGrid.css`, `floating-boxes.tsx`).
- `public/` — Static assets (including `KB.jpg` for the ASCII portrait).
