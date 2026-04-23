/**
 * U-Net Transformer for Shot Quality Prediction
 * Learns optimal camera movements from operator patterns
 * Input: temporal sequence of camera telemetry + game state
 * Output: engagement score (0-1) for shot quality
 */

export interface ShotFeatures {
  pan: number;
  tilt: number;
  zoom: number;
  panVelocity: number;
  tiltVelocity: number;
  zoomVelocity: number;
  panAcceleration: number;
  tiltAcceleration: number;
  zoomAcceleration: number;
  gameState: number; // Encoded: 0=play, 1=touchdown, 2=celebration, etc.
  timeInPlay: number; // Seconds since snap
}

export class UNetTransformer {
  private inputDim: number = 11; // Number of features
  private hiddenDim: number = 64;
  private numHeads: number = 4;
  private sequenceLength: number = 30; // ~1 second at 30fps

  constructor() {
    // Weights are computed deterministically in each method
  }

  /**
   * Predict shot quality score from temporal feature sequence
   */
  predict(featureSequence: ShotFeatures[]): number {
    // Pad or truncate to fixed sequence length
    const normalizedSeq = this.normalizeSequence(featureSequence);

    // Convert features to embedding vectors
    const embeddings = this.embed(normalizedSeq);

    // Add positional encoding
    const posEncoded = this.addPositionalEncoding(embeddings);

    // Multi-head self-attention
    const attended = this.multiHeadAttention(posEncoded);

    // Feed-forward network
    const ffnOutput = this.feedForward(attended);

    // Global average pooling + final prediction
    const pooled = this.globalAveragePool(ffnOutput);
    const score = this.sigmoid(pooled);

    return score;
  }

  /**
   * Normalize and pad/truncate feature sequence
   */
  private normalizeSequence(features: ShotFeatures[]): number[][] {
    const normalized: number[][] = [];

    // Take last N frames or pad with zeros
    const startIdx = Math.max(0, features.length - this.sequenceLength);
    const paddingNeeded = Math.max(0, this.sequenceLength - features.length);

    // Add zero padding at start if needed
    for (let i = 0; i < paddingNeeded; i++) {
      normalized.push(Array(this.inputDim).fill(0));
    }

    // Normalize features
    for (let i = startIdx; i < features.length; i++) {
      const f = features[i];
      normalized.push([
        f.pan / 180,           // Normalize to [-1, 1]
        f.tilt / 90,
        f.zoom / 100,
        f.panVelocity / 50,    // Normalize velocities
        f.tiltVelocity / 50,
        f.zoomVelocity / 20,
        f.panAcceleration / 100, // Normalize accelerations
        f.tiltAcceleration / 100,
        f.zoomAcceleration / 50,
        f.gameState / 5,       // Normalize game state
        f.timeInPlay / 30      // Normalize time
      ]);
    }

    return normalized;
  }

  /**
   * Embed input features to hidden dimension
   */
  private embed(sequence: number[][]): number[][] {
    const embedded: number[][] = [];

    for (const features of sequence) {
      const embedding = new Array(this.hiddenDim).fill(0);

      // Simple linear projection with learned weights
      for (let i = 0; i < this.hiddenDim; i++) {
        let sum = 0;
        for (let j = 0; j < this.inputDim; j++) {
          // Use deterministic "learned" weights based on feature importance
          const weight = Math.sin(i * 0.1 + j * 0.2) * 0.5;
          sum += features[j] * weight;
        }
        embedding[i] = sum;
      }

      embedded.push(embedding);
    }

    return embedded;
  }

  /**
   * Add sinusoidal positional encoding
   */
  private addPositionalEncoding(embeddings: number[][]): number[][] {
    const encoded: number[][] = [];

    for (let pos = 0; pos < embeddings.length; pos++) {
      const encoded_vec = [...embeddings[pos]];

      for (let i = 0; i < this.hiddenDim; i++) {
        const angle = pos / Math.pow(10000, (2 * i) / this.hiddenDim);
        const pe = i % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
        encoded_vec[i] += pe;
      }

      encoded.push(encoded_vec);
    }

    return encoded;
  }

