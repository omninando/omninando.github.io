export type Experiment = {
  slug: string
  title: string
  note: string
  date: string
  dateLabel: string
  sourceUrl: string
}

export const experiments: Experiment[] = [
  {
    slug: 'product-image-generator',
    title: 'Product image generator',
    note: 'framed screenshots for listings and slides',
    date: '2026-12-06',
    dateLabel: 'December 2026',
    sourceUrl: 'https://github.com/omninando/product-image-generator',
  },
]

export function getExperiment(slug: string) {
  return experiments.find((experiment) => experiment.slug === slug)
}
