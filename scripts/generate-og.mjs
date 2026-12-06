import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { PAPER, cardSvg } from './og-cards.mjs'
import { OG_HEIGHT, OG_WIDTH, socialPages } from './og-pages.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'public/og')

// Rendered at 2× and downsampled, so the large mark's curves stay clean.
export function rasterize(svg) {
  return sharp(Buffer.from(svg), { density: 144 })
    .resize(OG_WIDTH, OG_HEIGHT, { kernel: 'lanczos3' })
    .flatten({ background: PAPER })
}

export async function generateOgImages() {
  await fs.mkdir(outDir, { recursive: true })
  const pages = socialPages()
  await Promise.all(
    pages.all.map((entry) =>
      rasterize(cardSvg(entry))
        .png({ compressionLevel: 9 })
        .toFile(path.join(outDir, `${entry.id}.png`))
    )
  )
  console.log(`Open Graph images written to public/og/ (${pages.all.length}).`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  generateOgImages().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
