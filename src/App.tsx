import { useEffect } from 'react'
import './App.css'
import Elsewhere from './components/elsewhere'
import ExperienceList from './components/experience'
import Footer from './components/footer'
import Hero from './components/hero'
import Resume from './components/resume'
import SoftwareList from './components/software'
import WritingList, { WritingIndex } from './components/writing'
import { WritingMissing, WritingPostPage } from './components/writing-post'
import { armHoverSound } from './helpers/hover-sound'
import { staggerEntrance } from './helpers/stagger-entrance'
import { isResumePath, writingRoute } from './routes'
import { getPost } from './writing/posts'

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

function WritingRoute() {
  const route = writingRoute()
  const post = route?.slug ? getPost(route.slug) : undefined

  useEffect(() => {
    armHoverSound()
  }, [])

  useEffect(() => {
    const previous = document.title
    if (!route?.slug) {
      document.title = 'Writing — Fernando Coelho'
    } else if (!post) {
      document.title = 'Not found — Fernando Coelho'
    }
    return () => {
      document.title = previous
    }
  }, [post, route?.slug])

  let page
  if (!route?.slug) {
    page = <WritingIndex />
  } else if (post) {
    page = <WritingPostPage post={post} />
  } else {
    page = <WritingMissing />
  }

  return (
    <div className="page">
      <main>{page}</main>
    </div>
  )
}

function ResumePage() {
  useEffect(() => {
    armHoverSound()
  }, [])

  return (
    <div className="resume-page" ref={staggerEntrance}>
      <Resume />
    </div>
  )
}

function App() {
  if (isResumePath()) return <ResumePage />
  if (writingRoute()) return <WritingRoute />
  return <HomePage />
}

export default App
