export type Ratio = '16:9' | '4:3' | '1:1' | '21:9' | '9:16'
export type Density = 1 | 2 | 3
export type Vertical = 'top' | 'middle' | 'bottom'
export type Horizontal = 'left' | 'center' | 'right'
export type Position = `${Vertical}-${Horizontal}`

export const RATIOS: Record<Ratio, { width: number; height: number }> = {
  '16:9': { width: 1920, height: 1080 },
  '4:3': { width: 1920, height: 1440 },
  '1:1': { width: 1920, height: 1920 },
  '21:9': { width: 2560, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
}

const PADDING = 100
// Squircle corners read smaller than round ones at the same radius, so the
// radius doubles, as --squircle-stretch does for the site's containers.
const RADIUS = 20 * 2
const BORDER_WIDTH = 1
const BORDER_COLOR = 'white'
const PLATE = 'rgba(255, 255, 255, 0.7)'
const FALLBACK_BACKDROP = '#d3d3d3'

// Five stacked shadows read as one soft lift. The first is fully transparent
// in the source design and stays so the layering matches it.
const SHADOWS = [
  { offsetY: 80, blur: 23, color: 'rgba(0, 0, 0, 0)' },
  { offsetY: 52, blur: 21, color: 'rgba(0, 0, 0, 0.01)' },
  { offsetY: 29, blur: 18, color: 'rgba(0, 0, 0, 0.05)' },
  { offsetY: 13, blur: 13, color: 'rgba(0, 0, 0, 0.09)' },
  { offsetY: 3, blur: 7, color: 'rgba(0, 0, 0, 0.1)' },
]

export type RenderOptions = {
  ratio: Ratio
  density: Density
  position: Position
}

export function outputSize({ ratio, density }: RenderOptions) {
  const base = RATIOS[ratio]
  return { width: base.width * density, height: base.height * density }
}

type Corners = { tl: number; tr: number; br: number; bl: number }

function corners(position: Position, radius: number): Corners {
  const [vertical, horizontal] = position.split('-') as [Vertical, Horizontal]
  if (vertical === 'middle' && horizontal === 'center') {
    return { tl: radius, tr: radius, br: radius, bl: radius }
  }
  // A corner on an edge the image is flush against stays square.
  const top = vertical === 'top'
  const bottom = vertical === 'bottom'
  const left = horizontal === 'left'
  const right = horizontal === 'right'
  return {
    tl: top || left ? 0 : radius,
    tr: top || right ? 0 : radius,
    br: bottom || right ? 0 : radius,
    bl: bottom || left ? 0 : radius,
  }
}

function tracePlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  { tl, tr, br, bl }: Corners
) {
  ctx.beginPath()
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + width - tr, y)
  squircleCorner(ctx, x + width - tr, y + tr, tr, -Math.PI / 2)
  ctx.lineTo(x + width, y + height - br)
  squircleCorner(ctx, x + width - br, y + height - br, br, 0)
  ctx.lineTo(x + bl, y + height)
  squircleCorner(ctx, x + bl, y + height - bl, bl, Math.PI / 2)
  ctx.lineTo(x, y + tl)
  squircleCorner(ctx, x + tl, y + tl, tl, Math.PI)
  ctx.closePath()
}

// The superellipse |x|^4 + |y|^4 = 1, the curve CSS `corner-shape: squircle`
// draws, traced as a quarter turn from `start` around the corner's centre.
function squircleCorner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  start: number
) {
  if (!radius) return
  const steps = 48
  for (let i = 1; i <= steps; i++) {
    const angle = start + (i / steps) * (Math.PI / 2)
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    ctx.lineTo(
      cx + radius * Math.sign(cos) * Math.sqrt(Math.abs(cos)),
      cy + radius * Math.sign(sin) * Math.sqrt(Math.abs(sin))
    )
  }
}

function placement(
  image: { width: number; height: number },
  canvas: { width: number; height: number },
  position: Position,
  padding: number
) {
  const ratio = image.width / image.height

  if (position === 'middle-center') {
    const maxWidth = canvas.width - padding * 2
    const maxHeight = canvas.height - padding * 2
    const width = ratio > maxWidth / maxHeight ? maxWidth : maxHeight * ratio
    const height = width / ratio
    return {
      x: (canvas.width - width) / 2,
      y: (canvas.height - height) / 2,
      width,
      height,
    }
  }

  // Anchored images run larger and bleed off the edge they sit on.
  let height = canvas.height * 0.85
  let width = height * ratio
  if (width < canvas.width * 0.7) {
    width = canvas.width * 0.8
    height = width / ratio
  }

  const [vertical, horizontal] = position.split('-') as [Vertical, Horizontal]
  const x =
    horizontal === 'left'
      ? 0
      : horizontal === 'right'
        ? canvas.width - width
        : (canvas.width - width) / 2
  const y =
    vertical === 'top'
      ? 0
      : vertical === 'bottom'
        ? canvas.height - height
        : (canvas.height - height) / 2
  return { x, y, width, height }
}

export function renderProductImage(
  canvas: HTMLCanvasElement,
  image: CanvasImageSource & { width: number; height: number },
  backdrop: CanvasImageSource | null,
  options: RenderOptions
) {
  const { density, position } = options
  const size = outputSize(options)
  canvas.width = size.width
  canvas.height = size.height

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0, size.width, size.height)
  } else {
    ctx.fillStyle = FALLBACK_BACKDROP
    ctx.fillRect(0, 0, size.width, size.height)
  }

  const box = placement(image, size, position, PADDING * density)
  const shape = corners(position, RADIUS * density)

  const plate = document.createElement('canvas')
  plate.width = box.width
  plate.height = box.height
  const plateCtx = plate.getContext('2d')
  if (!plateCtx) return
  plateCtx.imageSmoothingEnabled = true
  plateCtx.imageSmoothingQuality = 'high'
  tracePlate(plateCtx, 0, 0, box.width, box.height, shape)
  plateCtx.fillStyle = PLATE
  plateCtx.fill()
  plateCtx.clip()
  plateCtx.drawImage(image, 0, 0, box.width, box.height)

  for (const shadow of SHADOWS) {
    ctx.save()
    ctx.shadowColor = shadow.color
    ctx.shadowBlur = shadow.blur * density
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = shadow.offsetY * density
    ctx.drawImage(plate, box.x, box.y)
    ctx.restore()
  }
  ctx.drawImage(plate, box.x, box.y)

  ctx.save()
  ctx.strokeStyle = BORDER_COLOR
  ctx.lineWidth = BORDER_WIDTH * density
  tracePlate(ctx, box.x, box.y, box.width, box.height, shape)
  ctx.stroke()
  ctx.restore()
}
