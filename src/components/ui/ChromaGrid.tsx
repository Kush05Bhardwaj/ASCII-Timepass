'use client'

import {
    useEffect,
    useLayoutEffect,
    useRef,
    type CSSProperties,
    type KeyboardEvent,
    type ReactNode,
} from 'react'
import './ChromaGrid.css'

const THEMES: Record<'dark' | 'light', Record<string, string>> = {
    dark: {
        '--chroma-frame': 'rgba(38, 35, 46, 0.66)',
        '--chroma-frame-edge': 'rgba(255, 255, 255, 0.08)',
        '--chroma-frame-highlight': 'rgba(255, 255, 255, 0.07)',
        '--chroma-frame-shadow': '0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)',
        '--chroma-tile': 'linear-gradient(180deg, #3a3644 0%, #27242f 100%)',
        '--chroma-tile-edge': 'rgba(255, 255, 255, 0.07)',
        '--chroma-tile-highlight': 'rgba(255, 255, 255, 0.12)',
        '--chroma-tile-shadow': '0 4px 10px -4px rgba(0, 0, 0, 0.7)',
        '--chroma-media-edge': 'rgba(255, 255, 255, 0.06)',
        '--chroma-well': 'rgba(255, 255, 255, 0.08)',
        '--chroma-stage': '#0a0806',
        '--chroma-ink': '#f4f4f5',
        '--chroma-muted': 'rgba(244, 244, 245, 0.55)',
        '--chroma-hover': 'brightness(1.12)',
        '--chroma-press': 'brightness(0.85)',
    },
    light: {
        '--chroma-frame': 'rgba(240, 240, 243, 0.8)',
        '--chroma-frame-edge': 'rgba(24, 24, 27, 0.07)',
        '--chroma-frame-highlight': 'rgba(255, 255, 255, 0.95)',
        '--chroma-frame-shadow': '0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)',
        '--chroma-tile': 'linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)',
        '--chroma-tile-edge': 'rgba(24, 24, 27, 0.08)',
        '--chroma-tile-highlight': 'rgba(255, 255, 255, 1)',
        '--chroma-tile-shadow': '0 4px 10px -5px rgba(24, 24, 27, 0.25)',
        '--chroma-media-edge': 'rgba(24, 24, 27, 0.06)',
        '--chroma-well': 'rgba(24, 24, 27, 0.05)',
        '--chroma-stage': '#0a0806',
        '--chroma-ink': '#27272a',
        '--chroma-muted': 'rgba(39, 39, 42, 0.55)',
        '--chroma-hover': 'brightness(0.97)',
        '--chroma-press': 'brightness(0.92)',
    },
}

export interface ChromaItem {
    id: string
    title: string
    subtitle?: string
    /** colour of the glow that follows the spotlight */
    accent?: string
    /** whatever lives inside the tile: here, a live ASCII component */
    content: ReactNode
}

export interface ChromaGridProps {
    items: ChromaItem[]
    onSelect?: (item: ChromaItem, index: number) => void
    /** id of the item to mark as selected */
    activeId?: string
    columns?: number
    minCardWidth?: number
    gap?: number
    radius?: number
    softness?: number
    damping?: number
    fadeOut?: number
    grayscale?: number
    dim?: number
    glow?: number
    borderGlow?: number
    reveal?: 'spotlight' | 'card'
    aspectRatio?: string
    cardRadius?: number
    showInfo?: boolean
    frame?: boolean
    theme?: 'dark' | 'light'
    className?: string
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Smooth radial falloff. `inverse` flips it (1 - alpha * power) so a second layer can cover
 * everything *except* the spotlight, which is how the live content stays grey outside it.
 */
const falloffStops = (softness: number, inverse = false) => {
    const core = clamp(1 - softness, 0, 0.95)
    const stops: string[] = []
    for (let i = 0; i <= 12; i++) {
        const t = i / 12
        const u = clamp((t - core) / Math.max(0.0001, 1 - core), 0, 1)
        const alpha = 1 - u * u * u * (u * (u * 6 - 15) + 10)
        const color = inverse
            ? `rgb(0 0 0 / calc(1 - var(--chroma-power) * ${alpha.toFixed(3)}))`
            : `rgb(0 0 0 / ${alpha.toFixed(3)})`
        stops.push(`${color} ${(t * 100).toFixed(1)}%`)
    }
    return stops.join(', ')
}

export const ChromaGrid = ({
    items,
    onSelect,
    activeId,
    columns = 2,
    minCardWidth = 260,
    gap = 12,
    radius = 260,
    softness = 0.6,
    damping = 0.45,
    fadeOut = 0.6,
    grayscale = 1,
    dim = 0.12,
    glow = 0.5,
    borderGlow = 1,
    reveal = 'spotlight',
    aspectRatio = '4 / 3',
    cardRadius = 22,
    showInfo = true,
    frame = false,
    theme = 'dark',
    className = '',
}: ChromaGridProps) => {
    const rootRef = useRef<HTMLDivElement>(null)
    const settingsRef = useRef({ damping, fadeOut, spotlight: reveal !== 'card' })
    const placeRef = useRef<(() => void) | null>(null)
    settingsRef.current = { damping, fadeOut, spotlight: reveal !== 'card' }

    useEffect(() => {
        const root = rootRef.current
        if (!root) return undefined
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
        const state = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0, primed: false }
        let raf = 0
        let last = 0

        // Each masked layer needs the spotlight position in its own coordinate space.
        const place = () => {
            const box = root.getBoundingClientRect()
            root.querySelectorAll<HTMLElement>('[data-chroma-area]').forEach(node => {
                const rect = node.getBoundingClientRect()
                node.style.setProperty('--chroma-ox', `${rect.left - box.left}px`)
                node.style.setProperty('--chroma-oy', `${rect.top - box.top}px`)
            })
        }
        placeRef.current = place

        const tick = (now: number) => {
            raf = 0
            const s = settingsRef.current
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
            last = now
            const follow = reduce ? 1 : 1 - Math.exp(-dt / Math.max(0.01, s.damping * 0.32))
            state.x += (state.tx - state.x) * follow
            state.y += (state.ty - state.y) * follow
            const span = state.target > state.power ? 0.1 : Math.max(0.02, s.fadeOut * 0.35)
            state.power += (state.target - state.power) * (reduce ? 1 : 1 - Math.exp(-dt / span))
            root.style.setProperty('--chroma-x', `${state.x.toFixed(2)}px`)
            root.style.setProperty('--chroma-y', `${state.y.toFixed(2)}px`)
            root.style.setProperty('--chroma-power', state.power.toFixed(4))
            const settled =
                Math.abs(state.tx - state.x) < 0.1 &&
                Math.abs(state.ty - state.y) < 0.1 &&
                Math.abs(state.target - state.power) < 0.002
            if (settled) {
                state.power = state.target
                root.style.setProperty('--chroma-power', state.power.toFixed(4))
                last = 0
            } else {
                raf = requestAnimationFrame(tick)
            }
        }

        const wake = () => {
            if (!raf) raf = requestAnimationFrame(tick)
        }

        const onMove = (event: PointerEvent) => {
            if (!settingsRef.current.spotlight) return
            const box = root.getBoundingClientRect()
            state.tx = event.clientX - box.left
            state.ty = event.clientY - box.top
            if (!state.primed || state.power < 0.02) {
                state.x = state.tx
                state.y = state.ty
                state.primed = true
            }
            state.target = 1
            wake()
        }

        const onLeave = () => {
            state.target = 0
            wake()
        }

        const resizeObserver = new ResizeObserver(place)
        resizeObserver.observe(root)
        root.addEventListener('pointermove', onMove)
        root.addEventListener('pointerdown', onMove)
        root.addEventListener('pointerleave', onLeave)
        root.addEventListener('pointercancel', onLeave)
        place()

        return () => {
            cancelAnimationFrame(raf)
            resizeObserver.disconnect()
            root.removeEventListener('pointermove', onMove)
            root.removeEventListener('pointerdown', onMove)
            root.removeEventListener('pointerleave', onLeave)
            root.removeEventListener('pointercancel', onLeave)
            placeRef.current = null
        }
    }, [])

