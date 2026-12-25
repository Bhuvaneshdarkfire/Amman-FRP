import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import { ACESFilmicToneMapping, MathUtils, SRGBColorSpace, type Group } from 'three'
import { corrugatedGeometry } from './geometry'
import type { ModelMode } from './modelConfig'

export type SceneProps = {
  mode: ModelMode
  phase: number
  color: string
  expanded: boolean
  doorOpen: boolean
  visible: boolean
  resetKey: number
  compact: boolean
  onReady: () => void
  translucentFinish?: boolean
}

function Panel({ color, translucent = false }: { color: string; translucent?: boolean }) {
  const geometry = useMemo(() => corrugatedGeometry(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} castShadow receiveShadow>
    <meshPhysicalMaterial color={color} metalness={0} roughness={translucent ? 0.18 : 0.28}
      clearcoat={0.85} clearcoatRoughness={0.14} transmission={translucent ? 0.42 : 0}
      thickness={0.045} ior={1.48} />
  </mesh>
}

function Roof({ color, expanded, translucent }: { color: string; expanded: boolean; translucent: boolean }) {
  const layers = useRef<Group>(null)
  useFrame(({ invalidate }, dt) => {
    if (layers.current) {
      const target = expanded ? -0.65 : -0.06
      layers.current.position.y = MathUtils.damp(layers.current.position.y, target, 6, dt)
      if (Math.abs(layers.current.position.y - target) > 0.001) invalidate()
    }
  })
  return <group rotation={[0, -0.28, 0.12]} position={[0, 0.1, 0]}>
    <Panel color={translucent && color === '#d4a017' ? '#bedfdb' : color} translucent={translucent} />
    <group ref={layers} visible={expanded}>
      <Panel color="#c8b58c" />
      <group position={[0, -0.7, 0]}>
        {Array.from({ length: 23 }, (_, i) => <mesh key={`x${i}`} position={[(i - 11) * 0.16, 0, 0]}>
          <boxGeometry args={[0.012, 0.012, 2.6]} /><meshStandardMaterial color="#758f94" roughness={0.9} />
        </mesh>)}
        {Array.from({ length: 17 }, (_, i) => <mesh key={`z${i}`} position={[0, 0.01, (i - 8) * 0.16]}>
          <boxGeometry args={[3.8, 0.012, 0.012]} /><meshStandardMaterial color="#9bafb1" roughness={0.9} />
        </mesh>)}
      </group>
    </group>
  </group>
}

function Beam({ position, size, color = '#657c86' }: { position: [number, number, number]; size: [number, number, number]; color?: string }) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.65} metalness={0.1} /></mesh>
}

function Warehouse({ color, expanded, translucent = false }: { color: string; expanded: boolean; translucent?: boolean }) {
  const roof = useRef<Group>(null)
  useFrame(({ invalidate }, dt) => { if (roof.current) {
    const target = expanded ? 1.65 : 0.9
    roof.current.position.y = MathUtils.damp(roof.current.position.y, target, 5, dt)
    if (Math.abs(roof.current.position.y - target) > 0.001) invalidate()
  } })
  return <group position={[0, -0.2, 0]}>
    <Beam position={[0, -1, 0]} size={[4.2, 0.12, 3.2]} color="#d9ddd8" />
    {[-1.65, 1.65].flatMap(x => [-1.15, 0, 1.15].map(z => <Beam key={`${x}${z}`} position={[x, -0.03, z]} size={[0.09, 1.9, 0.09]} />))}
    {[-1.15, 0, 1.15].map(z => <Beam key={z} position={[0, 0.85, z]} size={[3.6, 0.1, 0.08]} />)}
    <Beam position={[0, -0.12, -1.26]} size={[3.4, 1.65, 0.06]} color="#d6dcd9" />
    <Beam position={[-1.7, -0.12, 0]} size={[0.06, 1.65, 2.5]} color="#d6dcd9" />
    <group ref={roof} position={[0, 0.9, 0]} rotation={[0, 0, 0.07]}><Panel color={color} translucent={translucent} /></group>
  </group>
}

