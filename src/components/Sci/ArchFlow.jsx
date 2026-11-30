import { useEffect, useId, useMemo, useRef, useState } from 'react'
import styles from './ArchFlow.module.css'

// Swimlane workflow diagram with a list beside it.
// Closed, the list shows the three decisions that mattered; open, it shows every step.
// Each item highlights its step in the diagram on click, focus or hover, and (on wide screens, where the diagram is
// sticky) as it scrolls past the middle of the viewport. The list is the text equivalent of the diagram.
// Below 560 px the lanes are too narrow to read, so the same nodes are listed in one column with the lane as a tag.

const W_DEFAULT = 440
const PAD_X = 4
const TOP = 44
const NODE_H = 50
const ROW_H = 76
const GAP = ROW_H - NODE_H
const WIDE = '(min-width: 1080px)'

function layout(lanes, nodes, W) {
    const laneW = (W - PAD_X * 2) / lanes.length
    const nodeW = laneW - 14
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
    const H = TOP + (rows - 1) * ROW_H + NODE_H + 22
    return { laneW, laneIndex, boxes, H }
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
        const ly = Math.min(y1, y2) + (span <= GAP + 1 ? (left ? GAP * 0.6 : GAP * 0.72) : span / 2 + 4)
        return { d: `M${x1} ${y1} V${y2}`, lx: x1 + (left ? -7 : 7), ly, anchor: left ? 'end' : 'start' }
    }
    const nearSource = e.turn === 'source'
    const my = nearSource ? (down ? y1 + GAP / 2 : y1 - GAP / 2) : (down ? y2 - GAP / 2 : y2 + GAP / 2)
    return { d: `M${x1} ${y1} V${my} H${x2} V${y2}`, lx: (x1 + x2) / 2, ly: my - 5, anchor: 'middle' }
}

function labelWidth(text) {
    return text.length * 6.4 + 10
}

