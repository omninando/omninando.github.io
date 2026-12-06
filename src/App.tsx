import { useEffect } from 'react'
import './App.css'
import Elsewhere from './components/elsewhere'
import ExperimentsList, {
  ExperimentPage,
  ExperimentsIndex,
} from './components/experiments'
import ExperienceList from './components/experience'
import Footer from './components/footer'
import Hero from './components/hero'
import Resume from './components/resume'
import SoftwareList from './components/software'
import WritingList, { WritingIndex } from './components/writing'
import NotFoundPage from './components/not-found'
import { WritingPostPage } from './components/writing-post'
import { armHoverSound } from './helpers/hover-sound'
import { staggerEntrance } from './helpers/stagger-entrance'
import { getExperiment } from './experiments/experiments'
import {
  experimentsRoute,
  isKnownPath,
  isResumePath,
  writingRoute,
} from './routes'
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
          <WritingList />
          <SoftwareList />
          <ExperimentsList />
          <Elsewhere />
        </div>
      </main>
      <Footer />
    </div>
  )
}

function WritingRoute({ pathname }: { pathname?: string }) {
  const route = writingRoute(pathname)
  const post = route?.slug ? getPost(route.slug) : undefined

  useEffect(() => {
    armHoverSound()
  }, [])

  useEffect(() => {
    const previous = document.title
    if (!route?.slug) document.title = 'Writing — Fernando Coelho'
    return () => {
      document.title = previous
    }
  }, [route?.slug])

  const page =
    route?.slug && post ? <WritingPostPage post={post} /> : <WritingIndex />

  return (
    <div className="page">
      <main>{page}</main>
    </div>
  )
}

function ExperimentsRoute({ pathname }: { pathname?: string }) {
  const route = experimentsRoute(pathname)
  const experiment = route?.slug ? getExperiment(route.slug) : undefined

  useEffect(() => {
    armHoverSound()
  }, [])

  useEffect(() => {
    const previous = document.title
    if (!route?.slug) document.title = 'Experiments — Fernando Coelho'
    return () => {
      document.title = previous
    }
  }, [route?.slug])

  return (
    <div className="page">
      <main>
        {experiment ? (
          <ExperimentPage experiment={experiment} />
        ) : (
          <ExperimentsIndex />
        )}
      </main>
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

function App({ pathname }: { pathname?: string }) {
  if (!isKnownPath(pathname)) return <NotFoundPage />
  if (isResumePath(pathname)) return <ResumePage />
  if (writingRoute(pathname)) return <WritingRoute pathname={pathname} />
  if (experimentsRoute(pathname))
    return <ExperimentsRoute pathname={pathname} />
  return <HomePage />
}

export default App
