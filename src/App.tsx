import { useEffect } from 'react'
import './App.css'
import Elsewhere from './components/elsewhere'
import ExperienceList from './components/experience'
import Footer from './components/footer'
import Hero from './components/hero'
import Resume from './components/resume'
import SoftwareList from './components/software'
import WritingList from './components/writing'
import { armHoverSound } from './helpers/hover-sound'
import { staggerEntrance } from './helpers/stagger-entrance'
import { isResumePath } from './routes'

function HomePage() {
  useEffect(() => {
    armHoverSound()
  }, [])

  return (
    <div className="page" ref={staggerEntrance}>
      <main>
        <Hero />
        <div className="stack">
          <ExperienceList />
          <SoftwareList />
          <WritingList />
          <Elsewhere />
        </div>
      </main>
      <Footer />
    </div>
  )
}

function ResumePage() {
  return (
    <div className="resume-page">
      <Resume />
      <Footer />
    </div>
  )
}

function App() {
  return isResumePath() ? <ResumePage /> : <HomePage />
}

export default App
