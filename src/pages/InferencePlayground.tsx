import { useState } from 'react'
import api, { type SensorData, type InferenceResult } from '@/lib/api'
import { Play, Upload, Download, Sparkles } from 'lucide-react'
import SensorVisualization from '@/components/SensorVisualization'
import DetectionOverlay from '@/components/DetectionOverlay'
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/components/UI'

export default function InferencePlayground() {
  const [sensorData, setSensorData] = useState<SensorData | null>(null)
  const [result, setResult] = useState<InferenceResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGenerateSample = () => {
    // Generate sample sensor data
    const camera: number[][][] = []
    for (let c = 0; c < 3; c++) {
      const channel: number[][] = []
      for (let y = 0; y < 224; y++) {
        const row: number[] = []
        for (let x = 0; x < 224; x++) {
          row.push(Math.random())
        }
        channel.push(row)
      }
      camera.push(channel)
    }

    const lidar: number[][] = []
    for (let i = 0; i < 1024; i++) {
      lidar.push([
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 2,
        Math.random(),
      ])
    }

    const radar: number[][] = []
    for (let i = 0; i < 32; i++) {
      radar.push([
        Math.random() * 50 + 10,
        (Math.random() - 0.5) * Math.PI,
        (Math.random() - 0.5) * 0.5,
        Math.random() * 20,
        Math.random() * 10,
      ])
    }

    setSensorData({
      camera,
      lidar,
      radar,
      timestamp: Date.now() / 1000,
      frame_id: 0,
    })
  }

  const handleRunInference = async () => {
    if (!sensorData) return

    try {
      setLoading(true)
      setError(null)
      const inferenceResult = await api.runInference(sensorData)
      setResult(inferenceResult)
    } catch (err) {
      console.error('Inference failed:', err)
      setError(err instanceof Error ? err.message : 'Inference failed. Make sure the inference server is running.')
    } finally {
      setLoading(false)
    }
  }

  const handleLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const data = JSON.parse(text)
      setSensorData(data)
      setResult(null)
      setError(null)
    } catch (err) {
      console.error('Failed to load file:', err)
      setError('Failed to load file. Please check that it is a valid JSON file.')
    }
  }

  const handleDownloadResults = () => {
    if (!result) return

    const data = {
      sensor_data: sensorData,
      inference_result: result,
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `inference_result_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Inference Playground
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Test the sensor fusion model with custom inputs
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <ErrorMessage
          title="Operation Failed"
          message={error}
          onRetry={() => setError(null)}
        />
      )}

      {/* Controls */}
      <div className="glass rounded-xl p-4 flex flex-wrap items-center gap-4">
        <button
          onClick={handleGenerateSample}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Generate Sample Data
        </button>

        <label className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors cursor-pointer">
          <Upload className="w-4 h-4 inline mr-2" />
          Load from File
          <input
            type="file"
            accept=".json"
            onChange={handleLoadFile}
            className="hidden"
          />
        </label>

        <button
          onClick={handleRunInference}
          disabled={!sensorData || loading}
          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="w-4 h-4 inline mr-2" />
          Run Inference
        </button>

        {result && (
          <button
            onClick={handleDownloadResults}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors ml-auto"
          >
            <Download className="w-4 h-4 inline mr-2" />
            Download Results
          </button>
        )}
      </div>

      {/* Visualization */}
      {sensorData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Sensors */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Input Sensors
            </h2>

            <div className="glass rounded-xl p-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Camera
              </h3>
              <div className="bg-gray-900 rounded-lg aspect-video">
                <SensorVisualization type="camera" data={sensorData.camera} />
              </div>
            </div>

            <div className="glass rounded-xl p-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                LiDAR
              </h3>
              <div className="bg-gray-900 rounded-lg aspect-video">
                <SensorVisualization type="lidar" data={sensorData.lidar} />
              </div>
            </div>

            <div className="glass rounded-xl p-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Radar
              </h3>
              <div className="bg-gray-900 rounded-lg aspect-video">
                <SensorVisualization type="radar" data={sensorData.radar} />
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Inference Results
            </h2>

            {loading && (
              <div className="glass rounded-xl p-8 flex items-center justify-center">
                <LoadingSpinner size="lg" text="Running inference..." />
              </div>
            )}

            {result && !loading && (
              <>
                <div className="glass rounded-xl p-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                    Detections
                  </h3>
                  <div className="relative bg-gray-900 rounded-lg aspect-video">
                    <SensorVisualization type="camera" data={sensorData.camera} />
                    <DetectionOverlay detections={result.detections} />
                  </div>
                </div>

                <div className="glass rounded-xl p-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                    Metrics
                  </h3>
                  <div className="space-y-3">
                    <MetricRow
                      label="Temporal Consistency"
                      value={`${(result.temporal_score * 100).toFixed(1)}%`}
                    />
                    <MetricRow
                      label="Confidence"
                      value={`${(result.confidence * 100).toFixed(1)}%`}
                    />
                    <MetricRow
                      label="Processing Time"
                      value={`${result.processing_time_ms.toFixed(2)} ms`}
                    />
                  </div>
                </div>

                <div className="glass rounded-xl p-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                    Detected Objects
                  </h3>
                  {result.detections.length > 0 ? (
                    <div className="space-y-2">
                      {result.detections.map((det, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-3 bg-gray-100 dark:bg-gray-800 rounded-lg"
                        >
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {det.class_name}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              Confidence: {(det.confidence * 100).toFixed(1)}%
                            </p>
                          </div>
                          <div className="text-right text-xs text-gray-600 dark:text-gray-400">
                            <p>x: [{det.bbox.x1.toFixed(2)}, {det.bbox.x2.toFixed(2)}]</p>
                            <p>y: [{det.bbox.y1.toFixed(2)}, {det.bbox.y2.toFixed(2)}]</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 dark:text-gray-400">No objects detected</p>
                  )}
                </div>
              </>
            )}

            {!result && !loading && (
              <div className="glass rounded-xl p-8 text-center text-gray-600 dark:text-gray-400">
                Run inference to see results
              </div>
            )}
          </div>
        </div>
      )}

      {!sensorData && (
        <div className="glass rounded-xl p-6">
          <EmptyState
            icon={<Sparkles className="w-8 h-8 text-gray-400" />}
            title="No Sensor Data"
            description="Generate sample data or load from a file to test the inference model"
            action={
              <button
                onClick={handleGenerateSample}
                className="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
              >
                Generate Sample Data
              </button>
            }
          />
        </div>
      )}
    </div>
  )
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-600 dark:text-gray-400">{label}</span>
      <span className="font-semibold text-gray-900 dark:text-white">{value}</span>
    </div>
  )
}
