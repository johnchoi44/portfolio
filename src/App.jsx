import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import styles from './App.module.css'
import Hero from './components/Hero/Hero.jsx'
import About from './components/About/About.jsx'
import Experience from './components/Experience/Experience.jsx'
import Projects from './components/Projects/Projects.jsx'
import PopUp from './components/Projects/PopUp.jsx'

function App() {
  const [selectedProject, setSelectedProject] = useState(null)
  const [resumeDemoRequest, setResumeDemoRequest] = useState(0)
  const location = useLocation()

  // Links from other pages can ask for a section, e.g. "All work" on the SCI page opens at Selected work.
  // The sections above load their content after the page opens, so keep the section in place while the page
  // settles (up to 2 seconds), and stop as soon as the visitor scrolls themselves.
  useEffect(() => {
    const id = location.state?.section
    if (!id || typeof ResizeObserver === 'undefined') return undefined
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    const frame = requestAnimationFrame(go)
    const ro = new ResizeObserver(go)
    ro.observe(document.body)
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown']
    const stop = () => {
      ro.disconnect()
      events.forEach((e) => window.removeEventListener(e, stop))
    }
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    const timer = setTimeout(stop, 2000)
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); stop() }
  }, [location.state])

  const showResumeDemo = () => {
    setSelectedProject(null)
    setResumeDemoRequest((request) => request + 1)
  }

  return (
    <div className={styles.App}>
      <Hero onOpenProject={setSelectedProject} resumeDemoRequest={resumeDemoRequest} />
      <div className={styles.refined}>
        <About />
        <Experience />
        <Projects setSelectedProject={setSelectedProject} />
        {selectedProject && (
          <PopUp key={selectedProject.title} project={selectedProject} onClose={() => setSelectedProject(null)}
            onViewDemo={selectedProject.title === 'Resume Generator' ? showResumeDemo : undefined} />
        )}
      </div>
    </div>
  )
}

export default App
