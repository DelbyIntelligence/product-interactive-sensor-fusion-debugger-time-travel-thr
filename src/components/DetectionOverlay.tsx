import type { Detection } from '@/lib/api'
import clsx from 'clsx'

interface DetectionOverlayProps {
  detections: Detection[]
}

export default function DetectionOverlay({ detections }: DetectionOverlayProps) {
  return (
    <div className="absolute inset-0 pointer-events-none">
      {detections.map((detection, idx) => {
        const { bbox, class_name, confidence } = detection

        // Convert normalized coordinates to percentages
        const left = bbox.x1 * 100
        const top = bbox.y1 * 100
        const width = (bbox.x2 - bbox.x1) * 100
        const height = (bbox.y2 - bbox.y1) * 100

        // Color based on confidence
        const color =
          confidence > 0.8
            ? 'border-green-500 bg-green-500/10'
            : confidence > 0.6
            ? 'border-yellow-500 bg-yellow-500/10'
            : 'border-red-500 bg-red-500/10'

        return (
          <div
            key={idx}
            className={clsx('absolute border-2', color)}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              height: `${height}%`,
            }}
          >
            <div className="absolute -top-6 left-0 bg-black/80 px-2 py-1 rounded text-xs text-white whitespace-nowrap">
              {class_name} {(confidence * 100).toFixed(0)}%
            </div>
          </div>
        )
      })}
    </div>
  )
}
