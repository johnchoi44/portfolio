import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ArchFlow from './ArchFlow.jsx'
import RecordChart from './RecordChart.jsx'
import { media, quotes, record, sections, upgrades } from './sciContent'
import styles from './SciPage.module.css'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function jumpTo(id) {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' })
    const heading = el.matches('h1, h2, h3') ? el : el.querySelector('h2')
    heading?.focus({ preventScroll: true })
}

function parseVtt(text) {
    return text.split(/\r?\n\r?\n/)
        .map((block) => block.split(/\r?\n/).filter((l) => l && !l.includes('-->') && l !== 'WEBVTT' && !/^\d+$/.test(l)).join(' '))
        .filter(Boolean)
}

function ShowcaseVideo() {
    const videoRef = useRef(null)
    const [started, setStarted] = useState(false)
    const [transcript, setTranscript] = useState(null)

    useEffect(() => {
        let alive = true
        fetch(media('sci-showcase.vtt'))
            .then((r) => (r.ok ? r.text() : Promise.reject()))
            .then((t) => { if (alive) setTranscript(parseVtt(t)) })
            .catch(() => { if (alive) setTranscript([]) })
        return () => { alive = false }
    }, [])

    const play = () => {
        const v = videoRef.current
        if (!v) return
        v.play()?.catch(() => {})
        v.focus()
    }

    return (
        <figure className={styles.video}>
            <div className={styles.player}>
                <video ref={videoRef} controls preload="metadata" playsInline poster={media('sci-showcase-poster.jpg')}
                    width="1920" height="1080" onPlay={() => setStarted(true)}
                    aria-label="SCI showcase video, narrated, with captions">
                    <source src={media('sci-showcase.mp4')} type="video/mp4" />
                    <track kind="captions" src={media('sci-showcase.vtt')} srcLang="en" label="English" />
                    Your browser cannot play this video. The transcript is below.
                </video>
                {!started && (
                    <button type="button" className={styles.playButton} onClick={play}>
                        <span className={styles.playIcon} aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
                        </span>
                        <span className={styles.playText}>Play the tour <span className={styles.playSub}>with sound</span></span>
                    </button>
                )}
            </div>
            <figcaption className={styles.videoCaption}>
                <span>One study, start to finish, then the weekly help-center run. Recorded on demo data. Narrated, with captions.</span>
                <details className={styles.transcript}>
                    <summary>Read the transcript</summary>
                    {transcript == null && <p>Loading…</p>}
                    {transcript?.length === 0 && <p>The transcript could not be loaded.</p>}
                    {transcript?.length > 0 && <p>{transcript.join(' ')}</p>}
                </details>
            </figcaption>
        </figure>
    )
}

function DiveDeeper() {
    return (
        <section className={styles.dive} aria-labelledby="dive-title">
            <div className={styles.diveCopy}>
                <h2 id="dive-title" className={styles.diveTitle}>Want to see how I built these?</h2>
                <p className={styles.diveText}>
                    Under each screen there is a browser, servers and data. Below, I walk through each one step by step,
                    with the reasons behind my choices.
                </p>
                <button type="button" className={styles.diveButton} onClick={() => jumpTo('engineering-title')}>
                    Dive deeper
                    <svg className={styles.diveArrow} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                        <path d="M12 4v15m0 0-6-6m6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
            </div>
            <svg className={styles.layers} viewBox="0 0 560 400" aria-hidden="true" focusable="false">
                <line className={styles.probe} x1="200" y1="20" x2="200" y2="380" />
                {[
                    { y: 70, cls: styles.layerTop, label: 'What you saw', sub: 'poster · plan · chat', fill: 'var(--sci-plate-1)' },
                    { y: 200, cls: styles.layerMid, label: 'Our servers', sub: 'sync · AI · webhooks', fill: 'var(--sci-plate-2)' },
                    { y: 330, cls: styles.layerBottom, label: 'Data & services', sub: 'database · Stripe · AI', fill: 'var(--sci-plate-3)' },
                ].map((p) => (
                    <g key={p.label} className={p.cls}>
                        <path d={`M80 ${p.y} L200 ${p.y + 9} L200 ${p.y + 55} L80 ${p.y + 9} Z`} className={styles.plateSide} />
                        <path d={`M200 ${p.y + 9} L320 ${p.y} L320 ${p.y + 9} L200 ${p.y + 55} Z`} className={styles.plateSide2} />
                        <path d={`M200 ${p.y - 46} L320 ${p.y} L200 ${p.y + 46} L80 ${p.y} Z`} fill={p.fill} className={styles.plateTop} />
                        <circle cx="200" cy={p.y} r="5" className={styles.plateDot} />
                        <line x1="330" y1={p.y} x2="352" y2={p.y} className={styles.leader} />
                        <text x="360" y={p.y - 2} className={styles.layerLabel}>{p.label}</text>
                        <text x="360" y={p.y + 16} className={styles.layerSub}>{p.sub}</text>
                    </g>
                ))}
                <circle className={styles.pulse} cx="200" cy="24" r="4" />
            </svg>
        </section>
    )
}

