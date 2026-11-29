import { useEffect, useRef, useState } from 'react'
import { record, upgrades } from './sciContent'
import styles from './RecordChart.module.css'

// Two panels on one shared month axis (never a dual axis): commits per month (bars)
// and share of commits that include tests (line). Numbered dots under the axis mark
// workflow upgrades, listed in full below the chart. The data table is the text equivalent.

const n = record.commits.length
const pct = record.withTests.map((w, i) => Math.round((100 * w) / record.commits[i]))

function useWidth(ref) {
    const [w, setW] = useState(720)
    useEffect(() => {
        const el = ref.current
        if (!el) return undefined
        const update = () => setW(Math.max(300, Math.round(el.clientWidth)))
        update()
        if (typeof ResizeObserver === 'undefined') return undefined
        const ro = new ResizeObserver(update)
        ro.observe(el)
        return () => ro.disconnect()
    }, [ref])
    return w
}

export default function RecordChart() {
    const wrapRef = useRef(null)
    const W = useWidth(wrapRef)
    const [hover, setHover] = useState(null)
    const narrow = W < 560
    const L = narrow ? 34 : 44
    const R = narrow ? 8 : 16
    const step = (W - L - R) / n
    const x = (i) => L + (i + 0.5) * step
    const xd = (i, d) => L + i * step + Math.min(Math.max(d / 31, 0.1), 0.9) * step
    const fs = narrow ? 10.5 : 11.5

    const bTop = 34
    const bH = narrow ? 150 : 190
    const tTop = bTop + bH + 62
    const tH = narrow ? 80 : 96
    const axisY = tTop + tH + 18
    const laneY = axisY + 26
    const r = narrow ? 8.5 : 10
    const rows = []
    const markers = upgrades.map(([mi, d], k) => {
        const cx = xd(mi, d)
        let row = 0
        while (rows[row] != null && cx - rows[row] < 2 * r + 3) row += 1
        rows[row] = cx
        return { cx, row, k }
    })
    const H = laneY + rows.length * (2 * r + 5) + 6

    const yB = (v) => bTop + bH - (v / 400) * bH
    const yT = (v) => tTop + tH - (v / 100) * tH
    const barW = Math.max(4, Math.min(26, step * 0.62))
    const line = pct.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${yT(v)}`).join(' ')

    const onMove = (ev) => {
        const rect = ev.currentTarget.getBoundingClientRect()
        const px = ((ev.clientX - rect.left) / rect.width) * W
        const i = Math.floor((px - L) / step)
        setHover(i >= 0 && i < n ? i : null)
    }

    const tip = hover == null ? null : {
        left: `${(x(hover) / W) * 100}%`,
        month: record.months[hover],
        commits: record.commits[hover],
        tests: pct[hover],
        partial: hover === n - 1,
    }

    return (
        <figure className={styles.figure}>
            <figcaption className={styles.caption}>
                My commits per month, and the share that include tests, July 2025 to November 2026.
                November 2026 counts commits through the 25th.
            </figcaption>
            <div className={styles.plot} ref={wrapRef}>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" className={styles.svg}
                    aria-label="Commits per month rose from about 50 in late 2025 to 394 in November 2026. The share of commits with tests went from 0% before June 2026 to 71% in November 2026. Full numbers are in the table below."
                    onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
                    <text className={styles.panelTitle} x={L} y={16}>{narrow ? 'Commits per month' : 'Commits per month: about 50 in 2025, 394 in November 2026'}</text>
                    {[0, 100, 200, 300, 400].map((t) => (
                        <g key={t}>
                            <line className={styles.grid} x1={L} x2={W - R} y1={yB(t)} y2={yB(t)} />
                            <text className={styles.tick} x={L - 6} y={yB(t) + 4} textAnchor="end" fontSize={fs}>{t}</text>
                        </g>
                    ))}
                    {record.commits.map((v, i) => {
                        const h = bTop + bH - yB(v)
                        const rad = Math.min(4, barW / 2, h)
                        const x0 = x(i) - barW / 2
                        const y0 = yB(v)
                        const d = `M${x0} ${bTop + bH} V${y0 + rad} Q${x0} ${y0} ${x0 + rad} ${y0} H${x0 + barW - rad} Q${x0 + barW} ${y0} ${x0 + barW} ${y0 + rad} V${bTop + bH} Z`
                        return <path key={i} d={d} className={i === hover ? styles.barOn : styles.bar} />
                    })}
                    <text className={styles.direct} x={x(n - 1)} y={yB(record.commits[n - 1]) - 6} textAnchor="middle" fontSize={fs}>394</text>
                    <text className={styles.direct} x={x(2.5)} y={yB(73) - 8} textAnchor="middle" fontSize={fs}>~50</text>

                    <text className={styles.panelTitle} x={L} y={tTop - 18}>{narrow ? 'Share of commits with tests' : 'Share of commits with tests: 0% before June 2026, 71% in November'}</text>
                    {[0, 50, 100].map((t) => (
                        <g key={t}>
                            <line className={styles.grid} x1={L} x2={W - R} y1={yT(t)} y2={yT(t)} />
                            <text className={styles.tick} x={L - 6} y={yT(t) + 4} textAnchor="end" fontSize={fs}>{t}%</text>
                        </g>
                    ))}
                    <path d={line} className={styles.line} />
                    {pct.map((v, i) => (
                        <circle key={i} cx={x(i)} cy={yT(v)} r={i === hover ? 5 : 3.5} className={styles.dot} />
                    ))}
                    <text className={styles.direct} x={x(n - 1) - 8} y={yT(71) - 9} textAnchor="end" fontSize={fs}>71%</text>

                    {record.short.map((m, i) => ((narrow && i % 2) ? null : (
                        <text key={i} className={styles.tick} x={x(i)} y={axisY} textAnchor="middle" fontSize={fs}>
                            {m}{(i === 0 || i === 6) ? (i === 0 ? ' ’25' : ' ’26') : ''}
                        </text>
                    )))}
                    {hover != null && <line className={styles.cross} x1={x(hover)} x2={x(hover)} y1={bTop} y2={axisY - 12} />}

                    <text className={styles.tick} x={L - 6} y={laneY + r / 2} textAnchor="end" fontSize={fs - 0.5}>{narrow ? '' : 'Upgrades'}</text>
                    {markers.map(({ cx, row, k }) => (
                        <g key={k} className={styles.marker}>
                            <circle cx={cx} cy={laneY + row * (2 * r + 5)} r={r} />
                            <text x={cx} y={laneY + row * (2 * r + 5) + 3.8} textAnchor="middle" fontSize={narrow ? 9.5 : 10.5}>{k + 1}</text>
                        </g>
                    ))}
                </svg>
                {tip && (
                    <div className={styles.tip} style={{ left: tip.left }} aria-hidden="true">
                        <strong>{tip.month}{tip.partial ? ' (to the 25th)' : ''}</strong>
                        <span><i className={styles.keyBar} />{tip.commits} commits</span>
                        <span><i className={styles.keyLine} />{tip.tests}% with tests</span>
                    </div>
                )}
            </div>
            <p className={styles.note}>Numbered dots mark the twelve workflow upgrades listed below. Point at a month for its numbers, or open the table.</p>
            <details className={styles.details}>
                <summary>Show the numbers as a table</summary>
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <caption>Monthly record, July 2025 to November 2026 (November counted through the 25th)</caption>
                        <thead>
                            <tr><th scope="col">Month</th><th scope="col">Commits</th><th scope="col">With tests</th><th scope="col">Share with tests</th></tr>
                        </thead>
                        <tbody>
                            {record.months.map((m, i) => (
                                <tr key={m}><th scope="row">{m}</th><td>{record.commits[i]}</td><td>{record.withTests[i]}</td><td>{pct[i]}%</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </figure>
    )
}
