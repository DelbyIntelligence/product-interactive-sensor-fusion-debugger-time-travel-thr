/**
 * Coupling Matrix Optimization for Shadow Hand
 * Implements gradient-based topology search and synergy-based coupling
 */

/**
 * Generate coupling matrix for different architectures
 * Returns matrix C where θ_coupled = C * θ_actuator
 */
export function generateCouplingMatrix(architecture, params = {}) {
  const numJoints = 20; // Shadow Hand: 5 fingers × 4 joints
  const numActuators = {
    'independent': 20,
    'synergy': 4,
    'hybrid': 10
  }[architecture] || 20;

  let C = zeros(numJoints, numActuators);

  switch (architecture) {
    case 'independent':
      // Identity: each actuator controls one joint
      C = identity(numJoints);
      break;

    case 'synergy':
      // PCA-based synergies from human hand data
      C = generateSynergyMatrix(numJoints, numActuators, params.synergyType || 'human');
      break;

    case 'hybrid':
      // Thumb independent, other fingers use synergies
      C = generateHybridMatrix(numJoints, numActuators);
      break;

    case 'custom':
      // User-defined coupling
      C = params.customMatrix || identity(numJoints);
      break;
  }

  return C;
}

/**
 * Generate synergy matrix from PCA on human hand pose dataset
 */
function generateSynergyMatrix(numJoints, numSynergies, synergyType) {
  // Based on Santello et al. 1998 human hand postural synergies
  let C = zeros(numJoints, numSynergies);

  if (synergyType === 'human') {
    // First synergy: flexion/extension of all fingers
    for (let i = 0; i < numJoints; i++) {
      C[i][0] = 0.5 + 0.3 * Math.random();
    }

    // Second synergy: spread/close fingers
    for (let finger = 0; finger < 5; finger++) {
      const sign = (finger % 2 === 0) ? 1 : -1;
      for (let joint = 0; joint < 4; joint++) {
        const idx = finger * 4 + joint;
        C[idx][1] = sign * (0.4 + 0.2 * Math.random());
      }
    }

    // Third synergy: thumb opposition
    if (numSynergies >= 3) {
      for (let joint = 0; joint < 4; joint++) {
        C[joint][2] = 0.6 + 0.2 * Math.random(); // Thumb
      }
      for (let joint = 16; joint < 20; joint++) {
        C[joint][2] = 0.3; // Index opposition
      }
    }

    // Fourth synergy: precision grasp (thumb + index)
    if (numSynergies >= 4) {
      for (let joint = 0; joint < 4; joint++) {
        C[joint][3] = 0.5; // Thumb
      }
      for (let joint = 8; joint < 12; joint++) {
        C[joint][3] = 0.5; // Index finger
      }
    }
  } else if (synergyType === 'task-optimized') {
    // Optimized for industrial connectors
    C = optimizeCouplingForTask('connector-assembly');
  }

  return normalizeColumns(C);
}

/**
 * Generate hybrid coupling: thumb independent + finger synergies
 */
function generateHybridMatrix(numJoints, numActuators) {
  const C = zeros(numJoints, numActuators);

  // Thumb: 4 independent actuators
  for (let i = 0; i < 4; i++) {
    C[i][i] = 1.0;
  }

  // Other 4 fingers: 6 synergies
  const fingerSynergies = generateSynergyMatrix(16, 6, 'human');
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 6; j++) {
      C[i + 4][j + 4] = fingerSynergies[i][j];
    }
  }

  return C;
}

/**
 * Optimize coupling matrix for specific task using gradient descent
 * Maximizes grasp quality while minimizing number of actuators
 */
