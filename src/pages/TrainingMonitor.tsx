import { useState, ReactNode } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Activity, TrendingDown, TrendingUp, Clock } from 'lucide-react'

// Mock training data
const mockTrainingData = Array.from({ length: 50 }, (_, i) => ({
  epoch: i + 1,
  train_loss: 2.5 * Math.exp(-i * 0.05) + Math.random() * 0.1,
  val_loss: 2.6 * Math.exp(-i * 0.05) + Math.random() * 0.15,
  train_detection_loss: 1.8 * Math.exp(-i * 0.05) + Math.random() * 0.08,
  val_detection_loss: 1.9 * Math.exp(-i * 0.05) + Math.random() * 0.12,
  train_temporal_loss: 0.7 * Math.exp(-i * 0.05) + Math.random() * 0.05,
  val_temporal_loss: 0.7 * Math.exp(-i * 0.05) + Math.random() * 0.08,
  learning_rate: 1e-4 * (1 - i / 100),
}))

export default function TrainingMonitor() {
  const [selectedMetric, setSelectedMetric] = useState<'loss' | 'detection' | 'temporal'>('loss')

  const latestEpoch = mockTrainingData[mockTrainingData.length - 1]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Training Monitor
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Track model training progress and metrics
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          label="Current Epoch"
          value={latestEpoch.epoch.toString()}
          icon={<Clock className="w-5 h-5 text-blue-500" />}
          trend={null}
        />
        <StatCard
          label="Train Loss"
          value={latestEpoch.train_loss.toFixed(4)}
          icon={<TrendingDown className="w-5 h-5 text-green-500" />}
          trend="down"
        />
        <StatCard
          label="Val Loss"
          value={latestEpoch.val_loss.toFixed(4)}
          icon={<TrendingDown className="w-5 h-5 text-green-500" />}
          trend="down"
        />
        <StatCard
          label="Learning Rate"
          value={latestEpoch.learning_rate.toExponential(2)}
          icon={<Activity className="w-5 h-5 text-purple-500" />}
          trend={null}
        />
      </div>

      {/* Metric Selector */}
      <div className="glass rounded-xl p-4">
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedMetric('loss')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedMetric === 'loss'
                ? 'bg-primary-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Total Loss
          </button>
          <button
            onClick={() => setSelectedMetric('detection')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedMetric === 'detection'
                ? 'bg-primary-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Detection Loss
          </button>
          <button
            onClick={() => setSelectedMetric('temporal')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedMetric === 'temporal'
                ? 'bg-primary-500 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Temporal Loss
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          {selectedMetric === 'loss' && 'Total Loss'}
          {selectedMetric === 'detection' && 'Detection Loss'}
          {selectedMetric === 'temporal' && 'Temporal Loss'}
        </h2>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={mockTrainingData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis
              dataKey="epoch"
              stroke="#888"
              label={{ value: 'Epoch', position: 'insideBottom', offset: -5 }}
            />
            <YAxis
              stroke="#888"
              label={{ value: 'Loss', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a1a1a',
                border: '1px solid #333',
                borderRadius: '8px',
              }}
            />
            <Legend />
            {selectedMetric === 'loss' && (
              <>
                <Line
                  type="monotone"
                  dataKey="train_loss"
                  stroke="#0ea5e9"
                  name="Train Loss"
                  dot={false}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="val_loss"
                  stroke="#f59e0b"
                  name="Val Loss"
                  dot={false}
                  strokeWidth={2}
                />
              </>
            )}
            {selectedMetric === 'detection' && (
              <>
                <Line
                  type="monotone"
                  dataKey="train_detection_loss"
                  stroke="#0ea5e9"
                  name="Train Detection"
                  dot={false}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="val_detection_loss"
                  stroke="#f59e0b"
                  name="Val Detection"
                  dot={false}
                  strokeWidth={2}
                />
              </>
            )}
            {selectedMetric === 'temporal' && (
              <>
                <Line
                  type="monotone"
                  dataKey="train_temporal_loss"
                  stroke="#0ea5e9"
                  name="Train Temporal"
                  dot={false}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="val_temporal_loss"
                  stroke="#f59e0b"
                  name="Val Temporal"
                  dot={false}
                  strokeWidth={2}
                />
              </>
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Training Configuration */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Training Configuration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ConfigItem label="Model Type" value="base" />
          <ConfigItem label="Hidden Dim" value="256" />
          <ConfigItem label="Attention Heads" value="8" />
          <ConfigItem label="Batch Size" value="16" />
          <ConfigItem label="Learning Rate" value="1e-4" />
          <ConfigItem label="Weight Decay" value="1e-5" />
          <ConfigItem label="Optimizer" value="AdamW" />
          <ConfigItem label="Scheduler" value="CosineAnnealing" />
          <ConfigItem label="Train Samples" value="10,000" />
          <ConfigItem label="Val Samples" value="2,000" />
          <ConfigItem label="Total Epochs" value="50" />
          <ConfigItem label="Device" value="CUDA" />
        </div>
      </div>

      {/* Instructions */}
      <div className="glass rounded-xl p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          How to Train
        </h2>
        <div className="space-y-4">
          <div>
            <h3 className="font-medium text-gray-900 dark:text-white mb-2">
              1. Start training
            </h3>
            <code className="block p-3 bg-gray-900 rounded-lg text-sm text-gray-300">
              cd python<br />
              python train.py --epochs 50 --batch-size 16 --learning-rate 1e-4
            </code>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 dark:text-white mb-2">
              2. Monitor with TensorBoard
            </h3>
            <code className="block p-3 bg-gray-900 rounded-lg text-sm text-gray-300">
              tensorboard --logdir python/models/run_*/logs
            </code>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 dark:text-white mb-2">
              3. View real-time metrics
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Open TensorBoard at <a href="http://localhost:6006" className="text-primary-500 hover:underline">http://localhost:6006</a> to see live training metrics.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  trend,
}: {
  label: string
  value: string
  icon: ReactNode
  trend: 'up' | 'down' | null
}) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
        {icon}
      </div>
      <div className="flex items-end justify-between">
        <span className="text-2xl font-bold text-gray-900 dark:text-white">{value}</span>
        {trend && (
          <span className={trend === 'down' ? 'text-green-500' : 'text-red-500'}>
            {trend === 'down' ? '↓' : '↑'}
          </span>
        )}
      </div>
    </div>
  )
}

function ConfigItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
      <p className="text-lg font-semibold text-gray-900 dark:text-white">{value}</p>
    </div>
  )
}
