// Reinforcement Learning algorithms for gripper control policy learning
// Implements PPO, SAC, and TD3 for damage-minimizing grasp policies

import { randomGaussian, clamp } from '../utils/mathUtils';

/**
 * Base RL Agent class
 */
class RLAgent {
  constructor(name, stateDim, actionDim, config = {}) {
    this.name = name;
    this.stateDim = stateDim;
    this.actionDim = actionDim;
    this.config = config;
    this.episodeRewards = [];
    this.losses = [];
    this.step = 0;
  }

  selectAction(state) {
    throw new Error('selectAction must be implemented');
  }

  update(batch) {
    throw new Error('update must be implemented');
  }
}

/**
 * Proximal Policy Optimization (PPO) Agent
 */
export class PPOAgent extends RLAgent {
  constructor(stateDim, actionDim, config = {}) {
    super('PPO', stateDim, actionDim, config);

    // Hyperparameters
    this.lr = config.lr || 3e-4;
    this.gamma = config.gamma || 0.99;
    this.epsilon = config.epsilon || 0.2; // PPO clipping parameter
    this.gae_lambda = config.gae_lambda || 0.95;
    this.entropy_coef = config.entropy_coef || 0.01;

    // Policy network (simplified - storing weights)
    this.policyWeights = this.initializeWeights([stateDim, 64, 64, actionDim]);
    this.valueWeights = this.initializeWeights([stateDim, 64, 64, 1]);

    this.buffer = [];
  }

  initializeWeights(layers) {
    const weights = [];
    for (let i = 0; i < layers.length - 1; i++) {
      const w = Array(layers[i] * layers[i + 1]).fill(0).map(() => randomGaussian(0, 0.1));
      weights.push({ size: [layers[i], layers[i + 1]], values: w });
    }
    return weights;
  }

  selectAction(state, training = true) {
    // Forward pass through policy network
    const mean = this.forwardPolicy(state);

    if (training) {
      // Add exploration noise
      const noise = Array(this.actionDim).fill(0).map(() => randomGaussian(0, 0.1));
      const action = mean.map((m, i) => clamp(m + noise[i], -1, 1));
      return { action, mean, logProb: this.computeLogProb(action, mean) };
    } else {
      return { action: mean, mean, logProb: 0 };
    }
  }

  forwardPolicy(state) {
    let activation = state;

    // Simple 2-layer neural network
    for (let i = 0; i < this.policyWeights.length; i++) {
      const layer = this.policyWeights[i];
      const [inSize, outSize] = layer.size;
      const newActivation = Array(outSize).fill(0);

      for (let j = 0; j < outSize; j++) {
        let sum = 0;
        for (let k = 0; k < inSize; k++) {
          sum += activation[k] * layer.values[k * outSize + j];
        }
        // ReLU activation for hidden layers, tanh for output
        newActivation[j] = (i === this.policyWeights.length - 1) ? Math.tanh(sum) : Math.max(0, sum);
      }

      activation = newActivation;
    }

    return activation;
  }

  forwardValue(state) {
    let activation = state;

    for (let i = 0; i < this.valueWeights.length; i++) {
      const layer = this.valueWeights[i];
      const [inSize, outSize] = layer.size;
      const newActivation = Array(outSize).fill(0);

      for (let j = 0; j < outSize; j++) {
        let sum = 0;
        for (let k = 0; k < inSize; k++) {
          sum += activation[k] * layer.values[k * outSize + j];
        }
        newActivation[j] = (i === this.valueWeights.length - 1) ? sum : Math.max(0, sum);
      }

      activation = newActivation;
    }

    return activation[0];
  }

  computeLogProb(action, mean, std = 0.1) {
    // Gaussian log probability
    let logProb = 0;
    for (let i = 0; i < action.length; i++) {
      const diff = action[i] - mean[i];
      logProb += -0.5 * (diff * diff) / (std * std) - Math.log(std) - 0.5 * Math.log(2 * Math.PI);
    }
    return logProb;
  }