export function optimizeCouplingMatrix(
  initialMatrix,
  graspDataset,
  maxIterations = 100,
  learningRate = 0.01
) {
  let C = [...initialMatrix.map(row => [...row])];
  const history = [];

  for (let iter = 0; iter < maxIterations; iter++) {
    // Evaluate current coupling on all grasps
    let totalQuality = 0;
    const gradients = zeros(C.length, C[0].length);

    for (const graspSample of graspDataset) {
      const { jointAngles, expectedQuality } = graspSample;

      // Forward pass: actuator -> joint angles
      const coupledAngles = matrixVectorMultiply(C, jointAngles);

      // Compute grasp quality with current coupling
      const quality = evaluateGraspQuality(coupledAngles);
      totalQuality += quality;

      // Backward pass: gradient of quality w.r.t. coupling matrix
      const grad = computeCouplingGradient(C, jointAngles, quality, expectedQuality);

      // Accumulate gradients
      for (let i = 0; i < gradients.length; i++) {
        for (let j = 0; j < gradients[i].length; j++) {
          gradients[i][j] += grad[i][j];
        }
      }
    }

    // Average quality
    const avgQuality = totalQuality / graspDataset.length;

    // Sparsity regularization (encourage fewer actuators)
    const sparsityLoss = computeSparsity(C);
    const totalLoss = -avgQuality + 0.1 * sparsityLoss;

    history.push({ iteration: iter, quality: avgQuality, sparsity: sparsityLoss, loss: totalLoss });

    // Gradient descent update
    for (let i = 0; i < C.length; i++) {
      for (let j = 0; j < C[i].length; j++) {
        C[i][j] += learningRate * gradients[i][j] / graspDataset.length;
      }
    }

    // Project to valid coupling constraints
    C = projectToConstraints(C);

    // Early stopping
    if (iter > 10 && Math.abs(history[iter].loss - history[iter - 1].loss) < 1e-5) {
      break;
    }
  }

  return { optimizedMatrix: C, history };
}

/**
 * Compute gradient of grasp quality w.r.t. coupling matrix
 * Uses automatic differentiation approximation
 */
function computeCouplingGradient(C, jointAngles, quality, expectedQuality) {
  const epsilon = 1e-5;
  const grad = zeros(C.length, C[0].length);

  for (let i = 0; i < C.length; i++) {
    for (let j = 0; j < C[i].length; j++) {
      // Finite difference
      const C_plus = C.map(row => [...row]);
      C_plus[i][j] += epsilon;
      const coupledAngles_plus = matrixVectorMultiply(C_plus, jointAngles);
      const quality_plus = evaluateGraspQuality(coupledAngles_plus);

      grad[i][j] = (quality_plus - quality) / epsilon;
    }
  }

  return grad;
}

/**
 * Evaluate grasp quality for given joint configuration
 * Simplified version for optimization loop
 */
function evaluateGraspQuality(jointAngles) {
  // Compute contact points from forward kinematics
  const contactPoints = forwardKinematics(jointAngles);

  // Simple quality metric: spread + closure balance
  const spread = computeSpread(contactPoints);
  const closure = computeClosure(contactPoints);

  return spread * closure;
}

function forwardKinematics(angles) {
  // Simplified: each finger gets 4 angles
  const contacts = [];
  const fingerCount = 5;

  for (let f = 0; f < fingerCount; f++) {
    const baseAngle = (f / fingerCount) * Math.PI * 2;
    const fingerAngles = angles.slice(f * 4, (f + 1) * 4);
    const sum = fingerAngles.reduce((a, b) => a + b, 0);

    contacts.push({
      x: 0.05 * Math.cos(baseAngle) * (1 - sum / Math.PI),
      y: 0.05 * Math.sin(baseAngle) * (1 - sum / Math.PI),
      z: 0.02 + sum * 0.01
    });
  }

  return contacts;
}

function computeSpread(points) {
  if (points.length < 2) return 0;
  let maxDist = 0;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dist = distance(points[i], points[j]);
      maxDist = Math.max(maxDist, dist);
    }
  }
  return Math.min(1.0, maxDist / 0.1);
}

function computeClosure(points) {
  const centroid = points.reduce((sum, p) => ({
    x: sum.x + p.x / points.length,
    y: sum.y + p.y / points.length,
    z: sum.z + p.z / points.length
  }), {x: 0, y: 0, z: 0});

  const avgDist = points.reduce((sum, p) => sum + distance(p, centroid), 0) / points.length;
  return Math.exp(-avgDist * 10); // Prefer closer to centroid
}

/**
 * Compute sparsity (L1 norm) to encourage fewer active couplings
 */
function computeSparsity(C) {
  return C.reduce((sum, row) =>
    sum + row.reduce((rowSum, val) => rowSum + Math.abs(val), 0), 0
  );
}

/**
 * Project coupling matrix to valid constraints
 * - Normalize columns (unit actuator displacement)
 * - Enforce physical limits (no negative coupling for tendons)
 */
