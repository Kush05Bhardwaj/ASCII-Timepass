"use client"

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect

export interface FloatingBoxMeta {
    label: string
    value: string
}

export interface FloatingBoxItem {
    id: string
    title: string
    tag: string
    /** live preview rendered inside the box (the actual ASCII component) */
    preview?: React.ReactNode
    /** optional A24-style metadata rows (e.g. technique, fps, file) */
    meta?: FloatingBoxMeta[]
    /** optional editorial quote shown in the detail panel */
    quote?: string
    /** optional rating / edition label shown in the detail panel */
    rating?: string
}

interface FloatingBoxesProps {
    items: FloatingBoxItem[]
    /** pixels per second the strip drifts along the diagonal */
    speed?: number
    className?: string
    /** called with the item id when a box is clicked / activated with the keyboard */
    onSelect?: (id: string) => void
    /** surface theme: dark (default) or light grainy paper variant */
    variant?: "dark" | "light"
    /** show an A24-style detail panel tied to the centred card */
    showDetailPanel?: boolean
}

// Base sizes for a ~1100px+ wide stage. On narrower stages everything is scaled by `unit`.
const BOX_W = 310
const BOX_H = 410
const GAP = 285 // distance between box centres — smaller than BOX_W so cards overlap slightly
const SLOPE = 0.3 // diagonal descent (y per x)
const MIN_UNIT = 0.58 // smallest scale (phones)
const UNIT_BREAKPOINT = 1100 // stage width at which cards reach full size


// Gradient palette per box (dark theme + gold accent, matches the site)
const PALETTES = [
    ["#2a1d0b", "#7a4a1c", "#ffd382"],
    ["#0d1a2e", "#1f3b66", "#8fb8ff"],
    ["#1c0f0f", "#6b2323", "#ff9a7a"],
    ["#0f1f17", "#2c5a3f", "#9fe3b4"],
]

