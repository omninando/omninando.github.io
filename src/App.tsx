import { useEffect } from 'react'
import './App.css'
import ExperienceList from './components/experience'
import Footer from './components/footer'
import Hero from './components/hero'
import Resume from './components/resume'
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
        <ExperienceList />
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
