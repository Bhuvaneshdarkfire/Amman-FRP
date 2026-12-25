import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react'
import { productColors, modelMode, modelNames, type ModelMode } from './modelConfig'

const LazyScene = lazy(() => import('./Scene'))

function StaticModel({ mode, color }: { mode: ModelMode; color: string }) {
  return <svg viewBox="0 0 640 420" role="img" aria-label={`${modelNames[mode]} illustration`} className="model-static-svg">
    <ellipse cx="325" cy="348" rx="210" ry="22" fill="#123b4a" opacity=".07" />
    {mode === 'door' ? <g><path d="M222 340V65h186v275" fill="none" stroke="#c9c9bf" strokeWidth="14" />
      <path d="M231 73h168v265H231z" fill={color} /><path d="M251 96h128v90H251zm0 117h128v100H251z" fill="none" stroke="#fff" opacity=".35" strokeWidth="3" />
      <path d="M365 205h24" stroke="#354e58" strokeWidth="6" />
    </g> : mode === 'lining' ? <g>
      <path d="m170 150 150-45 150 45-150 45z" fill="#0f5f99" />
      <path d="m182 152 138-40 138 40-138 40z" fill={color} opacity=".75" />
      <path d="m170 150v140l150 50V195z" fill={color} />
      <path d="m320 195 150-45v140l-150 50z" fill={color} opacity=".82" />
      <path d="m170 150 150 45 150-45" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="5" strokeLinejoin="round" />
      <path d="m190 210 110 36m-110 10 110 36" stroke="#fff" strokeOpacity=".18" strokeWidth="4" />
    </g> : <g>
      {(mode === 'warehouse' || mode === 'applications') && <><path d="M154 198v124l221 28V225z" fill="#e1e4df" /><path d="m375 225 112-89v148l-112 66z" fill="#cad6d5" /><path d="M202 224v104m84-94v106m89-115v125" stroke="#6d828b" strokeWidth="7" /></>}
      {mode === 'layers' && <><path d="m142 225 260-74 107 99-262 83z" fill="#c8b58c" /><path d="m142 274 260-74 107 99-262 83z" fill="#98adae" /></>}
      <path d="m142 157 260-74 107 99-262 83z" fill={color} opacity={mode === 'translucent' ? '.55' : '1'} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`m${152+i*28} ${154-i*8} 105 107 11-3-105-107`} fill="#fff" opacity=".23" />)}
      <path d="m247 264 262-83v8l-262 83z" fill="#123b4a" opacity=".5" />
    </g>}
  </svg>
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export default function ModelViewer({ mode: inputMode, phase = 0, colorOptions = false }: { mode: string; phase?: number; colorOptions?: boolean }) {
  const mode = modelMode(inputMode)
  const host = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [ready, setReady] = useState(false)
  const [webgl, setWebgl] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [doorOpen, setDoorOpen] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const [compact, setCompact] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const onReady = useCallback(() => setLoaded(true), [])
  const onFailure = useCallback(() => setWebgl(false), [])
  const [themeColor] = useState(() => getComputedStyle(document.documentElement).getPropertyValue('--model-color').trim() || '#d4a017')
  const [colorIndex, setColorIndex] = useState(0)
  const color = colorOptions ? productColors[colorIndex].color : themeColor
  const translucentFinish = colorOptions && 'translucent' in productColors[colorIndex]

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const smallScreen = matchMedia('(max-width: 700px), (pointer: coarse)')
    const resize = () => setCompact(smallScreen.matches)
    resize()
    smallScreen.addEventListener('change', resize)
    const update = () => setReduced(preference.matches)
    update()
    preference.addEventListener('change', update)
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    setWebgl(Boolean(context))
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    const observer = new IntersectionObserver(entries => {
      const inView = entries.some(entry => entry.isIntersecting)
      setVisible(inView)
      if (inView) setReady(true)
    }, { rootMargin: '80px' })
    if (host.current) observer.observe(host.current)
    return () => { observer.disconnect(); preference.removeEventListener('change', update); smallScreen.removeEventListener('change', resize) }
  }, [])

  useEffect(() => { setExpanded(mode === 'layers'); setDoorOpen(false); setRotation(0) }, [mode])
    const fallback = <div className="model-fallback"><StaticModel mode={mode} color={color} /><small>Static illustration · {modelNames[mode]}</small></div>
  const canRender = webgl && !reduced && ready
  const reset = () => { setResetKey(value => value + 1); setRotation(0); setExpanded(mode === 'layers'); setDoorOpen(false) }

  return <div ref={host} className={`scene-host model-viewer${compact ? ' is-touch' : ''}`} aria-label={`${modelNames[mode]} viewer`}>
    <div className="model-stage">
      {canRender ? <SceneBoundary fallback={fallback} onFailure={onFailure}><Suspense fallback={fallback}>
        <LazyScene translucentFinish={translucentFinish} mode={mode} phase={phase + rotation} color={color} expanded={expanded} doorOpen={doorOpen} visible={visible} resetKey={resetKey} compact={compact} onReady={onReady} />
      </Suspense></SceneBoundary> : fallback}
    </div>
    <div className="model-controls" data-lenis-prevent>
      {colorOptions && <div className="product-colors">
        <span className="product-colors-label">Colour: <b>{productColors[colorIndex].name}</b></span>
        <div className="model-swatches" role="radiogroup" aria-label="Product colour">
          {productColors.map((item, i) => <button key={item.name} type="button" role="radio" title={item.name} aria-label={item.name} aria-checked={colorIndex === i}
            className={colorIndex === i ? 'selected' : ''} style={{ '--swatch': item.color } as React.CSSProperties} onClick={() => setColorIndex(i)} />)}
        </div>
      </div>}
      {canRender && loaded && <>
        <button className="model-reset" type="button" aria-label="Rotate model left" onClick={() => setRotation(value => value - 0.4)}><ChevronLeft size={16} /></button>
        <button className="model-reset" type="button" aria-label="Rotate model right" onClick={() => setRotation(value => value + 0.4)}><ChevronRight size={16} /></button>
        {mode === 'door' ? <button className="model-action" type="button" onClick={() => setDoorOpen(value => !value)} aria-pressed={doorOpen}>{doorOpen ? 'Close door' : 'Open door'}</button> :
          mode !== 'translucent' && <button className="model-action" type="button" aria-pressed={expanded} onClick={() => setExpanded(value => !value)}>{mode === 'lining' ? expanded ? 'Close cutaway' : 'Inspect lining' : mode === 'warehouse' || mode === 'applications' ? expanded ? 'Assemble roof' : 'Lift roof' : expanded ? 'Assemble' : 'Explore layers'}</button>}
        <button className="model-reset" type="button" title="Reset model view" aria-label="Reset model view" onClick={reset}><RotateCcw size={14} /></button>
      </>}
      {(colorOptions || (canRender && !compact)) && <small>{colorOptions ? 'Colours are indicative — confirm availability with our team.' : ''}{colorOptions && canRender && !compact ? ' · ' : ''}{canRender && !compact ? 'Drag to rotate' : ''}</small>}
    </div>
  </div>
}