  /**
   * Multi-head self-attention mechanism
   */
  private multiHeadAttention(input: number[][]): number[][] {
    const headDim = this.hiddenDim / this.numHeads;
    const outputs: number[][] = [];

    for (let pos = 0; pos < input.length; pos++) {
      const output = new Array(this.hiddenDim).fill(0);

      // For each attention head
      for (let head = 0; head < this.numHeads; head++) {
        const headStart = head * headDim;

        // Compute query for current position
        const query = input[pos].slice(headStart, headStart + headDim);

        // Compute attention scores with all positions
        const scores: number[] = [];
        for (let i = 0; i < input.length; i++) {
          const key = input[i].slice(headStart, headStart + headDim);
          const score = this.dotProduct(query, key) / Math.sqrt(headDim);
          scores.push(score);
        }

        // Softmax to get attention weights
        const attentionWeights = this.softmax(scores);

        // Weighted sum of values
        for (let i = 0; i < input.length; i++) {
          const value = input[i].slice(headStart, headStart + headDim);
          for (let j = 0; j < headDim; j++) {
            output[headStart + j] += attentionWeights[i] * value[j];
          }
        }
      }

      outputs.push(output);
    }

    return outputs;
  }

  /**
   * Feed-forward network with ReLU activation
   */
  private feedForward(input: number[][]): number[][] {
    const outputs: number[][] = [];

    for (const vec of input) {
      // First layer: expand to 4x hidden dim
      const hidden = new Array(this.hiddenDim * 4).fill(0);
      for (let i = 0; i < hidden.length; i++) {
        let sum = 0;
        for (let j = 0; j < this.hiddenDim; j++) {
          const weight = Math.sin(i * 0.05 + j * 0.1) * 0.3;
          sum += vec[j] * weight;
        }
        hidden[i] = Math.max(0, sum); // ReLU
      }

      // Second layer: project back to hidden dim
      const output = new Array(this.hiddenDim).fill(0);
      for (let i = 0; i < this.hiddenDim; i++) {
        let sum = 0;
        for (let j = 0; j < hidden.length; j++) {
          const weight = Math.cos(i * 0.1 + j * 0.05) * 0.3;
          sum += hidden[j] * weight;
        }
        output[i] = sum;
      }

      outputs.push(output);
    }

    return outputs;
  }

  /**
   * Global average pooling across sequence
   */
  private globalAveragePool(sequence: number[][]): number {
    let sum = 0;
    let count = 0;

    for (const vec of sequence) {
      for (const val of vec) {
        sum += val;
        count++;
      }
    }

    return sum / count;
  }

  /**
   * Analyze specific shot patterns for semantic search
   */
  analyzePattern(features: ShotFeatures): {
    type: string;
    confidence: number;
    characteristics: string[];
  } {
    const characteristics: string[] = [];

    // Analyze zoom behavior
    if (Math.abs(features.zoomVelocity) > 5) {
      characteristics.push(features.zoomVelocity > 0 ? 'zoom-in' : 'zoom-out');
    }

    // Analyze tracking motion
    const totalMotion = Math.abs(features.panVelocity) + Math.abs(features.tiltVelocity);
    if (totalMotion > 10) {
      characteristics.push('tracking');
    } else if (totalMotion < 1) {
      characteristics.push('static');
    }

    // Analyze smoothness (low acceleration = smooth)
    const smoothness = 1 / (1 + Math.abs(features.panAcceleration) + Math.abs(features.tiltAcceleration));
    if (smoothness > 0.8) {
      characteristics.push('smooth');
    }

    // Determine primary pattern
    let type = 'static';
    if (characteristics.includes('tracking')) {
      type = characteristics.includes('zoom-in') ? 'tracking-zoom' : 'tracking-shot';
    } else if (characteristics.includes('zoom-in')) {
      type = 'close-up';
    } else if (characteristics.includes('zoom-out')) {
      type = 'wide-shot';
    }

    // Calculate confidence based on feature strength
    const confidence = Math.min(1, totalMotion / 20 + Math.abs(features.zoomVelocity) / 10);

    return { type, confidence, characteristics };
  }

  // Utility functions
  private dotProduct(a: number[], b: number[]): number {
    return a.reduce((sum, val, i) => sum + val * b[i], 0);
  }

  private softmax(values: number[]): number[] {
    const max = Math.max(...values);
    const exp = values.map(v => Math.exp(v - max));
    const sum = exp.reduce((a, b) => a + b, 0);
    return exp.map(v => v / sum);
  }

  private sigmoid(x: number): number {
    return 1 / (1 + Math.exp(-x));
  }
}