export default function ArchFlow({ diagram, sectionId, decisions, open = false, children }) {
    const { title, summary, lanes, nodes, edges, steps } = diagram
    const W = diagram.width || W_DEFAULT
    const stepByN = useMemo(() => Object.fromEntries(steps.map((s) => [s.n, s])), [steps])
    const items = useMemo(() => (open || !decisions
        ? steps
        : decisions.map((d) => ({ n: d.step, title: d.title, body: d.body, nodes: stepByN[d.step].nodes }))
    ), [open, decisions, steps, stepByN])
    const [picked, setActive] = useState(items[0].n)
    // If the highlighted step is not in the list being shown (after closing the detail), fall back to the first item.
    const active = items.some((s) => s.n === picked) ? picked : items[0].n
    const uid = useId().replace(/:/g, '')
    const listRef = useRef(null)
    // A click or keyboard focus wins over the scroll-linked highlight for a moment: focusing an item scrolls it,
    // and that scroll must not move the highlight to whichever item happens to sit mid-screen.
    const pickedAt = useRef(0)
    const pick = (n) => { pickedAt.current = performance.now(); setActive(n) }
    const { laneW, laneIndex, boxes, H } = useMemo(() => layout(lanes, nodes, W), [lanes, nodes, W])
    const routes = useMemo(() => edges.map((e) => ({ ...e, ...route(e, boxes) })), [edges, boxes])

    const activeNodes = new Set(stepByN[active]?.nodes || [])
    const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]))
    const laneLabel = Object.fromEntries(lanes.map((l) => [l.id, l.label]))

    // Badge per node: the steps whose first node it is.
    const badges = {}
    for (const s of steps) {
        const id = s.nodes[0]
        badges[id] = badges[id] ? [...badges[id], s.n] : [s.n]
    }

    // Scroll-linked highlight on wide screens, where the diagram is sticky beside the list.
    useEffect(() => {
        const list = listRef.current
        if (!list || typeof IntersectionObserver === 'undefined') return undefined
        const wide = window.matchMedia(WIDE)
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
    }, [open])

    const titleId = `${uid}-t`
    const descId = `${uid}-d`
    const markerOff = `${uid}-m0`
    const markerOn = `${uid}-m1`

    // One-column version for phones: nodes top to bottom, each with its lane as a tag and its outgoing arrows as text.
    const order = [...nodes].sort((a, b) => a.row - b.row || laneIndex[a.lane] - laneIndex[b.lane])
    const arrowText = (e, nextId) => {
        const to = nodeById[e.to].title
        if (e.both) return ['⇄', `${e.label}: ${to}`]
        if (e.back) return ['↩', `${e.label}: back to ${to}`]
        if (e.to === nextId) return ['↓', e.label]
        return ['→', e.label ? `${e.label}: ${to}` : to]
    }

    return (
        <div className={`${styles.flow} ${W > W_DEFAULT ? styles.flowWide : ''}`}>
            <figure className={styles.figure}>
                <figcaption className={styles.caption}>
                    <span className={styles.figTitle}>{title}</span>
                    <span className={styles.hint}>Illustration.<span className={styles.hintWide}> Select a step to highlight it.</span></span>
                </figcaption>
                <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${titleId} ${descId}`}>
                    <title id={titleId}>{title}</title>
                    <desc id={descId}>{summary}</desc>
                    <defs>
                        <marker id={markerOff} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                            <path d="M0 0 L10 5 L0 10 z" className={styles.headOff} />
                        </marker>
                        <marker id={markerOn} viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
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
                                            y={r.ly - 11.5} width={labelWidth(r.label)} height={15} rx={4} />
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
                                <text className={styles.nodeTitle} x={b.cx} y={b.y + 22} textAnchor="middle">{n.title}</text>
                                {n.lines.map((line, li) => (
                                    <text key={li} className={styles.nodeLine} x={b.cx} y={b.y + 39 + li * 13} textAnchor="middle">{line}</text>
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

                <ol className={styles.vflow} aria-label={`${title}: the diagram as a list`}>
                    {order.map((n, i) => (
                        <li key={n.id}>
                            <div className={activeNodes.has(n.id) ? styles.vnodeOn : styles.vnode}>
                                <span className={styles.vtext}>
                                    <span className={styles.vtitle}>{n.title}</span>
                                    <span className={styles.vline}>{n.lines.join(' ')}</span>
                                </span>
                                <span className={styles.vlane}>{laneLabel[n.lane]}</span>
                            </div>
                            {edges.filter((e) => e.from === n.id).map((e) => {
                                const [glyph, text] = arrowText(e, order[i + 1]?.id)
                                return <p key={`${e.to}-${e.label}`} className={styles.vedge}><span aria-hidden="true">{glyph}</span> {text}</p>
                            })}
                        </li>
                    ))}
                </ol>
            </figure>

            <div className={styles.side}>
                <h3 className={styles.sideHead}>{open || !decisions ? 'How it works, step by step' : 'Three decisions that mattered'}</h3>
                <ol className={styles.steps} ref={listRef} aria-label={`${title}: ${open || !decisions ? 'steps' : 'decisions'}`}>
                    {items.map((s) => {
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
                                {/* On narrow screens the diagram is not beside the list, so each item says where it sits. */}
                                <p className={styles.where} aria-hidden="true">
                                    {lanes.map((lane) => {
                                        const here = s.nodes.filter((id) => nodeById[id].lane === lane.id).map((id) => nodeById[id].title)
                                        return <span key={lane.id} className={here.length ? styles.whereOn : undefined}>{here.length ? `${lane.label} · ${here.join(', ')}` : lane.label}</span>
                                    })}
                                </p>
                                <p className={styles.body}>{s.body}</p>
                                {s.why && (s.key
                                    ? <p className={styles.why}><span className={styles.whyLabel}>The decision that mattered</span>{s.why}</p>
                                    : <p className={styles.body}>{s.why}</p>
                                )}
                            </li>
                        )
                    })}
                </ol>
                {children}
                <p id={`${sectionId}-hint`} className={styles.srOnly}>Highlights this step in the diagram.</p>
            </div>
        </div>
    )
}
