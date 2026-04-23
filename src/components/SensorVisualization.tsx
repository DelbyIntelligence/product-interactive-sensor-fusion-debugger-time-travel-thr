import { useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'

interface SensorVisualizationProps {
  type: 'camera' | 'lidar' | 'radar'
  data: any
}

export default function SensorVisualization({ type, data }: SensorVisualizationProps) {
  if (type === 'camera') {
    return <CameraVisualization data={data} />
  } else if (type === 'lidar') {
    return <LidarVisualization data={data} />
  } else if (type === 'radar') {
    return <RadarVisualization data={data} />
  }

  return null
}

function CameraVisualization({ data }: { data: number[][][] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !data) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const height = data[0]?.length || 224
    const width = data[0]?.[0]?.length || 224

    canvas.width = width
    canvas.height = height

    // Create image data
    const imageData = ctx.createImageData(width, height)

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4

        // Get RGB values
        const r = data[0]?.[y]?.[x] || 0
        const g = data[1]?.[y]?.[x] || 0
        const b = data[2]?.[y]?.[x] || 0

        // Normalize to 0-255
        imageData.data[idx] = Math.min(255, Math.max(0, r * 255))
        imageData.data[idx + 1] = Math.min(255, Math.max(0, g * 255))
        imageData.data[idx + 2] = Math.min(255, Math.max(0, b * 255))
        imageData.data[idx + 3] = 255
      }
    }

    ctx.putImageData(imageData, 0, 0)
  }, [data])

  return <canvas ref={canvasRef} className="w-full h-full object-contain" />
}

function LidarVisualization({ data }: { data: number[][] }) {
  return (
    <Canvas>
      <PerspectiveCamera makeDefault position={[0, 10, 20]} />
      <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <LidarPoints points={data} />
      <gridHelper args={[50, 50, '#444', '#222']} />
    </Canvas>
  )
}

function LidarPoints({ points }: { points: number[][] }) {
  const meshRef = useRef<THREE.Points>(null)

  useEffect(() => {
    if (!meshRef.current || !points) return

    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(points.length * 3)
    const colors = new Float32Array(points.length * 3)

    for (let i = 0; i < points.length; i++) {
      const [x, y, z, intensity] = points[i]

      positions[i * 3] = x
      positions[i * 3 + 1] = z // Swap Y and Z for visualization
      positions[i * 3 + 2] = y

      // Color based on intensity
      colors[i * 3] = intensity
      colors[i * 3 + 1] = intensity * 0.8
      colors[i * 3 + 2] = intensity * 0.5
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    meshRef.current.geometry = geometry
  }, [points])

  return (
    <points ref={meshRef}>
      <bufferGeometry />
      <pointsMaterial size={0.1} vertexColors sizeAttenuation />
    </points>
  )
}

function RadarVisualization({ data }: { data: number[][] }) {
  return (
    <Canvas>
      <PerspectiveCamera makeDefault position={[0, 15, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
      <ambientLight intensity={0.5} />
      <RadarTargets targets={data} />
      <RadarGrid />
    </Canvas>
  )
}

function RadarTargets({ targets }: { targets: number[][] }) {
  return (
    <group>
      {targets.map((target, idx) => {
        const [range, azimuth, elevation, velocity, rcs] = target

        // Convert polar to Cartesian
        const x = range * Math.sin(azimuth)
        const y = range * Math.cos(azimuth)
        const z = range * Math.sin(elevation)

        // Size based on RCS
        const size = Math.max(0.2, Math.min(1, rcs / 10))

        // Color based on velocity
        const color = velocity > 5 ? '#ff4444' : velocity > 0 ? '#ffaa44' : '#44ff44'

        return (
          <mesh key={idx} position={[x, z, y]}>
            <sphereGeometry args={[size, 16, 16]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
          </mesh>
        )
      })}
    </group>
  )
}

function RadarGrid() {
  const meshRef = useRef<THREE.LineSegments>(null)

  useEffect(() => {
    if (!meshRef.current) return

    const geometry = new THREE.BufferGeometry()
    const positions: number[] = []

    // Range circles
    for (let r = 10; r <= 60; r += 10) {
      const segments = 64
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2
        const x = r * Math.cos(theta)
        const y = r * Math.sin(theta)

        positions.push(x, 0, y)

        if (i < segments) {
          const theta2 = ((i + 1) / segments) * Math.PI * 2
          const x2 = r * Math.cos(theta2)
          const y2 = r * Math.sin(theta2)
          positions.push(x2, 0, y2)
        }
      }
    }

    // Azimuth lines
    for (let i = 0; i < 12; i++) {
      const theta = (i / 12) * Math.PI * 2
      const x = 60 * Math.cos(theta)
      const y = 60 * Math.sin(theta)

      positions.push(0, 0, 0)
      positions.push(x, 0, y)
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    meshRef.current.geometry = geometry
  }, [])

  return (
    <lineSegments ref={meshRef}>
      <bufferGeometry />
      <lineBasicMaterial color="#333" />
    </lineSegments>
  )
}