function Door({ color, open }: { color: string; open: boolean }) {
  const hinge = useRef<Group>(null)
  useFrame(({ invalidate }, dt) => { if (hinge.current) {
    const target = open ? -Math.PI * 0.48 : 0
    hinge.current.rotation.y = MathUtils.damp(hinge.current.rotation.y, target, 5, dt)
    if (Math.abs(hinge.current.rotation.y - target) > 0.001) invalidate()
  } })
  return <group rotation={[0, -0.28, 0]}>
    <Beam position={[-0.9, 0, 0]} size={[0.12, 2.85, 0.2]} color="#d6d4c9" />
    <Beam position={[0.9, 0, 0]} size={[0.12, 2.85, 0.2]} color="#d6d4c9" />
    <Beam position={[0, 1.4, 0]} size={[1.92, 0.12, 0.2]} color="#d6d4c9" />
    <group ref={hinge} position={[-0.81, 0, 0]}>
      <Beam position={[0.81, 0, 0]} size={[1.62, 2.68, 0.09]} color={color} />
      {[-0.65, 0.65].map(y => <mesh key={y} position={[0.81, y, 0.055]} castShadow>
        <boxGeometry args={[1.25, 0.98, 0.035]} /><meshPhysicalMaterial color={color} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.15} />
      </mesh>)}
      <Beam position={[1.46, 0, 0.1]} size={[0.065, 0.3, 0.04]} color="#82949a" />
      <Beam position={[1.35, 0.04, 0.16]} size={[0.25, 0.045, 0.045]} color="#435861" />
    </group>
  </group>
}

type Vec3 = [number, number, number]

function Slab({ position, size, color, gloss = false }: { position: Vec3; size: Vec3; color: string; gloss?: boolean }) {
  return <RoundedBox args={size} radius={Math.min(0.035, Math.min(...size) / 2.2)} smoothness={3} position={position} castShadow receiveShadow>
    <meshPhysicalMaterial color={color} roughness={gloss ? 0.18 : 0.42} clearcoat={gloss ? 0.9 : 0.25} clearcoatRoughness={0.16} metalness={0} />
  </RoundedBox>
}

// Open-top rectangular FRP tank, modelled on Amman FRP workshop product. Proportions are illustrative.
function OpenTank({ color, width, depth, height, wall = 0.1, front }: { color: string; width: number; depth: number; height: number; wall?: number; front?: ReactNode }) {
  const lip = 0.09, rimH = 0.07, top = height / 2
  return <group>
    <Slab position={[0, 0, -depth / 2 + wall / 2]} size={[width, height, wall]} color={color} gloss />
    <Slab position={[-width / 2 + wall / 2, 0, 0]} size={[wall, height, depth]} color={color} gloss />
    <Slab position={[width / 2 - wall / 2, 0, 0]} size={[wall, height, depth]} color={color} gloss />
    <Slab position={[0, -top + wall / 2, 0]} size={[width, wall, depth]} color={color} gloss />
    <Slab position={[0, top, -depth / 2 + wall / 2]} size={[width + lip * 2, rimH, wall + lip * 2]} color={color} gloss />
    <Slab position={[-width / 2 + wall / 2, top, 0]} size={[wall + lip * 2, rimH, depth + lip * 2]} color={color} gloss />
    <Slab position={[width / 2 - wall / 2, top, 0]} size={[wall + lip * 2, rimH, depth + lip * 2]} color={color} gloss />
    {front ?? <>
      <Slab position={[0, 0, depth / 2 - wall / 2]} size={[width, height, wall]} color={color} gloss />
      <Slab position={[0, top, depth / 2 - wall / 2]} size={[width + lip * 2, rimH, wall + lip * 2]} color={color} gloss />
    </>}
  </group>
}

const liningLayers = [
  { name: 'inner gelcoat lining', thickness: 0.03, tint: null },
  { name: 'glass fibre mat', thickness: 0.04, tint: '#e3d3a6' },
  { name: 'outer resin skin', thickness: 0.03, tint: null },
] as const

