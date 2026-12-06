import { useEffect, type ReactNode } from 'react'
import HomeLink from './home-link'
import MarkerLink from './marker-link'
import { StackSection } from './stack-section'
import ThemeToggle from './theme-toggle'
import { experiments, type Experiment } from '../experiments/experiments'
import { ProductImageGenerator } from '../experiments/product-image/product-image-generator'

function ExperimentItems() {
  return (
    <ul className="writing-list stack-list" aria-label="Experiments">
      {experiments.map((experiment) => (
        <li key={experiment.slug}>
          <div className="stack-line">
            <MarkerLink href={`/experiments/${experiment.slug}/`}>
              <span className="stack-name">{experiment.title}</span>
              <span className="stack-note">, {experiment.note}</span>
            </MarkerLink>
          </div>
        </li>
      ))}
    </ul>
  )
}

const ExperimentsList = () => {
  return (
    <StackSection id="experiments-label" title="Experiments" href="/experiments/">
      <ExperimentItems />
    </StackSection>
  )
}

export function ExperimentsIndex() {
  return (
    <>
      <div className="intro-heading">
        <p className="writing-back">
          <HomeLink />
        </p>
        <ThemeToggle />
      </div>
      <section aria-labelledby="experiments-page-label">
        <h1 id="experiments-page-label" className="writing-page-title">
          Experiments
        </h1>
        <ExperimentItems />
      </section>
    </>
  )
}

const bodies: Record<string, () => ReactNode> = {
  'product-image-generator': () => (
    <>
      <p className="experiment-intro">
        Drop in a screenshot and it comes back framed on a soft backdrop, with
        layered shadows and a thin white edge, ready for a product listing or a
        slide. Everything happens in your browser. The image never leaves it.
      </p>
      <ProductImageGenerator />
    </>
  ),
}

export function ExperimentPage({ experiment }: { experiment: Experiment }) {
  useEffect(() => {
    const previous = document.title
    document.title = `${experiment.title} — Fernando Coelho`
    return () => {
      document.title = previous
    }
  }, [experiment.title])

  const Body = bodies[experiment.slug]

  return (
    <article className="writing-post experiment">
      <div className="intro-heading">
        <p className="writing-back">
          <HomeLink />
        </p>
        <ThemeToggle />
      </div>
      <h1>{experiment.title}</h1>
      <p className="writing-meta">
        <MarkerLink href="/experiments/">Experiments</MarkerLink>
        <span aria-hidden="true"> · </span>
        <time dateTime={experiment.date}>{experiment.dateLabel}</time>
        <span aria-hidden="true"> · </span>
        <MarkerLink href={experiment.sourceUrl} target="_blank" rel="noreferrer">
          Source
        </MarkerLink>
      </p>
      {Body ? <Body /> : null}
    </article>
  )
}

export default ExperimentsList