export default function FloatingBoxes({
    items,
    speed = 38,
    className = "",
    onSelect,
    variant = "dark",
    showDetailPanel = false,
}: FloatingBoxesProps) {
    const onSelectRef = useRef(onSelect)
    onSelectRef.current = onSelect
    const didDragRef = useRef(false)
    const stageRef = useRef<HTMLDivElement>(null)
    const boxRefs = useRef<(HTMLDivElement | null)[]>([])

    // How many boxes are needed so the strip covers the whole stage width.
    // Always a multiple of items.length so every experiment appears equally often.
    const [count, setCount] = useState(items.length)
    // responsive scale factor: 1 on desktop, down to MIN_UNIT on phones
    const [unit, setUnit] = useState(1)
    const [ready, setReady] = useState(false)
    const [centeredId, setCenteredId] = useState<string>(items[0]?.id ?? "")
    const centeredIdRef = useRef<string>(items[0]?.id ?? "")
    // which boxes are on screen (off-screen ones don't mount their live preview)
    const liveRef = useRef<boolean[]>([])
    const [, forceRender] = useState(0)

    useIsomorphicLayoutEffect(() => {
        const stage = stageRef.current
        if (!stage) return
        const measure = () => {
            const w = stage.clientWidth
            const u = Math.max(MIN_UNIT, Math.min(1, w / UNIT_BREAKPOINT))
            setUnit((c) => (c === u ? c : u))
            const need = Math.ceil((w + BOX_W * u * 2) / (GAP * u))
            const next = Math.max(
                items.length,
                Math.ceil(need / items.length) * items.length
            )
            setCount((c) => (c === next ? c : next))
        }
        measure()
        setReady(true)
        const ro = new ResizeObserver(measure)
        ro.observe(stage)
        return () => ro.disconnect()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items.length])

    const boxes = useMemo(() => {
        const out: (FloatingBoxItem & { key: string; n: number })[] = []
        for (let i = 0; i < count; i++) {
            const base = items[i % items.length]
            out.push({ ...base, key: `${base.id}-${i}`, n: i })
        }
        return out
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [count, items.length])

    useEffect(() => {
        const stage = stageRef.current
        if (!stage) return

        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches

        const u = unit
        const bw = BOX_W * u
        const bh = BOX_H * u
        const gap = GAP * u
        const total = boxes.length * gap
        const wrap = (v: number) => ((v % total) + total) % total

        let raf = 0
        let last = performance.now()
        let offset = 0
        let hovering = false
        let dragging = false
        let speedMul = 1
        let userVel = 0 // px/s from drag / wheel, decays back to the auto drift
        let pressed = false
        let startX = 0
        let activePointer = -1
        let lastX = 0
        let lastMoveT = 0
        let dragVel = 0

        const clampVel = (v: number) => Math.max(-3000, Math.min(3000, v))

        // ---- hover (slows auto drift) ----
        const onEnter = () => (hovering = true)
        const onLeave = () => (hovering = false)

        // ---- drag / swipe (mouse, touch, pen) ----
        const DRAG_THRESHOLD = 6 // px — below this it is a click, not a drag

        const onDown = (e: PointerEvent) => {
            pressed = true
            dragging = false
            didDragRef.current = false
            startX = lastX = e.clientX
            activePointer = e.pointerId
            lastMoveT = performance.now()
            dragVel = 0
            userVel = 0
        }
        const onMove = (e: PointerEvent) => {
            if (!pressed) return
            if (!dragging) {
                if (Math.abs(e.clientX - startX) < DRAG_THRESHOLD) return
                // movement is big enough: it's a drag, capture the pointer
                dragging = true
                didDragRef.current = true
                lastX = e.clientX
                stage.setPointerCapture(activePointer)
                stage.style.cursor = "grabbing"
                return
            }
            const now = performance.now()
            const dx = e.clientX - lastX
            const dtMs = Math.max(1, now - lastMoveT)
            offset = wrap(offset + dx)
            dragVel = dragVel * 0.6 + ((dx / dtMs) * 1000) * 0.4
            lastX = e.clientX
            lastMoveT = now
        }
        const onUp = (e: PointerEvent) => {
            if (!pressed) return
            pressed = false
            if (dragging) {
                dragging = false
                userVel = clampVel(dragVel) // fling with inertia
                stage.style.cursor = "grab"
                if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId)
            }
        }

        // ---- wheel / trackpad ----
        const onWheel = (e: WheelEvent) => {
            const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY)
            if (horizontal) {
                // horizontal swipe belongs to the boxes (also stops browser back-swipe)
                e.preventDefault()
                offset = wrap(offset - e.deltaX)
                userVel = clampVel(userVel - e.deltaX * 6)
            } else {
                // vertical scroll still scrolls the page, but nudges the boxes too
                userVel = clampVel(userVel - e.deltaY * 3)
            }
        }

        stage.addEventListener("mouseenter", onEnter)
        stage.addEventListener("mouseleave", onLeave)
        stage.addEventListener("pointerdown", onDown)
        stage.addEventListener("pointermove", onMove)
        stage.addEventListener("pointerup", onUp)
        stage.addEventListener("pointercancel", onUp)
        stage.addEventListener("wheel", onWheel, { passive: false })

        const frame = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            const t = now / 1000

            // auto drift slows on hover, pauses while dragging
            const target = dragging ? 0 : hovering ? 0.35 : 1
            speedMul += (target - speedMul) * Math.min(1, dt * 4)

            // user inertia fades out smoothly
            if (!dragging) userVel *= Math.exp(-dt * 2.8)
            if (Math.abs(userVel) < 0.5) userVel = 0

            if (!reduceMotion && !dragging) {
                offset = wrap(offset + (speed * speedMul + userVel) * dt)
            } else if (reduceMotion && !dragging) {
                offset = wrap(offset + userVel * dt) // user can still scroll manually
            }

            const w = stage.clientWidth
            const h = stage.clientHeight
            const cx = w / 2
            const cy = h / 2

            // Track only the closest-to-centre visible box per item id so duplicate
            // copies on wide screens never mount multiple heavy WebGL/canvas previews.
            const bestById = new Map<string, { idx: number; dist: number }>()
            let closestId = centeredIdRef.current
            let closestDist = Infinity
            boxes.forEach((b, i) => {
                const el = boxRefs.current[i]
                if (!el) return

                // Position along the strip, wrapped into [-total/2, total/2)
                let p = (i * gap + offset) % total
                if (p >= total / 2) p -= total

                // Normalised distance from the centre box (-n … +n)
                const n = p / gap
                const abs = Math.abs(n)

                // Floating bob — each box has its own phase
                const bobY = reduceMotion ? 0 : Math.sin(t * 1.1 + i * 1.7) * 14
                const bobR = reduceMotion ? 0 : Math.sin(t * 0.8 + i * 2.3) * 2.5

                const x = cx + p - bw / 2
                const y = cy + p * SLOPE - bh / 2 + bobY * u

                const rotY = -n * 16 // swing as it passes the centre
                const rotX = 10 + Math.sin(t * 0.7 + i) * 3
                const rotZ = -9 + bobR
                const scale = Math.max(0.68, 1.08 - abs * 0.2) // centre card is biggest
                const z = -abs * 160 * u

                el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`
                // fade only near the wrap point so the strip stays dense
                const half = total / 2
                const op = Math.max(0, Math.min(1, 1 - (Math.abs(p) - half * 0.62) / (half * 0.33)))
                el.style.opacity = String(op)
                el.style.pointerEvents = op < 0.3 ? "none" : "auto"
                el.style.zIndex = String(100 - Math.round(abs * 10))
                el.style.setProperty("--glare", String(0.5 + Math.sin(t + i) * 0.5))

                const dist = Math.abs(p)
                if (dist < closestDist) {
                    closestDist = dist
                    closestId = b.id
                }
                if (dist < w / 2 + bw) {
                    const prev = bestById.get(b.id)
                    if (!prev || dist < prev.dist) {
                        bestById.set(b.id, { idx: i, dist })
                    }
                }
            })

            let liveChanged = false
            boxes.forEach((b, i) => {
                const isLive = bestById.get(b.id)?.idx === i
                if (liveRef.current[i] !== isLive) {
                    liveRef.current[i] = isLive
                    liveChanged = true
                }
            })
            if (closestId && closestId !== centeredIdRef.current) {
                centeredIdRef.current = closestId
                setCenteredId(closestId)
            }
            if (liveChanged) forceRender((v) => v + 1)

            raf = requestAnimationFrame(frame)
        }

        raf = requestAnimationFrame(frame)
        return () => {
            cancelAnimationFrame(raf)
            stage.removeEventListener("mouseenter", onEnter)
            stage.removeEventListener("mouseleave", onLeave)
            stage.removeEventListener("pointerdown", onDown)
            stage.removeEventListener("pointermove", onMove)
            stage.removeEventListener("pointerup", onUp)
            stage.removeEventListener("pointercancel", onUp)
            stage.removeEventListener("wheel", onWheel)
        }
    }, [boxes, speed, unit])

    const isLight = variant === "light"
    const centeredItem = items.find((it) => it.id === centeredId) ?? items[0]

    return (
        <div className={`relative w-full ${isLight ? "bg-[#f4f1ea] text-neutral-900" : ""}`}>
            {isLight && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                    }}
                />
            )}
            <div
                ref={stageRef}
                className={`relative w-full h-[72vh] min-h-[480px] sm:h-[86vh] sm:min-h-[620px] max-h-[860px] overflow-hidden select-none transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"} ${className}`}
                style={{
                    perspective: "1400px",
                    perspectiveOrigin: "50% 40%",
                    touchAction: "pan-y", // vertical page scroll still works on touch
                    cursor: "grab",
                }}
                role="group"
                aria-label="ASCII experiments"
            >
                {boxes.map((b, i) => {
                    const [c1, c2, accent] = PALETTES[i % PALETTES.length]
                    return (
                        <div
                            key={b.key}
                            ref={(el) => {
                                boxRefs.current[i] = el
                            }}
                            role="button"
                            tabIndex={0}
                            aria-label={`Open ${b.title}, item ${(b.n % items.length) + 1} of ${items.length}`}
                            data-box-id={b.id}
                            onClick={() => {
                                if (didDragRef.current) return
                                onSelectRef.current?.(b.id)
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault()
                                    onSelectRef.current?.(b.id)
                                } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                                    e.preventDefault()
                                    const step = e.key === "ArrowRight" ? 1 : -1
                                    const nextIdx = (i + step + boxes.length) % boxes.length
                                    boxRefs.current[nextIdx]?.focus()
                                }
                            }}
                            className="group absolute left-0 top-0 cursor-pointer will-change-transform focus:outline-none"
                            style={{
                                width: BOX_W * unit,
                                height: BOX_H * unit,
                                transformStyle: "preserve-3d",
                                backfaceVisibility: "hidden",
                            }}
                        >
                            <div
                                className="relative h-full w-full rounded-md overflow-hidden border"
                                style={{
                                    borderColor: `${accent}55`,
                                    background: `linear-gradient(155deg, ${c2} 0%, ${c1} 70%)`,
                                    boxShadow: isLight
                                        ? `0 24px 48px -18px rgba(20,18,14,0.38), 0 0 0 1px rgba(255,255,255,0.08) inset`
                                        : `0 30px 60px -20px rgba(0,0,0,0.9), 0 0 0 1px rgba(255,255,255,0.04) inset`,
                                }}
                            >
                                {/* live ASCII preview (non-interactive so the card stays clickable) */}
                                {b.preview && liveRef.current[i] !== false && (
                                    <div className="pointer-events-none absolute inset-0">
                                        {b.preview}
                                    </div>
                                )}

                                {/* readability gradient behind the title */}
                                <div
                                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                                    style={{
                                        background: "linear-gradient(to top, rgba(3,3,5,0.92), transparent)",
                                    }}
                                />

                                {/* hover ring */}
                                <div
                                    className="pointer-events-none absolute inset-0 rounded-md opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                                    style={{ boxShadow: `inset 0 0 0 1.5px ${accent}` }}
                                />

                                {/* moving glare */}
                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background:
                                            "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.16) 48%, transparent 66%)",
                                        opacity: "var(--glare, 0.5)",
                                    }}
                                />

                                {/* top meta row */}
                                <div
                                    className="absolute top-3 left-3 right-3 flex items-center justify-between font-mono tracking-[0.18em] uppercase"
                                    style={{ color: accent, fontSize: Math.max(8, 10 * unit) }}
                                >
                                    <span>{String(b.n % items.length + 1).padStart(2, "0")}</span>
                                    <span className="ml-2 min-w-0 truncate whitespace-nowrap">{b.tag}</span>
                                </div>

                                {/* big title */}
                                <div className="absolute bottom-4 left-4 right-4">
                                    <div
                                        className="h-px w-10 mb-3"
                                        style={{ background: accent }}
                                    />
                                    <p
                                        className="font-semibold leading-tight text-white/95"
                                        style={{ fontSize: 24 * unit }}
                                    >
                                        {b.title}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {showDetailPanel && centeredItem && (
                <aside
                    aria-live="polite"
                    className={`relative mx-auto max-w-5xl border-t px-6 py-6 sm:px-8 ${isLight ? "border-neutral-900/15 text-neutral-900" : "border-white/10 text-neutral-100"}`}
                >
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
                        <div className="md:col-span-5">
                            <p className={`font-mono text-[11px] uppercase tracking-[0.2em] ${isLight ? "text-neutral-500" : "text-neutral-400"}`}>
                                {centeredItem.tag}
                            </p>
                            <h3 className="mt-1.5 text-2xl font-semibold tracking-tight">
                                {centeredItem.title}
                            </h3>
                            {centeredItem.rating && (
                                <p className={`mt-2 inline-block rounded border px-2 py-0.5 font-mono text-[11px] uppercase tracking-widest ${isLight ? "border-neutral-900/20 text-neutral-700" : "border-white/15 text-neutral-300"}`}>
                                    {centeredItem.rating}
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-4">
                            {centeredItem.meta && centeredItem.meta.length > 0 && (
                                <dl className={`divide-y text-xs ${isLight ? "divide-neutral-900/10" : "divide-white/10"}`}>
                                    {centeredItem.meta.map((row) => (
                                        <div key={row.label} className="flex justify-between gap-4 py-1.5">
                                            <dt className={`font-mono uppercase tracking-wider ${isLight ? "text-neutral-500" : "text-neutral-400"}`}>
                                                {row.label}
                                            </dt>
                                            <dd className="font-mono text-right">{row.value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            )}
                        </div>

                        <div className="md:col-span-3 flex flex-col justify-between gap-3">
                            {centeredItem.quote && (
                                <blockquote className={`text-sm italic leading-relaxed ${isLight ? "text-neutral-700" : "text-neutral-300"}`}>
                                    &ldquo;{centeredItem.quote}&rdquo;
                                </blockquote>
                            )}
                            {onSelect && (
                                <button
                                    type="button"
                                    onClick={() => onSelectRef.current?.(centeredItem.id)}
                                    className={`self-start rounded border px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${isLight ? "border-neutral-900/25 hover:bg-neutral-900 hover:text-white" : "border-white/20 hover:bg-white hover:text-black"}`}
                                >
                                    Inspect work
                                </button>
                            )}
                        </div>
                    </div>
                </aside>
            )}
        </div>
    )
}