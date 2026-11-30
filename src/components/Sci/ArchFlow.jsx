import { useEffect, useId, useMemo, useRef, useState } from 'react'
import styles from './ArchFlow.module.css'

// Swimlane workflow diagram + step list.
// The step list is the text equivalent; the SVG highlights the active step.
// Steps become active on click/focus, and (on wide screens) as each step scrolls past the middle of the viewport.

const W_DEFAULT = 440
const PAD_X = 4
const TOP = 46
const NODE_H = 60
const ROW_H = 100
const GAP = ROW_H - NODE_H

function layout(lanes, nodes, W) {
    const laneW = (W - PAD_X * 2) / lanes.length
    const nodeW = laneW - 18
    const laneIndex = Object.fromEntries(lanes.map((l, i) => [l.id, i]))
    const boxes = {}
    let rows = 0
    for (const n of nodes) {
        const li = laneIndex[n.lane]
        const x = PAD_X + li * laneW + (laneW - nodeW) / 2
        const y = TOP + n.row * ROW_H
        boxes[n.id] = { ...n, x, y, w: nodeW, h: NODE_H, cx: x + nodeW / 2, cy: y + NODE_H / 2 }
        rows = Math.max(rows, n.row + 1)
    }
    const H = TOP + (rows - 1) * ROW_H + NODE_H + 30
    return { laneW, boxes, H }
}

function route(e, boxes) {
    const a = boxes[e.from]
    const b = boxes[e.to]
    const dx = e.dx || 0
    if (a.row === b.row) {
        const right = b.cx > a.cx
        const x1 = right ? a.x + a.w : a.x
        const x2 = right ? b.x : b.x + b.w
        const y = a.cy + 6
        // Adjacent lanes leave a short arrow, so the label sits in the gap just below the row.
        const fits = Math.abs(x2 - x1) > labelWidth(e.label || '') + 8
        const ly = fits ? y - 7 : a.y + a.h + 14
        // Two-way traffic: two parallel arrows, one each way.
        if (e.both) return { d: `M${x1} ${y - 5} H${x2}`, d2: `M${x2} ${y + 5} H${x1}`, lx: (x1 + x2) / 2, ly, anchor: 'middle' }
        return { d: `M${x1} ${y} H${x2}`, lx: (x1 + x2) / 2, ly, anchor: 'middle' }
    }
    const down = b.row > a.row
    const y1 = down ? a.y + a.h : a.y
    const y2 = down ? b.y : b.y + b.h
    const x1 = a.cx + dx
    const x2 = b.cx + dx
    if (Math.abs(x1 - x2) < 1) {
        const left = dx < 0 || e.side === 'left'
        const span = Math.abs(y2 - y1)
        const ly = Math.min(y1, y2) + (span <= GAP + 1 ? (left ? GAP * 0.55 : GAP * 0.75) : span / 2 + 4)
        return { d: `M${x1} ${y1} V${y2}`, lx: x1 + (left ? -7 : 7), ly, anchor: left ? 'end' : 'start' }
    }
    const nearSource = e.turn === 'source'
    const my = nearSource ? (down ? y1 + GAP / 2 : y1 - GAP / 2) : (down ? y2 - GAP / 2 : y2 + GAP / 2)
    return { d: `M${x1} ${y1} V${my} H${x2} V${y2}`, lx: (x1 + x2) / 2, ly: my - 6, anchor: 'middle' }
}

function labelWidth(text) {
    return text.length * 5.9 + 10
}