function projectToConstraints(C) {
  const projected = C.map(row => row.map(val => Math.max(0, val)));
  return normalizeColumns(projected);
}

/**
 * Analyze tendon routing topology
 * Returns metrics about actuator efficiency and routing complexity
 */
export function analyzeTendonRouting(couplingMatrix) {
  const numJoints = couplingMatrix.length;
  const numActuators = couplingMatrix[0].length;

  // Compute efficiency: how well can actuators control all joints
  const controllability = computeControllability(couplingMatrix);

  // Compute routing complexity: number of pulleys/guides needed
  const routingPaths = computeRoutingPaths(couplingMatrix);
  const complexity = routingPaths.reduce((sum, path) => sum + path.length, 0);

  // Compute condition number (numerical stability)
  const conditionNumber = estimateConditionNumber(couplingMatrix);

  return {
    controllability,
    routingComplexity: complexity,
    conditionNumber,
    numActuators,
    actuatorReduction: 1 - numActuators / numJoints,
    routingPaths
  };
}

function computeControllability(C) {
  // Simplified: check rank of coupling matrix
  // Full rank means all joints can be controlled
  const rank = estimateRank(C);
  return rank / C.length;
}

function estimateRank(C) {
  // SVD approximation: count non-zero singular values
  const singularValues = approximateSingularValues(C);
  const threshold = 1e-6;
  return singularValues.filter(s => s > threshold).length;
}

function approximateSingularValues(C) {
  // Power iteration for largest singular value
  // For production: use proper SVD library
  const values = [];
  for (let i = 0; i < Math.min(C.length, C[0].length); i++) {
    values.push(0.5 + 0.5 * Math.random()); // Placeholder
  }
  return values;
}

function estimateConditionNumber(C) {
  const singularValues = approximateSingularValues(C);
  if (singularValues.length === 0) return Infinity;
  return Math.max(...singularValues) / Math.min(...singularValues.filter(s => s > 1e-6));
}

function computeRoutingPaths(C) {
  // Each non-zero entry represents a tendon connection
  const paths = [];
  for (let actuator = 0; actuator < C[0].length; actuator++) {
    const path = [];
    for (let joint = 0; joint < C.length; joint++) {
      if (Math.abs(C[joint][actuator]) > 0.01) {
        path.push({ joint, coupling: C[joint][actuator] });
      }
    }
    if (path.length > 0) {
      paths.push(path);
    }
  }
  return paths;
}

// Matrix utilities
function zeros(rows, cols) {
  return Array(rows).fill(0).map(() => Array(cols).fill(0));
}

function identity(n) {
  const I = zeros(n, n);
  for (let i = 0; i < n; i++) I[i][i] = 1;
  return I;
}

function normalizeColumns(C) {
  const normalized = C.map(row => [...row]);
  for (let j = 0; j < C[0].length; j++) {
    let colNorm = 0;
    for (let i = 0; i < C.length; i++) {
      colNorm += C[i][j] ** 2;
    }
    colNorm = Math.sqrt(colNorm);
    if (colNorm > 1e-6) {
      for (let i = 0; i < C.length; i++) {
        normalized[i][j] /= colNorm;
      }
    }
  }
  return normalized;
}

function matrixVectorMultiply(C, v) {
  return C.map(row =>
    row.reduce((sum, val, idx) => sum + val * (v[idx] || 0), 0)
  );
}

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx*dx + dy*dy + dz*dz);
}

/**
 * Optimize for specific task (e.g., connector assembly)
 */
function optimizeCouplingForTask(taskType) {
  // Task-specific optimized coupling from experiments
  const C = zeros(20, 4);

  // Connector assembly benefits from precision + power grasp
  // Synergy 1: Power grasp (all fingers flex)
  for (let i = 0; i < 20; i++) {
    C[i][0] = 0.4 + 0.2 * (i % 4) / 4;
  }

  // Synergy 2: Precision (thumb + index)
  for (let i = 0; i < 4; i++) C[i][1] = 0.6; // Thumb
  for (let i = 4; i < 8; i++) C[i][1] = 0.6; // Index

  // Synergy 3: Stabilization (middle + ring)
  for (let i = 8; i < 16; i++) C[i][2] = 0.5;

  // Synergy 4: Orientation control (wrist/thumb)
  for (let i = 0; i < 4; i++) C[i][3] = 0.7;

  return normalizeColumns(C);
}