    useLayoutEffect(() => {
        placeRef.current?.()
    })

    const soft = clamp(softness, 0, 1)
    const rootStyle = {
        ...(THEMES[theme] ?? THEMES.dark),
        '--chroma-cols': Math.max(1, Math.round(columns)),
        '--chroma-min': `${Math.max(80, minCardWidth)}px`,
        '--chroma-gap': `${Math.max(0, gap)}px`,
        '--chroma-r': `${Math.max(20, radius)}px`,
        '--chroma-stops': falloffStops(soft),
        '--chroma-stops-inv': falloffStops(soft, true),
        '--chroma-gray': clamp(grayscale, 0, 1),
        '--chroma-dim': clamp(dim, 0, 0.9),
        '--chroma-glow': clamp(glow, 0, 1),
        '--chroma-border': clamp(borderGlow, 0, 1),
        '--chroma-fade': `${Math.max(0, fadeOut)}s`,
        '--chroma-ratio': aspectRatio,
        '--chroma-radius': `${Math.max(0, cardRadius)}px`,
    } as CSSProperties

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>, item: ChromaItem, index: number) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect?.(item, index)
        }
    }

    return (
        <div
            ref={rootRef}
            className={`chroma-grid${frame ? ' has-frame' : ''}${className ? ` ${className}` : ''}`}
            data-reveal={reveal === 'card' ? 'card' : 'spotlight'}
            style={rootStyle}
        >
            <div className="chroma-grid-inner">
                {items.map((item, index) => (
                    <div
                        key={item.id}
                        className={`chroma-card${item.id === activeId ? ' is-active' : ''}`}
                        data-chroma-area=""
                        style={{ '--chroma-accent': item.accent ?? '#ffffff' } as CSSProperties}
                        role="button"
                        tabIndex={0}
                        aria-label={`Select ${item.title}`}
                        aria-pressed={item.id === activeId}
                        onClick={() => onSelect?.(item, index)}
                        onKeyDown={event => onKeyDown(event, item, index)}
                    >
                        <span className="chroma-wash" aria-hidden="true" />
                        <div className="chroma-media" data-chroma-area="">
                            <div className="chroma-live">{item.content}</div>
                            <span className="chroma-mono" aria-hidden="true" />
                            <span className="chroma-dimmer" aria-hidden="true" />
                            <span className="chroma-media-rim" aria-hidden="true" />
                        </div>
                        {showInfo && (
                            <div className="chroma-info">
                                <span className="chroma-title">{item.title}</span>
                                {item.subtitle && <span className="chroma-subtitle">{item.subtitle}</span>}
                            </div>
                        )}
                        <span className="chroma-card-rim" aria-hidden="true" />
                        <span className="chroma-card-glow" aria-hidden="true" />
                    </div>
                ))}
            </div>
            {frame && <span className="chroma-frame-rim" aria-hidden="true" />}
        </div>
    )
}

export default ChromaGrid