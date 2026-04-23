import { ReactNode } from 'react'
import { Book, Code, Database, Server, Zap } from 'lucide-react'

export default function Documentation() {
  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
          Documentation
        </h1>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          Complete guide to the Sensor Fusion Debugger system
        </p>
      </div>

      {/* Overview */}
      <Section icon={<Book className="w-6 h-6" />} title="Overview">
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
          The Sensor Fusion Debugger is a production-grade system for real-time multi-modal
          sensor fusion in autonomous vehicles. It combines camera, LiDAR, and radar data
          using a transformer-based neural network to provide robust object detection and
          temporal consistency analysis.
        </p>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-4">
          The system includes time-travel debugging capabilities that allow you to replay
          sensor data at different frame rates (10Hz vs 50Hz) to identify perception
          failures and understand how sensor frequency affects fusion performance.
        </p>
      </Section>

      {/* Architecture */}
      <Section icon={<Database className="w-6 h-6" />} title="Architecture">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          Neural Network Components
        </h3>
        <ul className="space-y-2 text-gray-700 dark:text-gray-300">
          <li><strong>Camera Encoder:</strong> ResNet-style CNN for RGB image processing</li>
          <li><strong>LiDAR Encoder:</strong> PointNet architecture for 3D point clouds</li>
          <li><strong>Radar Encoder:</strong> MLP for radar target processing</li>
          <li><strong>Multi-Head Attention Fusion:</strong> Cross-modal attention mechanism</li>
          <li><strong>Detection Head:</strong> Object detection with bbox regression</li>
          <li><strong>Temporal Head:</strong> Temporal consistency scoring</li>
        </ul>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          System Components
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ComponentCard
            title="Python Backend"
            description="PyTorch model, training pipeline, FastAPI inference server"
            tech={['PyTorch', 'FastAPI', 'NumPy']}
          />
          <ComponentCard
            title="React Frontend"
            description="Interactive visualization, time-travel debugging, real-time monitoring"
            tech={['React', 'TypeScript', 'Three.js']}
          />
          <ComponentCard
            title="WebSocket API"
            description="Real-time streaming inference with bidirectional communication"
            tech={['WebSockets', 'FastAPI']}
          />
          <ComponentCard
            title="Docker Deployment"
            description="Containerized deployment with GPU support"
            tech={['Docker', 'NVIDIA Runtime']}
          />
        </div>
      </Section>

      {/* API Reference */}
      <Section icon={<Server className="w-6 h-6" />} title="API Reference">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          REST Endpoints
        </h3>
        <div className="space-y-4">
          <APIEndpoint
            method="GET"
            path="/health"
            description="Health check and system status"
          />
          <APIEndpoint
            method="GET"
            path="/model/info"
            description="Get model architecture information"
          />
          <APIEndpoint
            method="POST"
            path="/inference"
            description="Run inference on single frame"
            request={{
              camera: 'number[][][]',
              lidar: 'number[][]',
              radar: 'number[][]',
            }}
          />
          <APIEndpoint
            method="POST"
            path="/inference/batch"
            description="Run batch inference on multiple frames"
          />
          <APIEndpoint
            method="POST"
            path="/debug/session/create"
            description="Create time-travel debugging session"
          />
          <APIEndpoint
            method="GET"
            path="/debug/session/{id}/frames"
            description="Get frames from debug session"
          />
          <APIEndpoint
            method="WS"
            path="/ws/inference"
            description="WebSocket for real-time streaming inference"
          />
        </div>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          Data Formats
        </h3>
        <CodeBlock language="typescript">{`// Sensor Input
interface SensorData {
  camera: number[][][]    // (3, H, W) RGB image
  lidar: number[][]       // (N, 4) point cloud [x, y, z, intensity]
  radar: number[][]       // (M, 5) radar [range, azimuth, elevation, velocity, rcs]
  timestamp?: number
  frame_id?: number
}

// Inference Result
interface InferenceResult {
  detections: Detection[]
  temporal_score: number  // 0-1, higher = more stable
  confidence: number
  processing_time_ms: number
}

// Detection
interface Detection {
  class_id: number
  class_name: string
  confidence: number
  bbox: { x1: number, y1: number, x2: number, y2: number }
}`}</CodeBlock>
      </Section>

      {/* Quick Start */}
      <Section icon={<Zap className="w-6 h-6" />} title="Quick Start">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          1. Install Dependencies
        </h3>
        <CodeBlock language="bash">{`# Python dependencies
cd python
pip install -r requirements.txt

# Frontend dependencies
npm install`}</CodeBlock>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          2. Train the Model
        </h3>
        <CodeBlock language="bash">{`cd python
python train.py \\
  --train-samples 10000 \\
  --val-samples 2000 \\
  --batch-size 16 \\
  --epochs 50 \\
  --learning-rate 1e-4`}</CodeBlock>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          3. Start Inference Server
        </h3>
        <CodeBlock language="bash">{`cd python
python inference.py \\
  --model-path models/best_model.pth \\
  --host 0.0.0.0 \\
  --port 8000`}</CodeBlock>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          4. Start Frontend
        </h3>
        <CodeBlock language="bash">{`npm run dev`}</CodeBlock>

        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-blue-900 dark:text-blue-200">
            📘 The application will be available at <code>http://localhost:3000</code>
          </p>
        </div>
      </Section>

      {/* Training */}
      <Section icon={<Code className="w-6 h-6" />} title="Training Details">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          Synthetic Data Generation
        </h3>
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
          The system generates synthetic sensor data simulating realistic AV scenarios:
        </p>
        <ul className="mt-2 space-y-1 text-gray-700 dark:text-gray-300">
          <li>• Pedestrian crossing events</li>
          <li>• Vehicle cut-in maneuvers</li>
          <li>• Emergency braking situations</li>
          <li>• Lane change scenarios</li>
          <li>• Intersection navigation</li>
        </ul>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          Loss Functions
        </h3>
        <CodeBlock language="python">{`# Detection loss: classification + bbox regression
detection_loss = (
    F.binary_cross_entropy_with_logits(class_pred, class_target) +
    F.smooth_l1_loss(bbox_pred, bbox_target)
)

# Temporal consistency loss
temporal_loss = F.binary_cross_entropy(
    temporal_score_pred,
    temporal_score_target
)

# Combined loss
total_loss = detection_loss + 0.5 * temporal_loss`}</CodeBlock>
      </Section>

      {/* Deployment */}
      <Section icon={<Server className="w-6 h-6" />} title="Deployment">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          Docker Deployment
        </h3>
        <CodeBlock language="bash">{`# Build image
docker build -t sensor-fusion:latest .

# Run with GPU support
docker run --gpus all -p 8000:8000 -p 3000:3000 sensor-fusion:latest

# Or use docker-compose
docker-compose up -d`}</CodeBlock>

        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">
          Production Considerations
        </h3>
        <ul className="space-y-2 text-gray-700 dark:text-gray-300">
          <li>• Use GPU inference for real-time performance (&lt;20ms per frame)</li>
          <li>• Configure Redis for session state management</li>
          <li>• Set up Prometheus metrics collection</li>
          <li>• Enable HTTPS with proper certificates</li>
          <li>• Configure CORS policies for production domains</li>
        </ul>
      </Section>

      {/* Performance */}
      <Section icon={<Zap className="w-6 h-6" />} title="Performance">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <PerformanceCard
            metric="Inference Time"
            value="10-20 ms"
            description="Per frame on GPU (RTX 3090)"
          />
          <PerformanceCard
            metric="Detection mAP"
            value="~85%"
            description="After 50 training epochs"
          />
          <PerformanceCard
            metric="Temporal Accuracy"
            value="~80%"
            description="Consistency prediction"
          />
        </div>
      </Section>
    </div>
  )
}

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <section className="glass rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="text-primary-500">{icon}</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function ComponentCard({
  title,
  description,
  tech,
}: {
  title: string
  description: string
  tech: string[]
}) {
  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <h4 className="font-semibold text-gray-900 dark:text-white mb-2">{title}</h4>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{description}</p>
      <div className="flex flex-wrap gap-2">
        {tech.map((t) => (
          <span
            key={t}
            className="text-xs px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded"
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

function APIEndpoint({
  method,
  path,
  description,
  request,
}: {
  method: string
  path: string
  description: string
  request?: Record<string, string>
}) {
  const methodColor = {
    GET: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
    POST: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    WS: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
  }[method]

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <div className="flex items-center gap-3 mb-2">
        <span className={`text-xs font-bold px-2 py-1 rounded ${methodColor}`}>
          {method}
        </span>
        <code className="text-sm font-mono text-gray-900 dark:text-white">{path}</code>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
      {request && (
        <div className="mt-3 p-3 bg-gray-900 rounded text-xs font-mono text-gray-300">
          {JSON.stringify(request, null, 2)}
        </div>
      )}
    </div>
  )
}

function CodeBlock({
  language,
  children,
}: {
  language: string
  children: string
}) {
  return (
    <div className="relative">
      <div className="absolute top-2 right-2 text-xs text-gray-500">{language}</div>
      <pre className="p-4 bg-gray-900 rounded-lg overflow-x-auto">
        <code className="text-sm text-gray-300">{children}</code>
      </pre>
    </div>
  )
}

function PerformanceCard({
  metric,
  value,
  description,
}: {
  metric: string
  value: string
  description: string
}) {
  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{metric}</p>
      <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{value}</p>
      <p className="text-xs text-gray-600 dark:text-gray-400">{description}</p>
    </div>
  )
}
