import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ArchFlow from './ArchFlow.jsx'
import RecordChart from './RecordChart.jsx'
import { media, quotes, record, sections, upgrades } from './sciContent'
import styles from './SciPage.module.css'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function jumpTo(id, instant = false) {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: instant || reducedMotion() ? 'instant' : 'smooth', block: 'start' })
    const heading = el.matches('h1, h2, h3') ? el : el.querySelector('h2')
    heading?.focus({ preventScroll: true })
}

function parseVtt(text) {
    return text.split(/\r?\n\r?\n/)
        .map((block) => block.split(/\r?\n/).filter((l) => l && !l.includes('-->') && l !== 'WEBVTT' && !/^\d+$/.test(l)).join(' '))
        .filter(Boolean)
}

const Arrow = ({ down = false }) => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d={down ? 'M12 4v15m0 0-6-6m6 6 6-6' : 'M5 12h14m0 0-6-6m6 6 6-6'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
)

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
                {/* Captions are burned into the video, so there is no caption track to switch on a second time.
                    The same text is below as a transcript. */}
                <video ref={videoRef} controls preload="metadata" playsInline poster={media('sci-showcase-poster.jpg')}
                    width="1920" height="1080" onPlay={() => setStarted(true)}
                    aria-label="SCI showcase video, narrated, with captions">
                    <source src={media('sci-showcase.mp4')} type="video/mp4" />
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

// The agents story in three numbers, straight after the video. The detail is in part 8.
function AgentsSummary({ onMore }) {
    const last = record.commits.length - 1
    const share = Math.round((100 * record.withTests[last]) / record.commits[last])
    return (
        <section className={styles.agentsSum} aria-labelledby="agents-sum-title">
            <h2 id="agents-sum-title" className={styles.sumTitle}>Most of my commits are written by agents I direct.</h2>
            <p className={styles.sumText}>Agents do the work, code enforces the rules, a person approves. I build the checks their work has to pass.</p>
            <dl className={styles.stats}>
                <div><dt>{record.commits[last]} commits</dt><dd>in November 2026, up from about 50 a month in 2025</dd></div>
                <div><dt>{share}% with tests</dt><dd>up from 0% before June 2026</dd></div>
                <div><dt>7 of 16 sent back</dt><dd>by the reviewer agent in the first batch of fixes, then redone</dd></div>
            </dl>
            <a className={styles.sumLink} href="#/sci/agents" onClick={(e) => { e.preventDefault(); onMore() }}>
                See the loop and the twelve upgrades <Arrow />
            </a>
        </section>
    )
}