function LayeredFront({ color, width, depth, height, expanded }: { color: string; width: number; depth: number; height: number; expanded: boolean }) {
  const refs = useRef<(Group | null)[]>([])
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => { invalidate() }, [expanded, invalidate])
  useFrame(({ invalidate }, dt) => {
    refs.current.forEach((layer, i) => {
      if (!layer) return
      const target = expanded ? 0.45 + i * 0.42 : 0
      layer.position.z = MathUtils.damp(layer.position.z, target, 5, dt)
      layer.position.y = MathUtils.damp(layer.position.y, expanded ? -0.12 * i : 0, 5, dt)
      if (Math.abs(layer.position.z - target) > 0.001) invalidate()
    })
  })
  let offset = depth / 2 - 0.1
  return <>{liningLayers.map((layer, i) => {
    const z = offset + layer.thickness / 2
    offset += layer.thickness
    const c = layer.tint ?? color
    return <group key={layer.name} ref={el => { refs.current[i] = el }}>
      <Slab position={[0, 0, z]} size={[width, height, layer.thickness]} color={c} gloss={!layer.tint} />
      {i === liningLayers.length - 1 && <Slab position={[0, height / 2, z - 0.05]} size={[width + 0.18, 0.07, 0.28]} color={color} gloss />}
    </group>
  })}</>
}

function Tank({ color, expanded }: { color: string; expanded: boolean }) {
  const w = 2.3, d = 1.9, h = 1.75
  return <group rotation={[0, -0.32, 0]} position={[-0.35, -0.42, 0]}>
    {[-0.75, 0.75].map(x => <Beam key={x} position={[x, -h / 2 - 0.08, 0]} size={[0.2, 0.12, d + 0.25]} color="#a5835a" />)}
    <OpenTank color={color} width={w} depth={d} height={h}
      front={<LayeredFront color={color} width={w} depth={d} height={h} expanded={expanded} />} />
    <mesh position={[w / 2 - 0.1, 0.05, -0.25]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.05, 0.05, 0.12, 24]} /><meshStandardMaterial color="#0d1b26" roughness={0.6} />
    </mesh>
    <group position={[w / 2 + 0.62, -0.12, -0.35]}>
      <OpenTank color={color} width={0.7} depth={1.45} height={1.5} wall={0.07} />
    </group>
  </group>
}

function Product({ mode, color, phase, expanded, doorOpen, translucentFinish = false }: SceneProps) {
  const group = useRef<Group>(null)
  useFrame(({ invalidate }, dt) => {
    if (group.current) {
      const target = phase * Math.PI * 0.65
      group.current.rotation.y = MathUtils.damp(group.current.rotation.y, target, 5, dt)
      if (Math.abs(group.current.rotation.y - target) > 0.001) invalidate()
    }
  })
  return <group ref={group}>
    {mode === 'door' ? <Door color={color} open={doorOpen} /> : mode === 'lining' ? <Tank color={color} expanded={expanded} /> :
      mode === 'warehouse' || mode === 'applications' ? <Warehouse color={color} expanded={expanded} translucent={translucentFinish} /> :
        <Roof color={color} expanded={expanded} translucent={mode === 'translucent' || translucentFinish} />}
  </group>
}

export default function Scene(props: SceneProps) {
  return <Canvas onCreated={props.onReady} shadows={!props.compact} dpr={props.compact ? 1.25 : [1, 1.5]} frameloop={props.visible ? 'demand' : 'never'}
    camera={{ position: [4, 3.2, 6.2], fov: props.compact ? 34 : 39 }}
    gl={{ antialias: true, alpha: true, powerPreference: 'low-power', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1, outputColorSpace: SRGBColorSpace }}>
    <ambientLight intensity={0.45} />
    <hemisphereLight args={['#ffffff', '#87949b', 0.75]} />
    <directionalLight position={[3, 6, 4]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.03} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} />
    <directionalLight position={[-4, 2, -3]} intensity={1.2} color="#dceef8" />
    <Product {...props} />
    <ViewReset resetKey={props.resetKey} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.55, 0]} receiveShadow>
      <planeGeometry args={[20, 20]} /><shadowMaterial transparent opacity={0.16} />
    </mesh>
    <OrbitControls key={props.resetKey} makeDefault enableRotate={!props.compact} enablePan={false} enableZoom={false} minPolarAngle={0.25} maxPolarAngle={Math.PI * 0.78} target={[0, -0.1, 0]} />
  </Canvas>
}

function ViewReset({ resetKey }: { resetKey: number }) {
  const { camera, invalidate } = useThree()
  useEffect(() => {
    camera.position.set(4, 3.2, 6.2)
    camera.lookAt(0, -0.1, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, invalidate, resetKey])
  return null
}
