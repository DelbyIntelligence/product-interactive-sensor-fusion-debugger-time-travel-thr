/**
 * Postural Synergy Analysis for Shadow Hand
 * PCA-based dimensionality reduction on human hand pose datasets
 */

/**
 * Generate synthetic hand pose dataset based on human grasp taxonomy
 * In production, this would load real motion capture data
 */
export function generateHandPoseDataset(numSamples = 10000) {
  const dataset = [];

  const graspTypes = [
    { name: 'power', distribution: [0.8, 0.7, 0.6, 0.5] },
    { name: 'precision', distribution: [0.6, 0.9, 0.4, 0.3] },
    { name: 'lateral', distribution: [0.7, 0.5, 0.3, 0.2] },
    { name: 'hook', distribution: [0.3, 0.8, 0.8, 0.4] },
    { name: 'tripod', distribution: [0.7, 0.7, 0.5, 0.0] }
  ];

  for (let i = 0; i < numSamples; i++) {
    const graspType = graspTypes[Math.floor(Math.random() * graspTypes.length)];
    const pose = generateGraspPose(graspType);
    dataset.push(pose);
  }

  return dataset;
}

/**
 * Generate single grasp pose with realistic joint correlations
 */
function generateGraspPose(graspType) {
  const pose = [];
  const numFingers = 5;
  const jointsPerFinger = 4;

  for (let finger = 0; finger < numFingers; finger++) {
    const fingerAngles = [];

    for (let joint = 0; joint < jointsPerFinger; joint++) {
      const baseAngle = graspType.distribution[joint] * Math.PI / 2;
      const noise = (Math.random() - 0.5) * 0.3;
      const angle = Math.max(0, Math.min(Math.PI / 2, baseAngle + noise));

      // Joint coupling: distal joints follow proximal
      const coupling = joint > 0 ? fingerAngles[joint - 1] * 0.3 : 0;
      fingerAngles.push(angle + coupling);
    }

    pose.push(...fingerAngles);
  }

  return pose;
}

/**
 * Perform PCA on hand pose dataset
 * Returns principal components (synergies) and explained variance
 */
export function computeSynergies(dataset, numComponents = 4) {
  const numJoints = dataset[0].length;

  // Center the data
  const mean = computeMean(dataset);
  const centeredData = dataset.map(pose =>
    pose.map((angle, i) => angle - mean[i])
  );

  // Compute covariance matrix
  const covariance = computeCovariance(centeredData);

  // Eigendecomposition of covariance matrix
  const { eigenvalues, eigenvectors } = eigenDecomposition(covariance, numComponents);

  // Sort by eigenvalue (descending)
  const sorted = eigenvalues
    .map((val, idx) => ({ value: val, vector: eigenvectors[idx] }))
    .sort((a, b) => b.value - a.value);

  // Compute explained variance
  const totalVariance = eigenvalues.reduce((sum, val) => sum + val, 0);
  const explainedVariance = sorted.map(s => s.value / totalVariance);

  const synergies = sorted.slice(0, numComponents).map(s => s.vector);

  return {
    synergies,
    mean,
    explainedVariance,
    cumulativeVariance: explainedVariance.reduce((acc, val, i) => {
      acc.push((i > 0 ? acc[i-1] : 0) + val);
      return acc;
    }, [])
  };
}

/**
 * Project hand pose onto synergy space
 * Returns synergy coordinates
 */
export function projectToSynergySpace(pose, synergies, mean) {
  const centered = pose.map((angle, i) => angle - mean[i]);
  return synergies.map(synergy =>
    synergy.reduce((sum, weight, i) => sum + weight * centered[i], 0)
  );
}

/**
 * Reconstruct hand pose from synergy coordinates
 */
export function reconstructFromSynergies(synergyCoords, synergies, mean) {
  const reconstructed = Array(mean.length).fill(0);

  for (let i = 0; i < synergyCoords.length; i++) {
    const synergy = synergies[i];
    const coord = synergyCoords[i];

    for (let j = 0; j < synergy.length; j++) {
      reconstructed[j] += coord * synergy[j];
    }
  }

  return reconstructed.map((val, i) => val + mean[i]);
}

/**
 * Analyze synergy patterns and name them
 */
export function analyzeSynergyPatterns(synergies) {
  return synergies.map((synergy, idx) => {
    const pattern = identifyPattern(synergy);
    return {
      index: idx,
      name: pattern.name,
      description: pattern.description,
      dominantFingers: pattern.dominantFingers,
      weights: synergy
    };
  });
}

function identifyPattern(synergy) {
  const numFingers = 5;
  const jointsPerFinger = 4;
  const fingerNames = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];

  // Analyze per-finger contributions
  const fingerContributions = [];
  for (let f = 0; f < numFingers; f++) {
    const fingerWeights = synergy.slice(f * jointsPerFinger, (f + 1) * jointsPerFinger);
    const avgWeight = fingerWeights.reduce((a, b) => a + Math.abs(b), 0) / jointsPerFinger;
    fingerContributions.push({ finger: fingerNames[f], weight: avgWeight });
  }

  fingerContributions.sort((a, b) => b.weight - a.weight);

  // Classify pattern
  const dominant = fingerContributions[0];
  const secondDominant = fingerContributions[1];

  if (dominant.weight > 0.5) {
    // All fingers participate
    if (synergy.every(w => w > 0.3)) {
      return {
        name: 'Power Grasp',
        description: 'All fingers flex together for power grasping',
        dominantFingers: fingerNames
      };
    } else if (secondDominant.weight > 0.4 && dominant.finger === 'Thumb') {
      return {
        name: 'Precision Grasp',
        description: `Thumb opposes ${secondDominant.finger} for precision`,
        dominantFingers: [dominant.finger, secondDominant.finger]
      };
    } else {
      return {
        name: 'Lateral Grasp',
        description: 'Side pinch between thumb and index',
        dominantFingers: ['Thumb', 'Index']
      };
    }
  } else if (Math.abs(synergy[0]) < 0.2) {
    // Thumb inactive - finger spread/hook
    return {
      name: 'Finger Spread',
      description: 'Fingers spread or close without thumb',
      dominantFingers: fingerNames.slice(1)
    };
  } else {
    return {
      name: 'Custom Synergy',
      description: 'Specialized coordination pattern',
      dominantFingers: fingerContributions.slice(0, 2).map(f => f.finger)
    };
  }
}

