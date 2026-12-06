import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
} from 'react'
import MarkerButton from '../../components/marker-button'
import {
  RATIOS,
  outputSize,
  renderProductImage,
  type Density,
  type Position,
  type Ratio,
} from './render'

const BACKDROP_SRC = '/experiments/product-image-generator/backdrop.png'

const DEFAULTS = {
  ratio: '16:9' as Ratio,
  density: 2 as Density,
  position: 'middle-center' as Position,
}

const RATIO_OPTIONS = Object.keys(RATIOS) as Ratio[]
const DENSITY_OPTIONS: Density[] = [1, 2, 3]

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'top-left', label: 'Top left' },
  { value: 'top-center', label: 'Top' },
  { value: 'top-right', label: 'Top right' },
  { value: 'middle-left', label: 'Left' },
  { value: 'middle-center', label: 'Centered with padding' },
  { value: 'middle-right', label: 'Right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-center', label: 'Bottom' },
  { value: 'bottom-right', label: 'Bottom right' },
]

type Loaded = { image: HTMLImageElement; name: string }

function firstImage(files: FileList | null | undefined) {
  if (!files) return null
  return Array.from(files).find((file) => file.type.startsWith('image/')) ?? null
}

export function ProductImageGenerator() {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [backdrop, setBackdrop] = useState<HTMLImageElement | null>(null)
  const [ratio, setRatio] = useState<Ratio>(DEFAULTS.ratio)
  const [density, setDensity] = useState<Density>(DEFAULTS.density)
  const [position, setPosition] = useState<Position>(DEFAULTS.position)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const chooseRef = useRef<HTMLButtonElement>(null)
  const hintId = useId()
  const size = outputSize({ ratio, density, position })

  useEffect(() => {
    const image = new Image()
    image.onload = () => setBackdrop(image)
    image.src = BACKDROP_SRC
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !loaded) return
    renderProductImage(canvas, loaded.image, backdrop, {
      ratio,
      density,
      position,
    })
  }, [loaded, backdrop, ratio, density, position])

  function load(file: File | null) {
    if (!file) {
      setStatus('That file is not an image. Try a PNG, JPEG, or WebP.')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      setLoaded({ image, name: file.name || 'Pasted image' })
      setStatus(`Framed ${file.name || 'the pasted image'}.`)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setStatus('That image could not be read.')
    }
    image.src = url
  }

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const file = firstImage(event.clipboardData?.files)
      if (!file) return
      event.preventDefault()
      load(file)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setDragging(true)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    load(firstImage(event.dataTransfer.files))
  }

  function download() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `product-image-${Date.now()}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      setStatus(`Downloaded a ${size.width} by ${size.height} PNG.`)
    }, 'image/png')
  }

  function reset() {
    if (inputRef.current) inputRef.current.value = ''
    setLoaded(null)
    setRatio(DEFAULTS.ratio)
    setDensity(DEFAULTS.density)
    setPosition(DEFAULTS.position)
    setStatus('Cleared the image and restored the defaults.')
    requestAnimationFrame(() => chooseRef.current?.focus())
  }

  const [ratioWidth, ratioHeight] = ratio.split(':')

  return (
    <div
      className={ratio === '9:16' ? 'pig is-portrait' : 'pig'}
      style={
        {
          '--pig-ratio': Number(ratioWidth) / Number(ratioHeight),
        } as CSSProperties
      }
    >
      <div
        className={[
          'pig-stage',
          loaded ? 'has-image' : '',
          dragging ? 'is-dragging' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ aspectRatio: `${ratioWidth} / ${ratioHeight}` }}
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <canvas
          ref={canvasRef}
          className="pig-canvas"
          role="img"
          aria-label={
            loaded
              ? `${loaded.name}, framed on the backdrop at ${ratio}`
              : 'Empty backdrop'
          }
          hidden={!loaded}
        />
        {loaded ? null : (
          <div className="pig-empty">
            <MarkerButton
              ref={chooseRef}
              className="pig-choose"
              aria-describedby={hintId}
              onClick={() => inputRef.current?.click()}
            >
              <span className="stack-name">Choose an image</span>
            </MarkerButton>
            <p id={hintId} className="pig-hint">
              or drop or paste one here
            </p>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="pig-file"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => load(firstImage(event.target.files))}
        />
      </div>

      <div className="pig-settings">
        <fieldset className="pig-field">
          <legend className="pig-legend">Ratio</legend>
          <div className="pig-choices">
            {RATIO_OPTIONS.map((option) => (
              <label className="shortcut-choice" key={option}>
                <input
                  type="radio"
                  name="pig-ratio"
                  value={option}
                  checked={ratio === option}
                  onChange={() => setRatio(option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="pig-field">
          <legend className="pig-legend">Density</legend>
          <div className="pig-choices">
            {DENSITY_OPTIONS.map((option) => (
              <label className="shortcut-choice" key={option}>
                <input
                  type="radio"
                  name="pig-density"
                  value={option}
                  checked={density === option}
                  onChange={() => setDensity(option)}
                />
                <span>{option}×</span>
              </label>
            ))}
            <span className="pig-size">
              {size.width} × {size.height}
            </span>
          </div>
        </fieldset>

        <fieldset className="pig-field">
          <legend className="pig-legend">Position</legend>
          <div className="pig-position">
            <div className="pig-grid">
              {POSITIONS.map((option) => (
                <input
                  key={option.value}
                  type="radio"
                  name="pig-position"
                  className="pig-cell"
                  value={option.value}
                  aria-label={option.label}
                  title={option.label}
                  checked={position === option.value}
                  onChange={() => setPosition(option.value)}
                />
              ))}
            </div>
            <span className="pig-position-name" aria-hidden="true">
              {POSITIONS.find((option) => option.value === position)?.label}
            </span>
          </div>
        </fieldset>
      </div>

      <div className="pig-actions">
        {loaded ? (
          <>
            <MarkerButton onClick={download}>
              <span className="stack-name">Download PNG</span>
            </MarkerButton>
            <MarkerButton onClick={() => inputRef.current?.click()}>
              Replace image
            </MarkerButton>
            <MarkerButton onClick={reset}>Reset</MarkerButton>
          </>
        ) : null}
      </div>
      <p className="pig-status" role="status">
        {status}
      </p>
    </div>
  )
}