export default function ArchFlow({ diagram, sectionId }) {
    const { title, summary, lanes, nodes, edges, steps } = diagram
    const W = diagram.width || W_DEFAULT
    const [active, setActive] = useState(steps[0].n)
    const uid = useId().replace(/:/g, '')
    const listRef = useRef(null)
    // A click or keyboard focus wins over the scroll-linked highlight for a moment: focusing a step scrolls it,
    // and that scroll must not move the highlight to whichever step happens to sit mid-screen.
    const pickedAt = useRef(0)
    const pick = (n) => { pickedAt.current = performance.now(); setActive(n) }
    const { laneW, boxes, H } = useMemo(() => layout(lanes, nodes, W), [lanes, nodes, W])
    const routes = useMemo(() => edges.map((e) => ({ ...e, ...route(e, boxes) })), [edges, boxes])

    const activeStep = steps.find((s) => s.n === active)
    const activeNodes = new Set(activeStep?.nodes || [])

    // Badge per node: the steps whose first node it is.
    const badges = {}
    for (const s of steps) {
        const id = s.nodes[0]
        badges[id] = badges[id] ? [...badges[id], s.n] : [s.n]
    }

    // Scroll-linked highlight on wide screens, where the diagram is sticky beside the steps.
    useEffect(() => {
        const list = listRef.current
        if (!list || typeof IntersectionObserver === 'undefined') return undefined
        const wide = window.matchMedia('(min-width: 960px)')
        let observer
        const start = () => {
            observer?.disconnect()
            if (!wide.matches) return
            observer = new IntersectionObserver((entries) => {
                if (performance.now() - pickedAt.current < 1200) return
                const hit = entries.filter((en) => en.isIntersecting)
                if (hit.length) setActive(Number(hit[hit.length - 1].target.dataset.step))
            }, { rootMargin: '-45% 0px -50% 0px' })
            list.querySelectorAll('li[data-step]').forEach((li) => observer.observe(li))
        }
        start()
        wide.addEventListener?.('change', start)
        return () => { observer?.disconnect(); wide.removeEventListener?.('change', start) }
    }, [])

    const titleId = `${uid}-t`
    const descId = `${uid}-d`
    const markerOff = `${uid}-m0`
    const markerOn = `${uid}-m1`

    return (
        <div className={styles.flow}>
            <figure className={styles.figure}>
                <figcaption className={styles.caption}>
                    <span className={styles.figTitle}>{title}</span>
                    <span className={styles.hint}>Illustration. Select a step to highlight it.</span>
                </figcaption>
                <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${titleId} ${descId}`}>
                    <title id={titleId}>{title}</title>
                    <desc id={descId}>{summary}</desc>
                    <defs>
                        <marker id={markerOff} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M0 0 L10 5 L0 10 z" className={styles.headOff} />
                        </marker>
                        <marker id={markerOn} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M0 0 L10 5 L0 10 z" className={styles.headOn} />
                        </marker>
                    </defs>

                    {lanes.map((lane, i) => (
                        <g key={lane.id}>
                            <rect className={i % 2 ? styles.laneAlt : styles.lane} x={PAD_X + i * laneW} y={0} width={laneW} height={H} rx={10} />
                            <text className={styles.laneLabel} x={PAD_X + i * laneW + laneW / 2} y={24} textAnchor="middle">{lane.label}</text>
                        </g>
                    ))}

                    {routes.map((r, i) => {
                        const on = r.step === active
                        const m = `url(#${on ? markerOn : markerOff})`
                        return (
                            <g key={i} className={on ? styles.edgeOn : styles.edge}>
                                <path d={r.d} markerEnd={m} className={r.back ? styles.back : undefined} />
                                {r.d2 && <path d={r.d2} markerEnd={m} />}
                                {r.label && (
                                    <g className={styles.edgeLabel}>
                                        <rect x={r.anchor === 'middle' ? r.lx - labelWidth(r.label) / 2 : r.anchor === 'start' ? r.lx - 3 : r.lx - labelWidth(r.label) + 3}
                                            y={r.ly - 11} width={labelWidth(r.label)} height={15} rx={4} />
                                        <text x={r.lx} y={r.ly} textAnchor={r.anchor}>{r.label}</text>
                                    </g>
                                )}
                            </g>
                        )
                    })}

                    {nodes.map((n) => {
                        const b = boxes[n.id]
                        const on = activeNodes.has(n.id)
                        const badge = badges[n.id]
                        const badgeText = badge ? badge.join('·') : ''
                        const bw = Math.max(20, badgeText.length * 7 + 10)
                        return (
                            <g key={n.id} className={on ? styles.nodeOn : styles.node}>
                                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={9} />
                                <text className={styles.nodeTitle} x={b.cx} y={b.y + 26} textAnchor="middle">{n.title}</text>
                                {n.lines.map((line, li) => (
                                    <text key={li} className={styles.nodeLine} x={b.cx} y={b.y + 44 + li * 13} textAnchor="middle">{line}</text>
                                ))}
                                {badge && (
                                    <g className={styles.badge}>
                                        <rect x={b.x - 6} y={b.y - 9} width={bw} height={18} rx={9} />
                                        <text x={b.x - 6 + bw / 2} y={b.y + 4} textAnchor="middle">{badgeText}</text>
                                    </g>
                                )}
                            </g>
                        )
                    })}
                </svg>
            </figure>

            <ol className={styles.steps} ref={listRef} aria-label={`${title}: steps`}>
                {steps.map((s) => {
                    const on = s.n === active
                    return (
                        <li key={s.n} data-step={s.n} className={on ? styles.stepOn : styles.step}
                            onMouseEnter={() => setActive(s.n)}>
                            <h4 className={styles.stepHead}>
                                <button type="button" className={styles.stepButton} aria-current={on ? 'step' : undefined}
                                    aria-describedby={`${sectionId}-hint`}
                                    onClick={() => pick(s.n)} onFocus={() => pick(s.n)}>
                                    <span className={styles.num} aria-hidden="true">{s.n}</span>
                                    <span><span className={styles.srOnly}>Step {s.n}: </span>{s.title}</span>
                                </button>
                            </h4>
                            <p className={styles.body}>{s.body}</p>
                            {s.why && (
                                <p className={styles.why}><span className={styles.whyLabel}>Why I did it this way</span>{s.why}</p>
                            )}
                        </li>
                    )
                })}
            </ol>
            <p id={`${sectionId}-hint`} className={styles.srOnly}>Highlights this step in the diagram above.</p>
        </div>
    )
}