function ShotSwitcher({ shots, badge = 'Real screen' }) {
    const [i, setI] = useState(0)
    const opt = shots.options[i]
    return (
        <figure className={styles.shot}>
            {shots.options.length > 1 && (
                <div className={styles.switcher} role="group" aria-label={shots.label}>
                    <span className={styles.switchLabel} aria-hidden="true">{shots.label}</span>
                    {shots.options.map((o, k) => (
                        <button key={o.src} type="button" aria-pressed={k === i} className={styles.switchButton} onClick={() => setI(k)}>{o.label}</button>
                    ))}
                </div>
            )}
            <div className={`${styles.frame} ${shots.dark ? styles.frameDark : ''}`}>
                <img src={media(opt.src)} alt={opt.alt} width={opt.w} height={opt.h} loading="lazy" decoding="async" />
            </div>
            <figcaption className={styles.shotCaption}><span className={styles.real}>{shots.badge || badge}</span>{shots.caption}</figcaption>
        </figure>
    )
}

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

// A silent screen recording. It plays muted when at least half of it is on screen and pauses when it leaves,
// unless the visitor prefers reduced motion: then nothing moves until they press play. Native controls stay
// available for pausing and seeking.
function Clip({ clip, loop = true, onEnded, onProgress }) {
    const ref = useRef(null)
    const captionId = useId()
    const [still] = useState(reducedMotion)
    const [started, setStarted] = useState(false)
    const [blocked, setBlocked] = useState(false)
    const [now, setNow] = useState(0)
    const userPaused = useRef(false)
    const autoPausing = useRef(false)

    useEffect(() => {
        const v = ref.current
        if (!v) return undefined
        v.muted = true
        if (still || typeof IntersectionObserver === 'undefined') return undefined
        const io = new IntersectionObserver(([e]) => {
            if (e.intersectionRatio >= 0.5) {
                if (v.paused && !userPaused.current) v.play()?.catch(() => setBlocked(true))
            } else if (!v.paused) {
                autoPausing.current = true
                v.pause()
            }
        }, { threshold: [0, 0.5] })
        io.observe(v)
        return () => io.disconnect()
    }, [still])

    const play = (at) => {
        const v = ref.current
        if (!v) return
        if (typeof at === 'number') v.currentTime = at
        userPaused.current = false
        v.play()?.catch(() => {})
    }
    const onPause = () => {
        if (autoPausing.current) autoPausing.current = false
        else if (!ref.current?.ended) userPaused.current = true
    }
    const onTime = () => {
        const v = ref.current
        if (!v) return
        setNow(v.currentTime)
        if (v.duration) onProgress?.(v.currentTime / v.duration)
    }
    const chapters = clip.chapters
    const current = chapters ? chapters.reduce((k, [t], j) => (now >= t ? j : k), 0) : -1

    return (
        <figure className={styles.clip}>
            <div className={`${styles.frame} ${styles.clipFrame} ${clip.dark ? styles.frameDark : ''}`} style={{ aspectRatio: `${clip.w} / ${clip.h}` }}>
                {/* Before the video in the DOM so Tab reaches Play first; it is positioned over the frame. */}
                {!started && (still || blocked) && (
                    <button type="button" className={styles.clipPlay} onClick={() => play()}>
                        <span className={styles.clipPlayIcon} aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
                        </span>
                        Play<span className={styles.srOnly}>: {clip.name}</span>
                    </button>
                )}
                <video ref={ref} controls muted playsInline preload="none" loop={loop} poster={media(clip.poster)}
                    width={clip.w} height={clip.h} aria-label={`${clip.name}. Silent screen recording.`} aria-describedby={captionId}
                    onPlay={() => { userPaused.current = false; setStarted(true) }} onPause={onPause}
                    onEnded={onEnded} onTimeUpdate={onTime}>
                    <source src={media(clip.src)} type="video/mp4" />
                </video>
            </div>
            <figcaption id={captionId} className={styles.shotCaption}><span className={styles.real}>{clip.badge || 'Real screen'}</span>{clip.caption}</figcaption>
            {chapters && (
                <ol className={styles.chapters} aria-label="Jump to a moment in this clip">
                    {chapters.map(([t, label], j) => (
                        <li key={t}>
                            <button type="button" aria-current={j === current && started ? 'true' : undefined} onClick={() => play(t)}>
                                <span className={styles.chapterTime}>{clock(t)}</span>{label}
                            </button>
                        </li>
                    ))}
                </ol>
            )}
        </figure>
    )
}