/**
 * Evaluate synergy quality metrics
 */
export function evaluateSynergyQuality(synergies, dataset) {
  const reconstructionErrors = [];

  const { mean } = computeSynergies(dataset, synergies.length);

  for (const pose of dataset) {
    // Project and reconstruct
    const coords = projectToSynergySpace(pose, synergies, mean);
    const reconstructed = reconstructFromSynergies(coords, synergies, mean);

    // Compute error
    const error = pose.reduce((sum, angle, i) =>
      sum + (angle - reconstructed[i]) ** 2, 0
    );
    reconstructionErrors.push(Math.sqrt(error / pose.length));
  }

  const meanError = reconstructionErrors.reduce((a, b) => a + b, 0) / reconstructionErrors.length;
  const maxError = Math.max(...reconstructionErrors);

  return {
    meanReconstructionError: meanError,
    maxReconstructionError: maxError,
    rmse: Math.sqrt(reconstructionErrors.reduce((sum, e) => sum + e**2, 0) / reconstructionErrors.length)
  };
}

/**
 * Optimize synergies for specific task
 * Uses gradient descent to find synergies that maximize task performance
 */
export function optimizeSynergiesForTask(initialSynergies, taskData, iterations = 100) {
  let synergies = initialSynergies.map(s => [...s]);
  const history = [];

  for (let iter = 0; iter < iterations; iter++) {
    let totalScore = 0;
    const gradients = synergies.map(s => Array(s.length).fill(0));

    for (const sample of taskData) {
      const { targetPose, successMetric } = sample;

      // Forward: project target onto current synergies
      const coords = projectToSynergySpace(targetPose, synergies, Array(20).fill(0));
      const reconstructed = reconstructFromSynergies(coords, synergies, Array(20).fill(0));

      // Compute success for this synergy encoding
      const score = successMetric(reconstructed);
      totalScore += score;

      // Backward: gradient of score w.r.t. synergies (finite difference)
      const epsilon = 0.001;
      for (let s = 0; s < synergies.length; s++) {
        for (let w = 0; w < synergies[s].length; w++) {
          synergies[s][w] += epsilon;
          const coords_plus = projectToSynergySpace(targetPose, synergies, Array(20).fill(0));
          const reconstructed_plus = reconstructFromSynergies(coords_plus, synergies, Array(20).fill(0));
          const score_plus = successMetric(reconstructed_plus);
          synergies[s][w] -= epsilon;

          gradients[s][w] += (score_plus - score) / epsilon;
        }
      }
    }

    const avgScore = totalScore / taskData.length;
    history.push({ iteration: iter, score: avgScore });

    // Gradient ascent
    const learningRate = 0.01;
    for (let s = 0; s < synergies.length; s++) {
      for (let w = 0; w < synergies[s].length; w++) {
        synergies[s][w] += learningRate * gradients[s][w] / taskData.length;
      }
    }

    // Normalize synergies
    synergies = synergies.map(s => {
      const norm = Math.sqrt(s.reduce((sum, w) => sum + w**2, 0));
      return s.map(w => w / norm);
    });
  }

  return { optimizedSynergies: synergies, history };
}

// Statistical utilities

function computeMean(dataset) {
  const numSamples = dataset.length;
  const numDimensions = dataset[0].length;
  const mean = Array(numDimensions).fill(0);

  for (const sample of dataset) {
    for (let i = 0; i < numDimensions; i++) {
      mean[i] += sample[i] / numSamples;
    }
  }

  return mean;
}

function computeCovariance(centeredData) {
  const numSamples = centeredData.length;
  const numDimensions = centeredData[0].length;
  const cov = Array(numDimensions).fill(0).map(() => Array(numDimensions).fill(0));

  for (const sample of centeredData) {
    for (let i = 0; i < numDimensions; i++) {
      for (let j = 0; j < numDimensions; j++) {
        cov[i][j] += sample[i] * sample[j] / numSamples;
      }
    }
  }

  return cov;
}

function eigenDecomposition(matrix, numComponents) {
  // Simplified power iteration for top eigenvalues
  // In production: use proper linear algebra library
  const n = matrix.length;
  const eigenvalues = [];
  const eigenvectors = [];

  for (let k = 0; k < numComponents; k++) {
    let v = Array(n).fill(0).map(() => Math.random());
    let lambda = 0;

    // Power iteration
    for (let iter = 0; iter < 100; iter++) {
      // Normalize
      const norm = Math.sqrt(v.reduce((sum, val) => sum + val**2, 0));
      v = v.map(val => val / norm);

      // Multiply by matrix
      const Av = multiplyMatrixVector(matrix, v);
      lambda = dot(v, Av);

      v = Av;
    }

    eigenvalues.push(lambda);
    eigenvectors.push(v);

    // Deflate matrix for next eigenvector
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        matrix[i][j] -= lambda * v[i] * v[j];
      }
    }
  }

  return { eigenvalues, eigenvectors };
}

function multiplyMatrixVector(M, v) {
  return M.map(row => dot(row, v));
}

function dot(a, b) {
  return a.reduce((sum, val, i) => sum + val * b[i], 0);
}
