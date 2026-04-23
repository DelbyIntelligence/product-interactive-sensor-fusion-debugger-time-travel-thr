import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle,
  Clock,
  Cpu,
  Eye,
  Github,
  Layers,
  Play,
  Sparkles,
  Zap,
} from 'lucide-react'
import clsx from 'clsx'

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-20" />

        <nav className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Sensor Fusion Debugger</h1>
              <p className="text-xs text-gray-400">by Delby AI</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/delby-ai/sensor-fusion-debugger"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-300 hover:text-white transition-colors"
            >
              <Github className="w-5 h-5" />
            </a>
            <Link
              to="/dashboard"
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all backdrop-blur-sm border border-white/20"
            >
              Dashboard
            </Link>
          </div>
        </nav>

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500/20 border border-primary-500/30 rounded-full text-primary-300 text-sm mb-8 backdrop-blur-sm animate-fade-in">
              <Sparkles className="w-4 h-4" />
              Time-Travel Through AV Failures
            </div>

            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 animate-slide-up">
              Interactive Sensor Fusion
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400">
                Debugger for Autonomous Vehicles
              </span>
            </h1>

            <p className="text-xl text-gray-300 mb-10 leading-relaxed animate-slide-up">
              Compare sensor fusion at <span className="text-primary-400 font-semibold">10Hz vs 50Hz</span> to identify critical perception failures.
              High-fidelity sensor capture meets production-grade debugging tools.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up">
              <Link
                to="/time-travel"
                className="group px-8 py-4 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-all flex items-center gap-2 shadow-lg shadow-primary-500/50"
              >
                Try Time Travel
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/docs"
                className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all backdrop-blur-sm border border-white/20"
              >
                Documentation
              </Link>
            </div>

            <div className="mt-12 flex items-center justify-center gap-8 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                Camera + LiDAR + Radar
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                Real-Time WebSocket
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                PyTorch Backend
              </div>
            </div>
          </div>
        </div>

        {/* Animated gradient orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
      </section>

      {/* Features Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            Debug Like Never Before
          </h2>
          <p className="text-xl text-gray-400">
            Production-grade tools for autonomous vehicle perception debugging
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard
            icon={<Clock className="w-8 h-8" />}
            title="Time-Travel Debugging"
            description="Step through sensor data frame-by-frame at 10Hz or 50Hz. Identify exact moments where perception fails."
            gradient="from-primary-500 to-blue-500"
          />

          <FeatureCard
            icon={<Layers className="w-8 h-8" />}
            title="Multi-Modal Fusion"
            description="Transformer-based neural network fuses camera, LiDAR, and radar data with attention mechanisms."
            gradient="from-purple-500 to-pink-500"
          />

          <FeatureCard
            icon={<Zap className="w-8 h-8" />}
            title="Real-Time Inference"
            description="WebSocket API for live streaming inference. 10-20ms per frame on GPU with full visualization."
            gradient="from-yellow-500 to-orange-500"
          />

          <FeatureCard
            icon={<Eye className="w-8 h-8" />}
            title="3D Visualization"
            description="Interactive Three.js rendering of sensor data, detections, and temporal consistency scores."
            gradient="from-green-500 to-teal-500"
          />

          <FeatureCard
            icon={<Cpu className="w-8 h-8" />}
            title="Training Monitor"
            description="Real-time training metrics, loss curves, and validation performance tracking with Recharts."
            gradient="from-red-500 to-pink-500"
          />

          <FeatureCard
            icon={<Play className="w-8 h-8" />}
            title="Interactive Playground"
            description="Test the model on synthetic scenarios: pedestrian crossing, vehicle cut-in, emergency braking."
            gradient="from-indigo-500 to-purple-500"
          />
        </div>
      </section>

      {/* Architecture Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="glass rounded-2xl p-10 border border-white/10">
          <h2 className="text-3xl font-bold text-white mb-6 text-center">
            Production-Ready Architecture
          </h2>

          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                  <Cpu className="w-5 h-5 text-white" />
                </div>
                Neural Network
              </h3>
              <ul className="space-y-2 text-gray-300">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>ResNet camera encoder for RGB image processing</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>PointNet LiDAR encoder for 3D point clouds</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Multi-head attention fusion mechanism</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Detection head with temporal consistency scoring</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Layers className="w-5 h-5 text-white" />
                </div>
                Tech Stack
              </h3>
              <ul className="space-y-2 text-gray-300">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>PyTorch + FastAPI inference server</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>React + TypeScript + Three.js frontend</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>WebSocket API for real-time streaming</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Docker deployment with GPU support</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-gray-900/50 rounded-xl p-6 border border-white/5">
            <h4 className="text-lg font-semibold text-white mb-3">Performance Metrics</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <MetricCard label="Inference Time" value="10-20ms" subtext="Per frame on GPU" />
              <MetricCard label="Detection mAP" value="~85%" subtext="After 50 epochs" />
              <MetricCard label="Temporal Accuracy" value="~80%" subtext="Consistency prediction" />
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-xl text-gray-400">
            Choose the plan that fits your autonomous vehicle development needs
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <PricingCard
            name="Open Source"
            price="Free"
            description="Perfect for research and experimentation"
            features={[
              'Full source code access',
              'MIT License',
              'Community support',
              'Synthetic data generation',
              'Local deployment',
            ]}
            cta="Get Started"
            ctaLink="/docs"
            highlight={false}
          />

          <PricingCard
            name="Professional"
            price="$499"
            period="/month"
            description="For production autonomous vehicle teams"
            features={[
              'Everything in Open Source',
              'Real sensor data integration',
              'Priority email support',
              'Custom model training',
              'Advanced analytics dashboard',
              'SLA guarantees',
            ]}
            cta="Contact Sales"
            ctaLink="/docs"
            highlight={true}
          />

          <PricingCard
            name="Enterprise"
            price="Custom"
            description="For large-scale AV deployments"
            features={[
              'Everything in Professional',
              'Dedicated support team',
              'On-premise deployment',
              'Custom feature development',
              'Training and onboarding',
              'Multi-region support',
            ]}
            cta="Contact Sales"
            ctaLink="/docs"
            highlight={false}
          />
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="glass rounded-2xl p-12 text-center border border-white/10">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Debug Your AV Perception?
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Start time-traveling through sensor data today
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/time-travel"
              className="group px-8 py-4 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-all flex items-center gap-2 shadow-lg shadow-primary-500/50"
            >
              Launch Time Travel
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/docs"
              className="px-8 py-4 text-white hover:text-primary-400 transition-colors"
            >
              View Documentation →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 max-w-7xl mx-auto px-6 py-12 border-t border-white/10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <p className="text-white font-semibold">Sensor Fusion Debugger</p>
              <p className="text-xs text-gray-400">Built by Delby AI</p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-sm text-gray-400">
            <Link to="/docs" className="hover:text-white transition-colors">
              Documentation
            </Link>
            <a href="https://github.com/delby-ai/sensor-fusion-debugger" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              GitHub
            </a>
            <a href="https://delby.ai" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              Delby AI
            </a>
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          © 2026 Delby AI. Built with ❤️ for autonomous vehicle developers.
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
  gradient,
}: {
  icon: ReactNode
  title: string
  description: string
  gradient: string
}) {
  return (
    <div className="glass rounded-xl p-6 hover:bg-white/5 transition-all border border-white/10 group">
      <div className={clsx(
        'w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-gradient-to-br',
        gradient,
        'group-hover:scale-110 transition-transform'
      )}>
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-gray-400 leading-relaxed">{description}</p>
    </div>
  )
}

function MetricCard({
  label,
  value,
  subtext,
}: {
  label: string
  value: string
  subtext: string
}) {
  return (
    <div className="text-center">
      <p className="text-sm text-gray-400 mb-1">{label}</p>
      <p className="text-3xl font-bold text-white mb-1">{value}</p>
      <p className="text-xs text-gray-500">{subtext}</p>
    </div>
  )
}

function PricingCard({
  name,
  price,
  period,
  description,
  features,
  cta,
  ctaLink,
  highlight,
}: {
  name: string
  price: string
  period?: string
  description: string
  features: string[]
  cta: string
  ctaLink: string
  highlight: boolean
}) {
  return (
    <div
      className={clsx(
        'rounded-xl p-8 transition-all',
        highlight
          ? 'glass border-2 border-primary-500 shadow-xl shadow-primary-500/20 scale-105'
          : 'glass border border-white/10'
      )}
    >
      {highlight && (
        <div className="inline-block px-3 py-1 bg-primary-500 text-white text-xs font-semibold rounded-full mb-4">
          Most Popular
        </div>
      )}

      <h3 className="text-2xl font-bold text-white mb-2">{name}</h3>
      <div className="mb-4">
        <span className="text-4xl font-bold text-white">{price}</span>
        {period && <span className="text-gray-400">{period}</span>}
      </div>
      <p className="text-gray-400 mb-6">{description}</p>

      <ul className="space-y-3 mb-8">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-gray-300">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        to={ctaLink}
        className={clsx(
          'block w-full py-3 rounded-lg font-semibold text-center transition-all',
          highlight
            ? 'bg-primary-500 hover:bg-primary-600 text-white'
            : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
        )}
      >
        {cta}
      </Link>
    </div>
  )
}
