import './App.css'
import ExperienceList from './components/experience'
import Footer from './components/footer'
import Header from './components/header'
import Hero from './components/hero'
import Resume from './components/resume'
import { isResumePath } from './routes'

function HomePage() {
  return (
    <>
      <Header />
      <article className="wrapper">
        <Hero />
        <ExperienceList />
      </article>
      <Footer />
    </>
  )
}

function ResumePage() {
  return (
    <div className="resume-page">
      <Header />
      <Resume />
      <Footer />
    </div>
  )
}

function App() {
  return isResumePath() ? <ResumePage /> : <HomePage />
}

export default App
