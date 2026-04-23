import { useEffect, useState, ReactNode } from 'react'
import { useStore } from '@/lib/store'
import api from '@/lib/api'
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Cpu,
  Zap,
} from 'lucide-react'
import clsx from 'clsx'
import { FullPageLoader, ErrorMessage } from '@/components/UI'

interface HealthStatus {
  status: string
  model_loaded: boolean
  device: string | null
  active_sessions: number
}

export default function Dashboard() {
  const { modelInfo, setModelInfo } = useStore()
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Load health
      const healthData = await api.health()
      setHealth(healthData)

      // Load model info if available
      if (healthData.model_loaded) {
        const info = await api.getModelInfo()
        setModelInfo(info)
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data. Please ensure the Python inference server is running.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <FullPageLoader text="Loading dashboard..." />
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen p-6">
        <div className="max-w-md w-full">
          <ErrorMessage
            title="Failed to Load Dashboard"
            message={error}
            onRetry={loadData}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Sensor Fusion Debugger
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Interactive time-travel debugging for autonomous vehicle perception
        </p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="System Status"
          value={health?.status || 'Unknown'}
          icon={
            health?.status === 'healthy' ? (
              <CheckCircle className="w-6 h-6 text-green-500" />
            ) : (
              <AlertCircle className="w-6 h-6 text-red-500" />
            )
          }
          status={health?.status === 'healthy' ? 'success' : 'error'}
        />

        <StatCard
          title="Model Status"
          value={health?.model_loaded ? 'Loaded' : 'Not Loaded'}
          icon={<Cpu className="w-6 h-6 text-blue-500" />}
          status={health?.model_loaded ? 'success' : 'warning'}
        />

        <StatCard
          title="Device"
          value={health?.device || 'N/A'}
          icon={<Zap className="w-6 h-6 text-yellow-500" />}
          status="info"
        />

        <StatCard
          title="Active Sessions"
          value={health?.active_sessions.toString() || '0'}
          icon={<Activity className="w-6 h-6 text-purple-500" />}
          status="info"
        />
      </div>

      {/* Model Info */}
      {modelInfo && (
        <div className="glass rounded-xl p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Model Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoItem label="Model Type" value={modelInfo.model_type} />
            <InfoItem
              label="Parameters"
              value={modelInfo.num_parameters.toLocaleString()}
            />
            <InfoItem label="Hidden Dim" value={modelInfo.hidden_dim} />
            <InfoItem label="Attention Heads" value={modelInfo.num_heads} />
            <InfoItem label="Classes" value={modelInfo.num_classes} />
            <InfoItem label="Device" value={modelInfo.device} />
          </div>
        </div>
      )}

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FeatureCard
          title="Time-Travel Debugging"
          description="Step through sensor data at different frame rates (10Hz vs 50Hz) to identify perception failures"
          icon={<Clock className="w-8 h-8 text-primary-500" />}
          link="/time-travel"
        />

        <FeatureCard
          title="Real-Time Inference"
          description="Run live inference on sensor data streams with WebSocket support"
          icon={<Zap className="w-8 h-8 text-yellow-500" />}
          link="/inference"
        />

        <FeatureCard
          title="Training Monitor"
          description="Track model training progress, metrics, and validation performance"
          icon={<Activity className="w-8 h-8 text-green-500" />}
          link="/training"
        />
      </div>

      {/* Quick Start */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Quick Start
        </h2>
        <div className="space-y-3">
          <QuickStartStep
            number={1}
            title="Train the model"
            description="Run training script with synthetic sensor data"
            command="cd python && python train.py --epochs 50"
          />
          <QuickStartStep
            number={2}
            title="Start inference server"
            description="Launch the FastAPI inference server"
            command="cd python && python inference.py --model-path models/best_model.pth"
          />
          <QuickStartStep
            number={3}
            title="Explore time-travel debugging"
            description="Navigate to the Time Travel page to analyze sensor fusion at different frequencies"
            link="/time-travel"
          />
        </div>
      </div>

      {/* Architecture Diagram */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          System Architecture
        </h2>
        <div className="bg-gray-900 rounded-lg p-6 text-sm font-mono text-gray-300">
          <pre className="whitespace-pre">
{`┌─────────────────────────────────────────────────────────────┐
│                     Sensor Inputs                             │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐                  │
│  │ Camera  │    │  LiDAR  │    │  Radar  │                  │
│  │ (RGB)   │    │ (Points)│    │(Targets)│                  │
│  └────┬────┘    └────┬────┘    └────┬────┘                  │
│       │              │              │                        │
└───────┼──────────────┼──────────────┼────────────────────────┘
        │              │              │
┌───────┼──────────────┼──────────────┼────────────────────────┐
│       ▼              ▼              ▼                        │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐                  │
│  │ Camera  │    │  LiDAR  │    │  Radar  │                  │
│  │ Encoder │    │ Encoder │    │ Encoder │                  │
│  │ (ResNet)│    │(PointNet)│   │  (MLP)  │                  │
│  └────┬────┘    └────┬────┘    └────┬────┘                  │
│       │              │              │                        │
│       └──────────────┼──────────────┘                        │
│                      ▼                                       │
│          ┌──────────────────────┐                            │
│          │  Multi-Head Attention │                            │
│          │   Fusion Mechanism   │                            │
│          └──────────┬───────────┘                            │
│                     ▼                                        │
│          ┌──────────────────────┐                            │
│          │   Detection Head     │                            │
│          │  Temporal Head       │                            │
│          └──────────┬───────────┘                            │
│                     ▼                                        │
│          ┌──────────────────────┐                            │
│          │   Object Detections  │                            │
│          │   Temporal Score     │                            │
│          └──────────────────────┘                            │
│                 Neural Network                                │
└─────────────────────────────────────────────────────────────┘`}
          </pre>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  title,
  value,
  icon,
  status,
}: {
  title: string
  value: string
  icon: ReactNode
  status: 'success' | 'error' | 'warning' | 'info'
}) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400">{title}</p>
          <p
            className={clsx(
              'text-2xl font-bold mt-1',
              status === 'success' && 'text-green-600 dark:text-green-400',
              status === 'error' && 'text-red-600 dark:text-red-400',
              status === 'warning' && 'text-yellow-600 dark:text-yellow-400',
              status === 'info' && 'text-gray-900 dark:text-white'
            )}
          >
            {value}
          </p>
        </div>
        {icon}
      </div>
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
      <p className="text-lg font-semibold text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  )
}

function FeatureCard({
  title,
  description,
  icon,
  link,
}: {
  title: string
  description: string
  icon: ReactNode
  link: string
}) {
  return (
    <a
      href={link}
      className="glass rounded-xl p-6 hover:bg-white/10 transition-colors cursor-pointer"
    >
      <div className="flex items-center mb-3">
        {icon}
        <h3 className="ml-3 text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>
      <p className="text-gray-600 dark:text-gray-400">{description}</p>
    </a>
  )
}

function QuickStartStep({
  number,
  title,
  description,
  command,
  link,
}: {
  number: number
  title: string
  description: string
  command?: string
  link?: string
}) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white font-bold">
        {number}
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-gray-900 dark:text-white">{title}</h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
        {command && (
          <code className="block mt-2 p-2 bg-gray-900 rounded text-xs text-gray-300">
            {command}
          </code>
        )}
        {link && (
          <a
            href={link}
            className="inline-block mt-2 text-sm text-primary-500 hover:underline"
          >
            Go to page →
          </a>
        )}
      </div>
    </div>
  )
}