// Tabs (WAI-ARIA tabs pattern) over a set of clips. While clips play by themselves, each one hands over to the
// next when it ends; once the visitor picks a tab, that clip loops instead.
function ClipTabs({ set, id }) {
    const n = set.items.length
    const [i, setI] = useState(0)
    const [progress, setProgress] = useState(0)
    const [chosen, setChosen] = useState(false)
    const [still] = useState(reducedMotion)
    const tabs = useRef([])
    const select = (k, focus) => {
        setChosen(true)
        setI(k)
        setProgress(0)
        if (focus) tabs.current[k]?.focus()
    }
    const onKeyDown = (e, k) => {
        const to = { ArrowRight: (k + 1) % n, ArrowLeft: (k - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
        if (to === undefined) return
        e.preventDefault()
        select(to, true)
    }
    const handOver = !chosen && !still
    const next = () => {
        if (!handOver) return
        setI((k) => (k + 1) % n)
        setProgress(0)
    }
    const clip = set.items[i]
    return (
        <div className={styles.clipTabsBlock}>
            <div role="tablist" aria-label={set.label} className={styles.clipTabs}>
                {set.items.map((c, k) => (
                    <button key={c.src} ref={(el) => { tabs.current[k] = el }} type="button" role="tab"
                        id={`${id}-tab-${k}`} aria-selected={k === i} aria-controls={`${id}-panel`} tabIndex={k === i ? 0 : -1}
                        className={styles.clipTab} onClick={() => select(k)} onKeyDown={(e) => onKeyDown(e, k)}>
                        {c.tab}
                        <span className={styles.tabBar} aria-hidden="true">
                            <span style={{ transform: `scaleX(${k === i ? progress : 0})` }} />
                        </span>
                    </button>
                ))}
            </div>
            <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${i}`}>
                <Clip key={clip.src} clip={clip} loop={!handOver} onEnded={next} onProgress={setProgress} />
            </div>
        </div>
    )
}

function Clips({ set, id }) {
    const [main, ...rest] = set.items
    return (
        <div className={styles.clipBlock}>
            <h3 className={styles.subhead}>{set.title}</h3>
            {set.intro && <p className={styles.subLede}>{set.intro}</p>}
            {set.type === 'tabs' ? <ClipTabs set={set} id={`${id}-clips`} /> : (
                <>
                    <Clip clip={main} />
                    {rest.length > 0 && <div className={styles.clipPair}>{rest.map((c) => <Clip key={c.src} clip={c} />)}</div>}
                </>
            )}
            {set.note && <p className={styles.clipNote}>{set.note}</p>}
        </div>
    )
}

function Terms({ terms }) {
    return (
        <div className={styles.terms}>
            <h4>{terms.title}</h4>
            <dl>
                {terms.items.map(([t, d]) => (
                    <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
                ))}
            </dl>
        </div>
    )
}

function Proof({ items }) {
    return (
        <ul className={styles.proof} aria-label="Proof">
            {items.map((p) => (
                <li key={p}>
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {p}
                </li>
            ))}
        </ul>
    )
}

function Journey({ beats, id }) {
    return (
        <div className={styles.journeyBlock}>
            <h3 id={`${id}-journey`} className={styles.subhead}>The journey</h3>
            <ol className={styles.journey} aria-labelledby={`${id}-journey`}>
                {beats.map((b) => (
                    <li key={b.label}>
                        <span className={styles.beatLabel}>{b.label}</span>
                        <p>{b.text}</p>
                    </li>
                ))}
            </ol>
        </div>
    )
}

function Story({ story }) {
    return (
        <aside className={styles.story} aria-label={story.title}>
            <h4>{story.title}</h4>
            <p>{story.text}</p>
            {story.quote && <blockquote><p>“{story.quote}”</p><footer>My instruction to the agents</footer></blockquote>}
        </aside>
    )
}

function AgentsExtras() {
    return (
        <>
            <div className={styles.recordBlock}>
                <h3 className={styles.subhead}>The record</h3>
                <RecordChart />
            </div>
            <div className={styles.upgradesBlock}>
                <h3 id="upgrades-title" className={styles.subhead}>Twelve upgrades to how I work</h3>
                <p className={styles.subLede}>Each one fixed a problem I hit. The numbers match the dots under the chart.</p>
                <ol className={styles.upgrades} aria-labelledby="upgrades-title">
                    {upgrades.map(([mi, d, name, what, why], k) => (
                        <li key={name}>
                            <span className={styles.upNum} aria-hidden="true">{k + 1}</span>
                            <div>
                                <p className={styles.upHead}><strong>{name}</strong> <span className={styles.upDate}>{record.months[mi].replace(' ', ` ${d}, `)}</span></p>
                                <p>{what} <span className={styles.upWhy}>{why}</span></p>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>
        </>
    )
}

function AgentsScreens() {
    return (
        <div className={styles.agentScreens}>
            <figure className={styles.shot}>
                <div className={`${styles.frame} ${styles.frameDark}`}>
                    <video controls muted playsInline preload="none" poster={media('claude-code-poster.jpg')} width="1600" height="900"
                        aria-label="Claude Code session, silent, details blurred">
                        <source src={media('claude-code.mp4')} type="video/mp4" />
                    </video>
                </div>
                <figcaption className={styles.shotCaption}>
                    <span className={styles.real}>Real screen</span>
                    A Claude Code session (silent, 14 seconds). I ask three read-only agents to check whether three findings still reproduce,
                    then a reviewer agent checks their verdicts. Each comes back “Still reproduces: Yes · Reviewer: Agrees”. Details are blurred.
                </figcaption>
            </figure>
            <figure className={styles.shot}>
                <div className={`${styles.frame} ${styles.frameDark}`}>
                    <img src={media('agents-batch.webp')} width="1300" height="603" loading="lazy" decoding="async"
                        alt="A merged pull request titled “Fix 40 triaged findings + 5 live-check follow-ups”: 55 commits, 211 files changed. Names and details are masked." />
                </div>
                <figcaption className={styles.shotCaption}>
                    <span className={styles.real}>Real screen</span>
                    One batch from the loop: 40 findings plus 5 follow-ups, fixed by parallel agents and merged as 55 commits. Details are masked.
                </figcaption>
            </figure>
        </div>
    )
}

function Quotes() {
    return (
        <div className={styles.quotesBlock}>
            <h3 className={styles.subhead}>What directing agents sounds like</h3>
            <ul className={styles.quotes}>
                {quotes.map((q) => (
                    <li key={q.when}>
                        <blockquote><p>“{q.text}”</p></blockquote>
                        <p className={styles.quoteWhen}>{q.when}</p>
                    </li>
                ))}
            </ul>
        </div>
    )
}

function CrossLink({ link }) {
    return (
        <p className={styles.crossLink}>
            <span>{link.text}</span>
            <a href="#/sci" onClick={(e) => { e.preventDefault(); jumpTo(link.to) }}>
                {link.label}
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a>
        </p>
    )
}

// Old screenshot vs the one the weekly run retook. A native range input drives a wipe (keyboard: arrows, Home, End),
// and two buttons jump to either end. Nothing animates on its own, so reduced motion needs no special case.
function Compare({ pairs }) {
    const [k, setK] = useState(0)
    const [split, setSplit] = useState(50)
    const id = useId()
    const p = pairs.items[k]
    return (
        <figure className={styles.compare}>
            <div className={styles.switcher} role="group" aria-label={pairs.label}>
                <span className={styles.switchLabel} aria-hidden="true">{pairs.label}</span>
                {pairs.items.map((o, j) => (
                    <button key={o.key} type="button" aria-pressed={j === k} className={styles.switchButton}
                        onClick={() => { setK(j); setSplit(50) }}>{o.label}</button>
                ))}
            </div>
            <div className={`${styles.frame} ${styles.compareFrame}`} style={{ aspectRatio: `${p.w} / ${p.h}` }}>
                <img src={media(p.before)} alt={p.beforeAlt} width={p.w} height={p.h} loading="lazy" decoding="async" />
                <div className={styles.compareAfter} style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                    <img src={media(p.after)} alt={p.afterAlt} width={p.w} height={p.h} loading="lazy" decoding="async" />
                </div>
                <span className={styles.compareLine} style={{ left: `${split}%` }} aria-hidden="true" />
            </div>
            <div className={styles.compareControls}>
                <button type="button" className={styles.switchButton} aria-pressed={split === 0} onClick={() => setSplit(0)}>Before</button>
                <label htmlFor={`${id}-r`} className={styles.srOnly}>Wipe from the old screenshot to the retaken one</label>
                <input id={`${id}-r`} type="range" min="0" max="100" step="1" value={split}
                    aria-valuetext={split === 0 ? 'Old screenshot only' : split === 100 ? 'Retaken screenshot only' : `${split}% of the retaken screenshot shown, from the left`}
                    onChange={(e) => setSplit(Number(e.target.value))} className={styles.range} />
                <button type="button" className={styles.switchButton} aria-pressed={split === 100} onClick={() => setSplit(100)}>After · retaken</button>
            </div>
            <figcaption className={styles.shotCaption}><span className={styles.real}>Real screens · demo account</span>{p.caption}</figcaption>
        </figure>
    )
}

function WeeklyVisuals({ w }) {
    return (
        <div className={styles.weeklyBlock}>
            <h3 className={styles.subhead}>One real run, shown</h3>
            <p className={styles.subLede}>From the run of November 30, 2026, for the weeks of November 16 and 23. Nothing here is invented; identifiers are hidden.</p>
            <div className={styles.weeklyGrid}>
                <div>
                    <h4 className={styles.miniHead}>1 · It reads the week</h4>
                    <Clip clip={w.terminal} />
                </div>
                <div>
                    <h4 className={styles.miniHead}>2 · It updates the articles</h4>
                    <ShotSwitcher shots={w.diffs} />
                </div>
                <div>
                    <h4 className={styles.miniHead}>3 · It retakes screenshots</h4>
                    <Compare pairs={w.pairs} />
                </div>
                <div>
                    <h4 className={styles.miniHead}>4 · A person approves</h4>
                    <ShotSwitcher shots={w.pr} />
                </div>
            </div>
        </div>
    )
}

function Part({ s, index }) {
    const isAgents = s.id === 'agents'
    return (
        <section id={s.id} className={styles.part} aria-labelledby={`${s.id}-title`}>
            <header className={styles.partHead}>
                <span className={styles.partNum} aria-hidden="true">{index + 1}</span>
                <div>
                    <h2 id={`${s.id}-title`} tabIndex={-1} className={styles.partTitle}>
                        <span className={styles.srOnly}>Part {index + 1}: </span>{s.title}
                    </h2>
                    <p className={styles.role}>{s.role}</p>
                </div>
                <div className={styles.lede}>
                    {s.lede.map((p) => <p key={p}>{p}</p>)}
                    {s.why && (
                        <div className={styles.partWhy}>
                            <h3 className={styles.partWhyLabel}>Why I did it this way</h3>
                            <p>{s.why}</p>
                        </div>
                    )}
                </div>
            </header>

            {s.link && <CrossLink link={s.link} />}

            {isAgents && <AgentsExtras />}

            <div className={styles.howBlock}>
                <h3 className={styles.subhead}>How it works</h3>
                <ArchFlow diagram={s.diagram} sectionId={s.id} />
            </div>

            {s.rules && (
                <div className={styles.tableBlock}>
                    <table className={styles.dataTable}>
                        <caption>{s.rules.caption}</caption>
                        <thead><tr><th scope="col">Editor</th><th scope="col">Rule</th><th scope="col">Why</th></tr></thead>
                        <tbody>{s.rules.rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
                    </table>
                </div>
            )}

            {/* Clips that show the rules table in action sit right under it. */}
            {s.clips && s.rules && <Clips set={s.clips} id={s.id} />}

            <Journey beats={s.journey} id={s.id} />

            {(s.story || s.results || s.terms) && (
                <div className={styles.notesRow}>
                    {s.terms && <Terms terms={s.terms} />}
                    {s.results && (
                        <div className={styles.tableBlock}>
                            <table className={styles.dataTable}>
                                <caption>{s.results.caption}</caption>
                                <thead><tr><th scope="col">Check</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
                                <tbody>{s.results.rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td className={styles.after}>{r[2]}</td></tr>)}</tbody>
                            </table>
                        </div>
                    )}
                    {s.story && <Story story={s.story} />}
                </div>
            )}

            {s.shots && <ShotSwitcher shots={s.shots} />}
            {s.clips && !s.rules && <Clips set={s.clips} id={s.id} />}
            {s.weekly && <WeeklyVisuals w={s.weekly} />}
            {isAgents && <AgentsScreens />}
            {isAgents && <Quotes />}

            <Proof items={s.proof} />
        </section>
    )
}

export default function SciPage() {
    useEffect(() => {
        const previous = document.title
        document.title = 'SCI engineering · John Choi'
        window.scrollTo({ top: 0, behavior: 'instant' })
        return () => { document.title = previous }
    }, [])

    return (
        <div className={styles.page}>
            <a className={styles.skip} href="#/sci" onClick={(e) => { e.preventDefault(); jumpTo('engineering-title') }}>Skip to the engineering</a>
            <nav className={styles.topbar} aria-label="Site">
                <Link to="/" className={styles.back}>
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    John Choi
                </Link>
                <span className={styles.topNote}>AI Engineer · Single Case Informatics</span>
            </nav>

            <main>
                <header className={styles.hero}>
                    <h1 className={styles.h1}>SCI engineering</h1>
                    <div className={styles.heroCopy}>
                        <p>
                            SCI (Single Case Informatics) is a workspace for researchers who study one person at a time.
                            Did this intervention help this person? They plan the study, record each session’s data, and turn it
                            into graphs, tables and conference posters with their co-authors.
                        </p>
                        <p>Watch the tour first. Then see how I built it.</p>
                    </div>
                </header>

                <ShowcaseVideo />

                <DiveDeeper />

                <div className={styles.engineering}>
                    <header className={styles.engHead}>
                        <h2 id="engineering-title" tabIndex={-1} className={styles.engTitle}>How I built it</h2>
                        <p className={styles.engLede}>
                            Eight parts, in the same order as the video: one study from plan to help, then the weekly run that keeps
                            the help center right, then how I work with agents. Each has a diagram, step by step. Then the journey:
                            the problem, what I tried, what changed, the decision and the result.
                        </p>
                    </header>
                    <nav aria-label="Parts on this page">
                        <ol className={styles.toc}>
                            {sections.map((s, i) => (
                                <li key={s.id}>
                                    <a href="#/sci" onClick={(e) => { e.preventDefault(); jumpTo(s.id) }}>
                                        <span className={styles.tocNum} aria-hidden="true">{i + 1}</span>
                                        <span className={styles.tocText}><span className={styles.tocTitle}>{s.title}</span><span className={styles.tocSub}>{s.summary}</span></span>
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>

                    {sections.map((s, i) => <Part key={s.id} s={s} index={i} />)}
                </div>

                <section className={styles.close} aria-labelledby="close-title">
                    <p className={styles.closeBy}>John Choi · AI Engineer</p>
                    <h2 id="close-title" className={styles.closeTitle}>Let’s talk about building with AI agents on your team.</h2>
                    <p className={styles.closeText}>Bring the system you’d hand me first, and I’ll walk you through how I’d build and check it.</p>
                    <div className={styles.closeActions}>
                        <a className={styles.primary} href="mailto:psuybc5222@gmail.com">Email me</a>
                        <a className={styles.secondary} href="https://www.linkedin.com/in/choi-yongjun/" target="_blank" rel="noopener noreferrer">LinkedIn<span className={styles.srOnly}> (opens in a new tab)</span></a>
                        <Link className={styles.secondary} to="/">Back to the main portfolio</Link>
                    </div>
                    <p className={styles.sources}>
                        Numbers come from SCI’s git history and design documents, as of November 25, 2026. Commit counts are mine.
                        Recordings and screenshots come from local runs with demo accounts and fictional data; some details are masked or blurred, and clips are silent and sped up where noted.
                        Diagrams are drawn for this page; they are not recordings.
                    </p>
                </section>
            </main>
        </div>
    )
}