// One screen between the video and the parts: the question, and the contents.
function Intro({ goTo }) {
    return (
        <section className={styles.dive} aria-labelledby="engineering-title">
            <div className={styles.diveCopy}>
                <h2 id="engineering-title" tabIndex={-1} className={styles.diveTitle}>Want to see how I built these?</h2>
                <p className={styles.diveText}>
                    Six features in the same order as the video, then two parts on how I work.
                    Each has a diagram and the reasons behind my choices.
                </p>
                <button type="button" className={styles.diveButton} onClick={() => goTo(sections[0].id)}>
                    Start with Part 1 <Arrow down />
                </button>
            </div>
            <nav aria-label="Parts on this page">
                <ol className={styles.toc}>
                    {sections.map((s, i) => (
                        <li key={s.id}>
                            <a href={`#/sci/${s.id}`} onClick={(e) => { e.preventDefault(); goTo(s.id) }}>
                                <span className={styles.tocNum} aria-hidden="true">{i + 1}</span>
                                <span className={styles.tocText}><span className={styles.tocTitle}>{s.tocTitle || s.title}</span><span className={styles.tocSub}>{s.summary}</span></span>
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>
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

// Silent clips play by themselves one at a time: the one most in view, once at least half of it is on screen.
const autoClips = new Map()
function arbitrate() {
    let best = null
    for (const c of autoClips.values()) if (c.ratio >= 0.5 && (!best || c.ratio > best.ratio)) best = c
    for (const c of autoClips.values()) c.set(c === best)
}

// A silent screen recording. It plays muted while it is the clip most in view and pauses when it is not,
// unless the visitor prefers reduced motion: then nothing moves until they press play. Native controls stay
// available for pausing and seeking, and a clip the visitor starts keeps playing. The poster image is fetched
// only when the clip is near the screen.
function Clip({ clip, loop = true, onEnded, onProgress }) {
    const ref = useRef(null)
    const frameRef = useRef(null)
    const captionId = useId()
    const [still] = useState(reducedMotion)
    const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')
    const [started, setStarted] = useState(false)
    const [blocked, setBlocked] = useState(false)
    const [idle, setIdle] = useState(false)
    const [now, setNow] = useState(0)
    const userPaused = useRef(false)
    const autoPausing = useRef(false)
    const autoPlaying = useRef(false)
    const manual = useRef(false)

    useEffect(() => {
        const el = frameRef.current
        if (!el || typeof IntersectionObserver === 'undefined') return undefined
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) { setNear(true); io.disconnect() }
        }, { rootMargin: '800px 0px' })
        io.observe(el)
        return () => io.disconnect()
    }, [])

    useEffect(() => {
        const v = ref.current
        if (!v) return undefined
        v.muted = true
        if (still || typeof IntersectionObserver === 'undefined') return undefined
        const entry = {
            ratio: 0,
            set(on) {
                if (on) {
                    setIdle(false)
                    if (v.paused && !userPaused.current) {
                        autoPlaying.current = true
                        v.play()?.catch(() => { autoPlaying.current = false; setBlocked(true) })
                    }
                } else {
                    setIdle(entry.ratio >= 0.5)
                    if (!v.paused && !manual.current) { autoPausing.current = true; v.pause() }
                }
            },
        }
        autoClips.set(v, entry)
        const io = new IntersectionObserver(([e]) => { entry.ratio = e.intersectionRatio; arbitrate() }, { threshold: [0, 0.25, 0.5, 0.75, 1] })
        io.observe(v)
        return () => { io.disconnect(); autoClips.delete(v); arbitrate() }
    }, [still])

    const play = (at) => {
        const v = ref.current
        if (!v) return
        if (typeof at === 'number') v.currentTime = at
        userPaused.current = false
        manual.current = true
        v.play()?.catch(() => {})
    }
    const onPlay = () => {
        if (!autoPlaying.current) manual.current = true
        autoPlaying.current = false
        userPaused.current = false
        setStarted(true)
        setIdle(false)
    }
    const onPause = () => {
        if (autoPausing.current) autoPausing.current = false
        else if (!ref.current?.ended) { userPaused.current = true; manual.current = false }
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
            <div ref={frameRef} className={`${styles.frame} ${styles.clipFrame} ${clip.dark ? styles.frameDark : ''} ${clip.split ? styles.clipSplit : ''}`} style={{ aspectRatio: `${clip.w} / ${clip.h}` }}>
                {/* Before the video in the DOM so Tab reaches Play first; it is positioned over the frame. */}
                {!started && (still || blocked || idle) && (
                    <button type="button" className={styles.clipPlay} onClick={() => play()}>
                        <span className={styles.clipPlayIcon} aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
                        </span>
                        Play<span className={styles.srOnly}>: {clip.name}</span>
                    </button>
                )}
                <video ref={ref} controls muted playsInline preload="none" loop={loop} poster={near ? media(clip.poster) : undefined}
                    width={clip.w} height={clip.h} aria-label={`${clip.name}. Silent screen recording.`} aria-describedby={captionId}
                    onPlay={onPlay} onPause={onPause} onEnded={onEnded} onTimeUpdate={onTime}>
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
    // Two-window recordings are very wide and use the full column; ordinary 16:9 clips are kept narrower.
    const wide = main.w / main.h > 2
    return (
        <div className={styles.clipBlock}>
            <h3 className={styles.subhead}>{set.title}</h3>
            {set.intro && <p className={`${styles.subLede} ${set.introNarrow ? styles.wideOnly : ''}`}>{set.intro}</p>}
            {set.introNarrow && <p className={`${styles.subLede} ${styles.narrowOnly}`}>{set.introNarrow}</p>}
            <div className={wide ? undefined : styles.visual}>
                {set.type === 'tabs' ? <ClipTabs set={set} id={`${id}-clips`} /> : <Clip clip={main} />}
            </div>
            {set.type !== 'tabs' && rest.length > 0 && <div className={styles.clipPair}>{rest.map((c) => <Clip key={c.src} clip={c} />)}</div>}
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

function Upgrades() {
    return (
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

function CrossLink({ link, goTo }) {
    return (
        <p className={styles.crossLink}>
            <span>{link.text}</span>
            <a href={`#/sci/${link.to}`} onClick={(e) => { e.preventDefault(); goTo(link.to) }}>
                {link.label} <Arrow />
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

const RUN_NOTE = 'From the run of November 30, 2026, for the weeks of November 16 and 23. Nothing here is invented; identifiers are hidden.'

function WeeklyVisuals({ w }) {
    return (
        <div className={styles.weeklyBlock}>
            <h3 className={styles.subhead}>One real run, shown</h3>
            <p className={styles.subLede}>{RUN_NOTE}</p>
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

const COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

// The full screenshots and clips for a part. They open with "More detail".
function Visuals({ s }) {
    if (s.id === 'agents') {
        return (
            <>
                <div className={styles.recordBlock}>
                    <h3 className={styles.subhead}>The record</h3>
                    <RecordChart />
                </div>
                <Upgrades />
            </>
        )
    }
    if (s.weekly) return <WeeklyVisuals w={s.weekly} />
    if (s.clips) return <Clips set={s.clips} id={s.id} />
    if (s.shots) return <div className={s.shots.options[0].w / s.shots.options[0].h > 2 ? undefined : styles.visual}><ShotSwitcher shots={s.shots} /></div>
    return null
}

// The one proof image a part keeps on screen while its detail is closed. Pressing it opens the detail.
const PROOF = {
    plan: { src: 'plan-filled.webp', text: 'See the study it pre-filled' },
    poster: { src: 'poster-forest.webp', text: 'See one poster in three color schemes' },
    weekly: { src: 'weekly-pair-move-a-study-after.webp', text: 'See one real run' },
    agents: { src: 'agents-batch.webp', text: 'See the record and one batch of fixes' },
}
function proofOf(s) {
    if (PROOF[s.id]) return { ...PROOF[s.id], clip: false }
    return { src: s.clips.items[0].poster, text: s.clips.title, clip: true }
}

// A part fits on about one screen: the lede, the diagram with three decisions, and one proof.
// "More detail" opens every step, the screenshots and clips, the journey and the rest.
function Part({ s, index, open, onToggle, goTo }) {
    const isAgents = s.id === 'agents'
    const detailId = `${s.id}-detail`
    const steps = s.diagram.steps.length
    const proof = proofOf(s)
    const detailRef = useRef(null)
    const showVisuals = useRef(false)
    // Opening from the proof image goes straight to the screenshots and clips.
    useEffect(() => {
        if (!open || !showVisuals.current) return
        showVisuals.current = false
        detailRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' })
        detailRef.current?.focus({ preventScroll: true })
    }, [open])
    return (
        <section id={s.id} className={styles.part} aria-labelledby={`${s.id}-title`}>
            <header className={styles.partHead}>
                <span className={styles.partNum} aria-hidden="true">{index + 1}</span>
                <div>
                    <h2 id={`${s.id}-title`} tabIndex={-1} className={styles.partTitle}>
                        <span className={styles.srOnly}>Part {index + 1}: </span>
                        {s.chapter && <span className={styles.chapter}>{s.chapter}<span className={styles.srOnly}>: </span></span>}
                        {s.title}
                    </h2>
                    <p className={styles.role}>{s.role}</p>
                </div>
                <div className={styles.lede}>
                    {s.lede.map((p) => <p key={p}>{p}</p>)}
                    <p className={styles.proofLine}>{s.proofLine}</p>
                    {s.why && (
                        <div className={styles.partWhy}>
                            <h3 className={styles.partWhyLabel}>The decision that mattered</h3>
                            <p>{s.why}</p>
                        </div>
                    )}
                </div>
            </header>

            {s.link && <CrossLink link={s.link} goTo={goTo} />}

            <div className={styles.howBlock}>
                <ArchFlow diagram={s.diagram} sectionId={s.id} decisions={s.decisions} open={open}>
                    <div className={styles.moreRow}>
                        {!open && (
                            <button type="button" className={styles.proofThumb} onClick={() => { showVisuals.current = true; onToggle() }}>
                                <span className={styles.proofImage}>
                                    <img src={media(proof.src)} alt="" width="168" height="105" loading="lazy" decoding="async" />
                                    {proof.clip && <span className={styles.proofPlay} aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>}
                                </span>
                                <span className={styles.proofText}><span className={styles.real}>{proof.clip ? 'Real screen · clip' : 'Real screen'}</span>{proof.text}</span>
                            </button>
                        )}
                        <button type="button" className={styles.moreButton} aria-expanded={open} aria-controls={detailId} onClick={onToggle}>
                            {open ? 'Less detail' : `More detail: all ${COUNT[steps] || steps} steps and the journey`}
                            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                    </div>
                </ArchFlow>
            </div>

            <div id={detailId} ref={detailRef} tabIndex={-1} className={styles.detail} hidden={!open}>
                {open && (
                    <>
                        <Visuals s={s} />
                        <Journey beats={s.journey} id={s.id} />

                        {s.rules && (
                            <div className={styles.tableBlock}>
                                <table className={styles.dataTable}>
                                    <caption>{s.rules.caption}</caption>
                                    <thead><tr><th scope="col">Editor</th><th scope="col">Rule</th><th scope="col">Why</th></tr></thead>
                                    <tbody>{s.rules.rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
                                </table>
                            </div>
                        )}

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

                        {s.proofMore && <p className={styles.alsoLine}>{s.proofMore}</p>}
                        {isAgents && <AgentsScreens />}
                        {isAgents && <Quotes />}

                        <button type="button" className={`${styles.moreButton} ${styles.lessButton}`} onClick={() => { onToggle(); jumpTo(s.id, true) }}>
                            Less detail
                            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m6 15 6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                    </>
                )}
            </div>
        </section>
    )
}

export default function SciPage() {
    const { part } = useParams()
    const navigate = useNavigate()
    const [openParts, setOpenParts] = useState(() => new Set())
    const firstRun = useRef(true)

    useEffect(() => {
        const previous = document.title
        document.title = 'SCI engineering · John Choi'
        return () => { document.title = previous }
    }, [])

    // Each part has its own address (#/sci/billing). Arriving on one jumps straight to it; plain #/sci starts at the top.
    useEffect(() => {
        const arriving = firstRun.current
        firstRun.current = false
        if (!part || !sections.some((s) => s.id === part)) {
            if (arriving) window.scrollTo({ top: 0, behavior: 'instant' })
            return undefined
        }
        const frame = requestAnimationFrame(() => jumpTo(part, arriving))
        return () => cancelAnimationFrame(frame)
    }, [part])

    const goTo = (id) => {
        if (part === id) jumpTo(id)
        else navigate(`/sci/${id}`)
    }
    const toggle = (id) => setOpenParts((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
    })
    const openAgents = () => {
        setOpenParts((prev) => new Set(prev).add('agents'))
        goTo('agents')
    }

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
                    <h1 className={styles.h1}>One of two engineers at SCI. I led six features, mostly by directing AI agents.</h1>
                    <p className={styles.heroCopy}>
                        SCI (Single Case Informatics) is a workspace for researchers who study one person at a time.{' '}
                        <strong>Watch the 2-minute tour, then see how I built it.</strong>
                    </p>
                </header>

                <ShowcaseVideo />

                <AgentsSummary onMore={openAgents} />

                <Intro goTo={goTo} />

                <div className={styles.engineering}>
                    {sections.map((s, i) => <Part key={s.id} s={s} index={i} open={openParts.has(s.id)} onToggle={() => toggle(s.id)} goTo={goTo} />)}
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