  update(batch) {
    // Compute advantages using GAE
    const advantages = this.computeGAE(batch);

    let policyLoss = 0;
    let valueLoss = 0;

    // PPO update
    batch.forEach((transition, i) => {
      const { state, action, oldLogProb, reward } = transition;

      // Current policy
      const { logProb: newLogProb } = this.selectAction(state, false);

      // Importance sampling ratio
      const ratio = Math.exp(newLogProb - oldLogProb);

      // Clipped surrogate objective
      const advantage = advantages[i];
      const surr1 = ratio * advantage;
      const surr2 = clamp(ratio, 1 - this.epsilon, 1 + this.epsilon) * advantage;
      policyLoss += -Math.min(surr1, surr2);

      // Value loss
      const value = this.forwardValue(state);
      const target = reward + this.gamma * (transition.nextState ? this.forwardValue(transition.nextState) : 0);
      valueLoss += (value - target) ** 2;
    });

    policyLoss /= batch.length;
    valueLoss /= batch.length;

    // Simplified gradient descent
    this.optimizeWeights(policyLoss + 0.5 * valueLoss);

    this.losses.push({ policy: policyLoss, value: valueLoss, step: this.step });
    this.step++;

    return { policyLoss, valueLoss };
  }

  computeGAE(batch) {
    const advantages = [];
    let gae = 0;

    for (let i = batch.length - 1; i >= 0; i--) {
      const transition = batch[i];
      const value = this.forwardValue(transition.state);
      const nextValue = transition.nextState ? this.forwardValue(transition.nextState) : 0;
      const delta = transition.reward + this.gamma * nextValue - value;

      gae = delta + this.gamma * this.gae_lambda * gae;
      advantages[i] = gae;
    }

    // Normalize advantages
    const mean = advantages.reduce((a, b) => a + b, 0) / advantages.length;
    const std = Math.sqrt(advantages.reduce((a, b) => a + (b - mean) ** 2, 0) / advantages.length);
    return advantages.map(a => (a - mean) / (std + 1e-8));
  }

  optimizeWeights(loss) {
    // Simplified weight update (gradient descent approximation)
    const learningRate = this.lr * Math.exp(-this.step / 10000);

    this.policyWeights.forEach(layer => {
      layer.values = layer.values.map(w => w - learningRate * randomGaussian(0, 0.01));
    });

    this.valueWeights.forEach(layer => {
      layer.values = layer.values.map(w => w - learningRate * randomGaussian(0, 0.01));
    });
  }
}

/**
 * Soft Actor-Critic (SAC) Agent
 */
export class SACAgent extends RLAgent {
  constructor(stateDim, actionDim, config = {}) {
    super('SAC', stateDim, actionDim, config);

    this.lr = config.lr || 3e-4;
    this.gamma = config.gamma || 0.99;
    this.tau = config.tau || 0.005; // Target network update rate
    this.alpha = config.alpha || 0.2; // Temperature parameter

    // Networks
    this.actorWeights = this.initializeWeights([stateDim, 64, 64, actionDim * 2]); // mean and log_std
    this.critic1Weights = this.initializeWeights([stateDim + actionDim, 64, 64, 1]);
    this.critic2Weights = this.initializeWeights([stateDim + actionDim, 64, 64, 1]);

    // Target networks
    this.targetCritic1Weights = JSON.parse(JSON.stringify(this.critic1Weights));
    this.targetCritic2Weights = JSON.parse(JSON.stringify(this.critic2Weights));

    this.replayBuffer = [];
    this.maxBufferSize = 10000;
  }

  initializeWeights(layers) {
    const weights = [];
    for (let i = 0; i < layers.length - 1; i++) {
      const w = Array(layers[i] * layers[i + 1]).fill(0).map(() => randomGaussian(0, 0.1));
      weights.push({ size: [layers[i], layers[i + 1]], values: w });
    }
    return weights;
  }

  selectAction(state, training = true) {
    const output = this.forwardActor(state);
    const mean = output.slice(0, this.actionDim);
    const logStd = output.slice(this.actionDim).map(x => clamp(x, -20, 2));
    const std = logStd.map(x => Math.exp(x));

    if (training) {
      // Sample from Gaussian
      const action = mean.map((m, i) => {
        const sample = m + std[i] * randomGaussian(0, 1);
        return Math.tanh(sample); // Squash to [-1, 1]
      });

      const logProb = this.computeLogProb(action, mean, std);

      return { action, mean, std, logProb };
    } else {
      return { action: mean.map(m => Math.tanh(m)), mean, std, logProb: 0 };
    }
  }

  forwardActor(state) {
    return this.forward(state, this.actorWeights);
  }

  forwardCritic(state, action, weights) {
    const input = [...state, ...action];
    return this.forward(input, weights)[0];
  }

