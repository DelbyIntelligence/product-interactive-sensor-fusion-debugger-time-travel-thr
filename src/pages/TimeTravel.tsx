import { useEffect, useState, useRef, ReactNode } from 'react'
import { useStore } from '@/lib/store'
import api, { type DebugFrame } from '@/lib/api'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Activity,
} from 'lucide-react'
import clsx from 'clsx'
import SensorVisualization from '@/components/SensorVisualization'
import DetectionOverlay from '@/components/DetectionOverlay'

export default function TimeTravel() {
  const {
    debugSessionId,
    setDebugSessionId,
    debugFrames,
    setDebugFrames,
    currentFrameIndex,
    setCurrentFrameIndex,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    sensorHzMode,
    setSensorHzMode,
  } = useStore()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const playbackInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    // Create debug session on mount
    initSession()

    return () => {
      if (playbackInterval.current) {
        clearInterval(playbackInterval.current)
      }
    }
  }, [])

  useEffect(() => {
    // Handle playback
    if (isPlaying) {
      const frameRate = sensorHzMode === 50 ? 50 : 10
      const interval = (1000 / frameRate) / playbackSpeed

      playbackInterval.current = setInterval(() => {
        const nextIndex = currentFrameIndex + 1
        if (nextIndex >= debugFrames.length) {
          setIsPlaying(false)
        } else {
          setCurrentFrameIndex(nextIndex)
        }
      }, interval)
    } else {
      if (playbackInterval.current) {
        clearInterval(playbackInterval.current)
        playbackInterval.current = null
      }
    }

    return () => {
      if (playbackInterval.current) {
        clearInterval(playbackInterval.current)
      }
    }
  }, [isPlaying, playbackSpeed, sensorHzMode, debugFrames.length])

  const initSession = async () => {
    try {
      setLoading(true)
      const session = await api.createDebugSession()
      setDebugSessionId(session.session_id)

      // Load sample scenario
      await loadSampleScenario()
    } catch (err) {
      setError('Failed to initialize debug session')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const loadSampleScenario = async () => {
    // Generate sample frames for demo
    const sampleFrames: DebugFrame[] = []

    for (let i = 0; i < 100; i++) {
      const t = i * 0.02 // 50 Hz
      const distance = 30 - t * 50
      const lateralOffset = Math.sin(t * 5) * 2

      const frame: DebugFrame = {
        timestamp: new Date(Date.now() + i * 20).toISOString(),
        frame_id: i,
        sensor_data: {
          camera: generateCameraData(distance, lateralOffset),
          lidar: generateLidarData(distance, lateralOffset),
          radar: generateRadarData(distance, lateralOffset),
          timestamp: Date.now() / 1000 + i * 0.02,
          frame_id: i,
        },
        inference_result: {
          detections: [
            {
              class_id: 0,
              class_name: 'vehicle',
              confidence: 0.85 + Math.random() * 0.1,
              bbox: {
                x1: 0.3 + lateralOffset * 0.05,
                y1: 0.4 - distance * 0.01,
                x2: 0.7 + lateralOffset * 0.05,
                y2: 0.6 - distance * 0.01,
              },
            },
          ],
          temporal_score: 0.7 + Math.random() * 0.2,
          confidence: 0.85 + Math.random() * 0.1,
          processing_time_ms: 10 + Math.random() * 10,
          frame_id: i,
        },
      }

      sampleFrames.push(frame)
    }

    setDebugFrames(sampleFrames)
  }

  const currentFrame = debugFrames[currentFrameIndex]

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  const handleStepBack = () => {
    setCurrentFrameIndex(Math.max(0, currentFrameIndex - 1))
  }

  const handleStepForward = () => {
    setCurrentFrameIndex(Math.min(debugFrames.length - 1, currentFrameIndex + 1))
  }

  const handleFrameSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentFrameIndex(parseInt(e.target.value))
  }

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed)
  }

  const handleHzModeChange = (hz: 10 | 50) => {
    setSensorHzMode(hz)
    setIsPlaying(false)
    setCurrentFrameIndex(0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-red-500">{error}</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Time-Travel Debugger
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Compare sensor fusion at 10Hz vs 50Hz
          </p>
        </div>

        {/* Hz Mode Selector */}
        <div className="flex gap-2">
          <button
            onClick={() => handleHzModeChange(10)}
            className={clsx(
              'px-4 py-2 rounded-lg font-medium transition-colors',
              sensorHzMode === 10
                ? 'bg-primary-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            )}
          >
            10 Hz
          </button>
          <button
            onClick={() => handleHzModeChange(50)}
            className={clsx(
              'px-4 py-2 rounded-lg font-medium transition-colors',
              sensorHzMode === 50
                ? 'bg-primary-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
            )}
          >
            50 Hz
          </button>
        </div>
      </div>

      {/* Main Visualization */}
      <div className="flex-1 grid grid-cols-2 gap-4 p-4">
        {/* Camera View */}
        <div className="glass rounded-xl p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Camera + Detections
          </h3>
          <div className="relative bg-gray-900 rounded-lg aspect-video">
            {currentFrame && (
              <>
                <SensorVisualization
                  type="camera"
                  data={currentFrame.sensor_data.camera}
                />
                <DetectionOverlay
                  detections={currentFrame.inference_result.detections}
                />
              </>
            )}
          </div>
        </div>

        {/* LiDAR View */}
        <div className="glass rounded-xl p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            LiDAR Point Cloud
          </h3>
          <div className="bg-gray-900 rounded-lg aspect-video">
            {currentFrame && (
              <SensorVisualization
                type="lidar"
                data={currentFrame.sensor_data.lidar}
              />
            )}
          </div>
        </div>

        {/* Radar View */}
        <div className="glass rounded-xl p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Radar Targets
          </h3>
          <div className="bg-gray-900 rounded-lg aspect-video">
            {currentFrame && (
              <SensorVisualization
                type="radar"
                data={currentFrame.sensor_data.radar}
              />
            )}
          </div>
        </div>

        {/* Metrics */}
        <div className="glass rounded-xl p-4 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Metrics
          </h3>

          {currentFrame && (
            <>
              <MetricCard
                label="Temporal Consistency"
                value={currentFrame.inference_result.temporal_score}
                format="percentage"
                icon={<Activity className="w-5 h-5" />}
              />

              <MetricCard
                label="Detection Confidence"
                value={currentFrame.inference_result.confidence}
                format="percentage"
                icon={<Gauge className="w-5 h-5" />}
              />

              <MetricCard
                label="Processing Time"
                value={currentFrame.inference_result.processing_time_ms}
                format="ms"
                icon={<Activity className="w-5 h-5" />}
              />

              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Detections
                </h4>
                {currentFrame.inference_result.detections.map((det, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-2"
                  >
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {det.class_name}
                    </span>
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {(det.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Playback Controls */}
      <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        {/* Timeline Slider */}
        <div className="mb-4">
          <input
            type="range"
            min="0"
            max={Math.max(0, debugFrames.length - 1)}
            value={currentFrameIndex}
            onChange={handleFrameSlider}
            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-1">
            <span>Frame {currentFrameIndex + 1}</span>
            <span>{debugFrames.length} frames</span>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentFrameIndex(0)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Go to start"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={handleStepBack}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Step back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={handlePlayPause}
              className="p-3 bg-primary-500 rounded-lg hover:bg-primary-600 transition-colors"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 text-white" />
              ) : (
                <Play className="w-6 h-6 text-white" />
              )}
            </button>

            <button
              onClick={handleStepForward}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Step forward"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              onClick={() => setCurrentFrameIndex(debugFrames.length - 1)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Go to end"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Speed Controls */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 dark:text-gray-400">Speed:</span>
            {[0.25, 0.5, 1, 2, 4].map((speed) => (
              <button
                key={speed}
                onClick={() => handleSpeedChange(speed)}
                className={clsx(
                  'px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                  playbackSpeed === speed
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                )}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  format,
  icon,
}: {
  label: string
  value: number
  format: 'percentage' | 'ms'
  icon: ReactNode
}) {
  const displayValue =
    format === 'percentage'
      ? `${(value * 100).toFixed(1)}%`
      : `${value.toFixed(1)} ms`

  const color =
    format === 'percentage'
      ? value > 0.7
        ? 'text-green-500'
        : value > 0.4
        ? 'text-yellow-500'
        : 'text-red-500'
      : 'text-blue-500'

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={color}>{icon}</div>
        <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
      </div>
      <span className={clsx('text-lg font-semibold', color)}>{displayValue}</span>
    </div>
  )
}

// Helper functions for demo data generation
function generateCameraData(distance: number, lateral: number): number[][][] {
  const data: number[][][] = []
  for (let c = 0; c < 3; c++) {
    const channel: number[][] = []
    for (let y = 0; y < 224; y++) {
      const row: number[] = []
      for (let x = 0; x < 224; x++) {
        const cx = 112 + lateral * 10
        const cy = 112 + distance * 2
        const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        const val = Math.max(0, 1 - dist / 50) + Math.random() * 0.1
        row.push(val)
      }
      channel.push(row)
    }
    data.push(channel)
  }
  return data
}

function generateLidarData(distance: number, lateral: number): number[][] {
  const points: number[][] = []
  for (let i = 0; i < 1024; i++) {
    const x = lateral + (Math.random() - 0.5) * 2
    const y = distance + (Math.random() - 0.5) * 2
    const z = (Math.random() - 0.5) * 1
    const intensity = Math.random()
    points.push([x, y, z, intensity])
  }
  return points
}

function generateRadarData(distance: number, lateral: number): number[][] {
  const targets: number[][] = []
  for (let i = 0; i < 32; i++) {
    const range = distance + (Math.random() - 0.5) * 5
    const azimuth = Math.atan2(lateral, distance) + (Math.random() - 0.5) * 0.2
    const elevation = (Math.random() - 0.5) * 0.1
    const velocity = 10 + (Math.random() - 0.5) * 5
    const rcs = Math.random() * 10
    targets.push([range, azimuth, elevation, velocity, rcs])
  }
  return targets
}
