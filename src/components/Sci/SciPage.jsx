import { Fragment, useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ArchFlow from './ArchFlow.jsx'
import RecordChart from './RecordChart.jsx'
import { media, record, sections, upgrades } from './sciContent'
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

// Where each feature starts in the tour, taken from the narration's captions. Numbers match the parts below.
const TOUR = [
    { id: 'plan', label: 'Plan the study', t: 11.5 },
    { id: 'coedit', label: 'Write it together', t: 26 },
    { id: 'figures', label: 'Make the figures', t: 44.3 },
    { id: 'poster', label: 'Present it', t: 65.9 },
    { id: 'billing', label: 'Share it and pay', t: 82.9 },
    { id: 'help', label: 'Get help', t: 95.9 },
    { id: 'weekly', label: 'The weekly run', t: 114.4 },
]

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

// One play button. On wide screens it sits under the headline on the video; on phones, on the video itself.
// Only one of the two is ever displayed, so there is one play button for keyboards and screen readers too.
function PlayPill({ length, onPlay, className }) {
    return (
        <button type="button" className={`${styles.playPill} ${className}`} onClick={onPlay}>
            <span className={styles.playIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
            </span>
            <span className={styles.playText}>Play the tour <span className={styles.playSub}>{clock(length)} · with sound</span></span>
        </button>
    )
}

const quietMedia = () => reducedMotion() || (typeof navigator !== 'undefined' && navigator.connection?.saveData)

// The tour, with the headline on it. Before it starts, a silent 15-second loop of the product plays under one big play button, and there are
// no player controls. Once it plays, scrolling it out of view moves it into a small corner player so it keeps going.
// The chapters under it jump to a feature. When it ends, it hands the visitor to the parts below.
function ShowcaseVideo({ onBuilt }) {
    const slotRef = useRef(null)
    const videoRef = useRef(null)
    const previewRef = useRef(null)
    const endRef = useRef(null)
    const dismissed = useRef(false)
    const [started, setStarted] = useState(false)
    const [ended, setEnded] = useState(false)
    const [mini, setMini] = useState(false)
    const [previewReady, setPreviewReady] = useState(false)
    const [now, setNow] = useState(0)
    const [length, setLength] = useState(144)
    const [transcript, setTranscript] = useState(null)
    const [showPreview] = useState(() => !quietMedia())

    useEffect(() => {
        let alive = true
        fetch(media('sci-showcase.vtt'))
            .then((r) => (r.ok ? r.text() : Promise.reject()))
            .then((t) => { if (alive) setTranscript(parseVtt(t)) })
            .catch(() => { if (alive) setTranscript([]) })
        return () => { alive = false }
    }, [])

    // In view: the preview loops and the player sits in the page. Out of view: the preview pauses, and a playing
    // tour moves to the corner.
    useEffect(() => {
        const slot = slotRef.current
        if (!slot || typeof IntersectionObserver === 'undefined') return undefined
        const io = new IntersectionObserver(([e]) => {
            const visible = e.intersectionRatio >= 0.35
            const p = previewRef.current
            if (p) { if (visible) p.play()?.catch(() => {}); else p.pause() }
            const v = videoRef.current
            if (visible) setMini(false)
            else if (v && !v.paused && !v.ended && !dismissed.current) setMini(true)
        }, { threshold: [0, 0.35] })
        io.observe(slot)
        return () => io.disconnect()
    }, [])

    const playFrom = (t) => {
        const v = videoRef.current
        if (!v) return
        if (t != null) v.currentTime = t
        setEnded(false)
        v.play()?.catch(() => {})
        v.focus({ preventScroll: true })
        // Bring the whole player into view for the first play, so the controls are not cut off.
        const r = slotRef.current?.getBoundingClientRect()
        if (!started && r && (r.top < 0 || r.bottom > window.innerHeight)) {
            slotRef.current.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'center' })
        }
    }

    const onEnded = () => {
        const hadFocus = slotRef.current?.contains(document.activeElement)
        setEnded(true)
        setMini(false)
        if (hadFocus) requestAnimationFrame(() => endRef.current?.focus({ preventScroll: true }))
    }

    const closeMini = () => {
        dismissed.current = true
        videoRef.current?.pause()
        setMini(false)
    }

    const backToVideo = () => {
        setMini(false)
        slotRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'center' })
    }

    const current = started ? TOUR.reduce((k, c, j) => (now >= c.t ? j : k), -1) : -1

    return (
        <figure className={`${styles.video} ${started ? styles.isStarted : ''}`}>
            {/* Before the tour starts, the headline sits on the silent preview (on phones, above it).
                It stays in the page for screen readers after it fades out. */}
            <header className={styles.intro}>
                <Headline />
                <p className={styles.heroCopy} style={{ '--i': 11 }}>One of two engineers on a workspace for researchers who study one person at a time.</p>
                {!started && <PlayPill length={length} onPlay={() => playFrom()} className={styles.introPlay} />}
            </header>
            <div ref={slotRef} className={styles.playerSlot}>
                <div className={`${styles.player} ${mini ? styles.mini : ''}`}>
                    {/* Captions are burned into the video, so there is no caption track to switch on a second time.
                        The same text is below as a transcript. */}
                    <video ref={videoRef} controls={started && !ended} preload="metadata" playsInline poster={media('sci-showcase-poster-ui.jpg')}
                        width="1920" height="1080" tabIndex={started ? 0 : -1}
                        onPlay={() => { setStarted(true); setEnded(false); dismissed.current = false }}
                        onEnded={onEnded}
                        onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
                        onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) setLength(e.currentTarget.duration) }}
                        aria-label="SCI tour video, narrated, with captions">
                        <source src={media('sci-showcase.mp4')} type="video/mp4" />
                        Your browser cannot play this video. The transcript is below.
                    </video>
                    {!started && showPreview && (
                        <video ref={previewRef} className={`${styles.preview} ${previewReady ? styles.previewOn : ''}`}
                            src={media('sci-showcase-preview.mp4')} muted autoPlay loop playsInline preload="auto"
                            aria-hidden="true" tabIndex={-1} onPlaying={() => setPreviewReady(true)} />
                    )}
                    {!started && (
                        <>
                            {/* The whole poster plays the tour on click; the pill is the keyboard and screen-reader button. */}
                            <div className={styles.cover} onClick={() => playFrom()} aria-hidden="true" />
                            <PlayPill length={length} onPlay={() => playFrom()} className={styles.coverPlay} />
                        </>
                    )}
                    {ended && (
                        <div className={styles.endScreen}>
                            <p className={styles.endTitle}>That’s the tour.</p>
                            <p className={styles.endText}>Each feature has a part below: the problem, the design and the reasons behind it.</p>
                            <div className={styles.endActions}>
                                <button ref={endRef} type="button" className={styles.endPrimary} onClick={onBuilt}>
                                    See how I built each part <Arrow down />
                                </button>
                                <button type="button" className={styles.endSecondary} onClick={() => playFrom(0)}>Watch again</button>
                            </div>
                        </div>
                    )}
                    {mini && (
                        <div className={styles.miniBar}>
                            <button type="button" className={styles.miniButton} onClick={backToVideo} aria-label="Back to the full-size video">
                                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            </button>
                            <button type="button" className={styles.miniButton} onClick={closeMini} aria-label="Stop the video and close the small player">
                                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <figcaption className={styles.videoCaption}>
                <nav aria-label="Tour chapters">
                    <ol className={styles.tour}>
                        {TOUR.map((c, j) => (
                            <li key={c.id}>
                                <button type="button" aria-current={j === current ? 'true' : undefined} onClick={() => playFrom(c.t)}
                                    aria-label={`${c.label}, starts at ${clock(c.t)}`}>
                                    <span className={styles.tourNum} aria-hidden="true">{j + 1}</span>
                                    {c.label}
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>
                <div className={styles.captionRow}>
                    <details className={styles.transcript}>
                        <summary>Read the transcript</summary>
                        {transcript == null && <p>Loading…</p>}
                        {transcript?.length === 0 && <p>The transcript could not be loaded.</p>}
                        {transcript?.length > 0 && <p>{transcript.join(' ')}</p>}
                    </details>
                    <a className={styles.builtLink} href="#/sci" onClick={(e) => { e.preventDefault(); onBuilt() }}>
                        How I built it <Arrow down />
                    </a>
                </div>
            </figcaption>
        </figure>
    )
}

// The headline arrives one word at a time, each sharpening out of a blur; "AI agents" settles into the accent colour.
const HEADLINE = 'I led six features at SCI, mostly by directing AI agents.'
function Headline() {
    const words = HEADLINE.split(' ')
    return (
        <h1 className={styles.h1}>
            {words.map((w, i) => (
                <Fragment key={i}>
                    <span className={`${styles.word} ${i >= words.length - 2 ? styles.wordAccent : ''}`} style={{ '--i': i }}>{w}</span>
                    {i < words.length - 1 && ' '}
                </Fragment>
            ))}
        </h1>
    )
}

// The agents story in one claim, straight after the video. The numbers and the detail are in part 8.
function AgentsSummary({ onMore }) {
    return (
        <section className={styles.agentsSum} aria-labelledby="agents-sum-title">
            <h2 id="agents-sum-title" className={styles.sumTitle}>Most of my commits are written by agents I direct.</h2>
            <p className={styles.sumText}>Agents do the work, code enforces the rules, a person approves. I build the checks their work has to pass.</p>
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
function Clip({ clip, loop = true, oneWindow = false, onEnded, onProgress }) {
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
            <div ref={frameRef} className={`${styles.frame} ${styles.clipFrame} ${clip.dark ? styles.frameDark : ''} ${clip.split ? (oneWindow ? styles.clipOne : styles.clipSplit) : ''}`} style={{ aspectRatio: `${clip.w} / ${clip.h}` }}>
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
function ClipTabs({ set, id, oneWindow }) {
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
                <Clip key={clip.src} clip={clip} loop={!handOver} oneWindow={oneWindow} onEnded={next} onProgress={setProgress} />
            </div>
        </div>
    )
}

// `demo` is the version shown beside the diagram while a part is closed: the first clip only (or the tabs), and for
// two-window recordings just the left window, so it stays readable in a narrow column.
function Clips({ set, id, demo = false }) {
    const [main, ...rest] = set.items
    // Two-window recordings are very wide and use the full column; ordinary 16:9 clips are kept narrower.
    const wide = main.w / main.h > 2
    const oneWindow = demo && wide
    return (
        <div className={styles.clipBlock}>
            <h3 className={styles.subhead}>{set.title}</h3>
            {set.intro && !oneWindow && <p className={`${styles.subLede} ${set.introNarrow ? styles.wideOnly : ''}`}>{set.intro}</p>}
            {set.introNarrow && <p className={`${styles.subLede} ${oneWindow ? '' : styles.narrowOnly}`}>{set.introNarrow}</p>}
            <div className={wide || demo ? undefined : styles.visual}>
                {set.type === 'tabs' ? <ClipTabs set={set} id={`${id}-clips`} oneWindow={oneWindow} /> : <Clip clip={main} />}
            </div>
            {set.type !== 'tabs' && !demo && rest.length > 0 && <div className={styles.clipPair}>{rest.map((c) => <Clip key={c.src} clip={c} />)}</div>}
            {!demo && set.note && <p className={styles.clipNote}>{set.note}</p>}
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

// One merged batch from the loop.
function BatchShot() {
    return (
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
            <BatchShot />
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

// Closed, the weekly part shows one thing from the run: a screenshot it retook.
function WeeklyOne({ w }) {
    return (
        <div className={styles.weeklyBlock}>
            <h3 className={styles.subhead}>One real run: a screenshot it retook</h3>
            <p className={styles.subLede}>{RUN_NOTE}</p>
            <Compare pairs={w.pairs} />
        </div>
    )
}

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

function Record() {
    return (
        <div className={styles.recordBlock}>
            <h3 className={styles.subhead}>The record</h3>
            <RecordChart />
        </div>
    )
}

// The demo shown beside the architecture diagram while a part is closed: one clip, screenshot or chart.
function Demo({ s }) {
    if (s.id === 'agents') return <Record />
    if (s.weekly) return <WeeklyOne w={s.weekly} />
    if (s.clips) return <Clips set={s.clips} id={s.id} demo />
    if (s.shots) return <ShotSwitcher shots={s.shots} />
    return null
}

// The full screenshots and clips for a part. They open with "More detail".
function Visuals({ s }) {
    if (s.id === 'agents') return <><Record /><Upgrades /></>
    if (s.weekly) return <WeeklyVisuals w={s.weekly} />
    if (s.clips) return <Clips set={s.clips} id={s.id} />
    if (s.shots) return <div className={s.shots.options[0].w / s.shots.options[0].h > 2 ? undefined : styles.visual}><ShotSwitcher shots={s.shots} /></div>
    return null
}

// Closed, a part shows the problem, the solution, the architecture diagram and one demo.
// "More detail" opens every step beside the diagram, all the screenshots and clips, the journey and the rest.
function Part({ s, index, open, onToggle, goTo }) {
    const isAgents = s.id === 'agents'
    const detailId = `${s.id}-detail`
    const steps = s.diagram.steps.length
    const more = (
        <button type="button" className={styles.moreButton} aria-expanded={open} aria-controls={detailId} onClick={onToggle}>
            {open ? 'Less detail' : `More detail: all ${COUNT[steps] || steps} steps and the journey`}
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
    )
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
                    <h3 className={styles.ledeLabel}>The problem</h3>
                    <p>{s.problem}</p>
                    <h3 className={styles.ledeLabel}>The solution</h3>
                    {s.solution.map((p) => <p key={p}>{p}</p>)}
                </div>
            </header>

            {s.link && <CrossLink link={s.link} goTo={goTo} />}

            {open ? (
                <div className={styles.howBlock}>
                    <ArchFlow diagram={s.diagram} sectionId={s.id} open>
                        <div className={styles.moreRow}>{more}</div>
                    </ArchFlow>
                </div>
            ) : (
                <>
                    <div className={`${styles.showRow} ${s.diagram.width ? styles.showRowWide : ''}`}>
                        <ArchFlow diagram={s.diagram} sectionId={s.id} />
                        <div className={styles.demo}><Demo s={s} /></div>
                    </div>
                    <div className={styles.moreRowClosed}>{more}</div>
                </>
            )}

            <div id={detailId} className={styles.detail} hidden={!open}>
                {open && (
                    <>
                        {s.why && (
                            <div className={styles.partWhy}>
                                <h3 className={styles.partWhyLabel}>The decision that mattered</h3>
                                <p>{s.why}</p>
                            </div>
                        )}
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
                <Link to="/" className={styles.wordmark}>John Choi</Link>
                <Link to="/" state={{ section: 'projects' }} className={styles.allWork}>All work</Link>
            </nav>

            <main>
                <ShowcaseVideo onBuilt={() => jumpTo('engineering-title')} />

                <AgentsSummary onMore={openAgents} />

                <Intro goTo={goTo} />

                <div className={styles.engineering}>
                    {sections.map((s, i) => <Part key={s.id} s={s} index={i} open={openParts.has(s.id)} onToggle={() => toggle(s.id)} goTo={goTo} />)}
                </div>
            </main>
        </div>
    )
}