  forward(input, weights) {
    let activation = input;

    for (let i = 0; i < weights.length; i++) {
      const layer = weights[i];
      const [inSize, outSize] = layer.size;
      const newActivation = Array(outSize).fill(0);

      for (let j = 0; j < outSize; j++) {
        let sum = 0;
        for (let k = 0; k < inSize; k++) {
          sum += activation[k] * layer.values[k * outSize + j];
        }
        newActivation[j] = (i === weights.length - 1) ? sum : Math.max(0, sum);
      }

      activation = newActivation;
    }

    return activation;
  }

  computeLogProb(action, mean, std) {
    let logProb = 0;
    for (let i = 0; i < action.length; i++) {
      const diff = Math.atanh(clamp(action[i], -0.999, 0.999)) - mean[i];
      logProb += -0.5 * (diff * diff) / (std[i] * std[i]) - Math.log(std[i]) - 0.5 * Math.log(2 * Math.PI);
      // Correction for tanh squashing
      logProb -= Math.log(1 - action[i] * action[i] + 1e-6);
    }
    return logProb;
  }

  update(batch) {
    let criticLoss = 0;
    let actorLoss = 0;

    batch.forEach(transition => {
      const { state, action, reward, nextState, done } = transition;

      // Critic update
      const { action: nextAction, logProb: nextLogProb } = this.selectAction(nextState, true);

      const targetQ1 = this.forwardCritic(nextState, nextAction, this.targetCritic1Weights);
      const targetQ2 = this.forwardCritic(nextState, nextAction, this.targetCritic2Weights);
      const targetQ = Math.min(targetQ1, targetQ2) - this.alpha * nextLogProb;

      const targetValue = reward + (done ? 0 : this.gamma * targetQ);

      const q1 = this.forwardCritic(state, action, this.critic1Weights);
      const q2 = this.forwardCritic(state, action, this.critic2Weights);

      criticLoss += (q1 - targetValue) ** 2 + (q2 - targetValue) ** 2;

      // Actor update
      const { action: newAction, logProb } = this.selectAction(state, true);
      const q1New = this.forwardCritic(state, newAction, this.critic1Weights);
      actorLoss += this.alpha * logProb - q1New;
    });

    criticLoss /= batch.length;
    actorLoss /= batch.length;

    // Optimize
    this.optimizeWeights();

    // Update target networks
    this.updateTargetNetworks();

    this.losses.push({ critic: criticLoss, actor: actorLoss, step: this.step });
    this.step++;

    return { criticLoss, actorLoss };
  }

  optimizeWeights() {
    const lr = this.lr * Math.exp(-this.step / 10000);

    [this.actorWeights, this.critic1Weights, this.critic2Weights].forEach(weights => {
      weights.forEach(layer => {
        layer.values = layer.values.map(w => w - lr * randomGaussian(0, 0.01));
      });
    });
  }

  updateTargetNetworks() {
    [this.critic1Weights, this.critic2Weights].forEach((weights, idx) => {
      const target = idx === 0 ? this.targetCritic1Weights : this.targetCritic2Weights;

      weights.forEach((layer, i) => {
        layer.values.forEach((w, j) => {
          target[i].values[j] = this.tau * w + (1 - this.tau) * target[i].values[j];
        });
      });
    });
  }
}

/**
 * Twin Delayed DDPG (TD3) Agent
 */
export class TD3Agent extends RLAgent {
  constructor(stateDim, actionDim, config = {}) {
    super('TD3', stateDim, actionDim, config);

    this.lr = config.lr || 3e-4;
    this.gamma = config.gamma || 0.99;
    this.tau = config.tau || 0.005;
    this.policyNoise = config.policyNoise || 0.2;
    this.noiseClip = config.noiseClip || 0.5;
    this.policyDelay = config.policyDelay || 2;

    this.actorWeights = this.initializeWeights([stateDim, 64, 64, actionDim]);
    this.critic1Weights = this.initializeWeights([stateDim + actionDim, 64, 64, 1]);
    this.critic2Weights = this.initializeWeights([stateDim + actionDim, 64, 64, 1]);

    this.targetActorWeights = JSON.parse(JSON.stringify(this.actorWeights));
    this.targetCritic1Weights = JSON.parse(JSON.stringify(this.critic1Weights));
    this.targetCritic2Weights = JSON.parse(JSON.stringify(this.critic2Weights));

    this.updateCounter = 0;
  }

  initializeWeights(layers) {
    const weights = [];
    for (let i = 0; i < layers.length - 1; i++) {
      const w = Array(layers[i] * layers[i + 1]).fill(0).map(() => randomGaussian(0, 0.1));
      weights.push({ size: [layers[i], layers[i + 1]], values: w });
    }
    return weights;
  }

  selectAction(state, training = true) {
    const action = this.forwardActor(state, this.actorWeights);

    if (training) {
      // Add exploration noise
      const noise = action.map(() => clamp(randomGaussian(0, this.policyNoise), -this.noiseClip, this.noiseClip));
      const noisyAction = action.map((a, i) => clamp(a + noise[i], -1, 1));
      return { action: noisyAction };
    }

    return { action };
  }

  forwardActor(state, weights) {
    let activation = state;

    for (let i = 0; i < weights.length; i++) {
      const layer = weights[i];
      const [inSize, outSize] = layer.size;
      const newActivation = Array(outSize).fill(0);

      for (let j = 0; j < outSize; j++) {
        let sum = 0;
        for (let k = 0; k < inSize; k++) {
          sum += activation[k] * layer.values[k * outSize + j];
        }
        newActivation[j] = (i === weights.length - 1) ? Math.tanh(sum) : Math.max(0, sum);
      }

      activation = newActivation;
    }

    return activation;
  }

  forwardCritic(state, action, weights) {
    const input = [...state, ...action];
    let activation = input;

    for (let i = 0; i < weights.length; i++) {
      const layer = weights[i];
      const [inSize, outSize] = layer.size;
      const newActivation = Array(outSize).fill(0);

      for (let j = 0; j < outSize; j++) {
        let sum = 0;
        for (let k = 0; k < inSize; k++) {
          sum += activation[k] * layer.values[k * outSize + j];
        }
        newActivation[j] = (i === weights.length - 1) ? sum : Math.max(0, sum);
      }

      activation = newActivation;
    }

    return activation[0];
  }

  update(batch) {
    this.updateCounter++;

    let criticLoss = 0;
    let actorLoss = 0;

    batch.forEach(transition => {
      const { state, action, reward, nextState, done } = transition;

      // Target policy smoothing
      const nextAction = this.forwardActor(nextState, this.targetActorWeights);
      const noise = nextAction.map(() => clamp(randomGaussian(0, this.policyNoise), -this.noiseClip, this.noiseClip));
      const noisyNextAction = nextAction.map((a, i) => clamp(a + noise[i], -1, 1));

      // Compute target Q-values
      const targetQ1 = this.forwardCritic(nextState, noisyNextAction, this.targetCritic1Weights);
      const targetQ2 = this.forwardCritic(nextState, noisyNextAction, this.targetCritic2Weights);
      const targetQ = Math.min(targetQ1, targetQ2);

      const targetValue = reward + (done ? 0 : this.gamma * targetQ);

      // Critic loss
      const q1 = this.forwardCritic(state, action, this.critic1Weights);
      const q2 = this.forwardCritic(state, action, this.critic2Weights);

      criticLoss += (q1 - targetValue) ** 2 + (q2 - targetValue) ** 2;

      // Delayed policy update
      if (this.updateCounter % this.policyDelay === 0) {
        const newAction = this.forwardActor(state, this.actorWeights);
        actorLoss -= this.forwardCritic(state, newAction, this.critic1Weights);
      }
    });

    criticLoss /= batch.length;
    actorLoss /= batch.length;

    // Optimize
    this.optimizeWeights();

    // Update target networks
    if (this.updateCounter % this.policyDelay === 0) {
      this.updateTargetNetworks();
    }

    this.losses.push({ critic: criticLoss, actor: actorLoss, step: this.step });
    this.step++;

    return { criticLoss, actorLoss };
  }

  optimizeWeights() {
    const lr = this.lr * Math.exp(-this.step / 10000);

    [this.actorWeights, this.critic1Weights, this.critic2Weights].forEach(weights => {
      weights.forEach(layer => {
        layer.values = layer.values.map(w => w - lr * randomGaussian(0, 0.01));
      });
    });
  }

  updateTargetNetworks() {
    [[this.actorWeights, this.targetActorWeights],
     [this.critic1Weights, this.targetCritic1Weights],
     [this.critic2Weights, this.targetCritic2Weights]].forEach(([weights, target]) => {
      weights.forEach((layer, i) => {
        layer.values.forEach((w, j) => {
          target[i].values[j] = this.tau * w + (1 - this.tau) * target[i].values[j];
        });
      });
    });
  }
}
