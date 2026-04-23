/**
 * Grasp quality metrics for soft robotic manipulation
 * Analytical metrics for evaluating grasp success
 */

/**
 * Calculate total contact area between gripper and object
 * @param {Array} contacts - Array of contact points
 * @param {Object} fabricMesh - Fabric mesh
 * @returns {number} - Contact area
 */
export function calculateContactArea(contacts, fabricMesh) {
  if (contacts.length === 0) return 0;

  // Approximate contact area from number of contacts and average spacing
  const contactNodes = new Set(contacts.map(c => c.fabricNode));
  const numContacts = contactNodes.size;

  // Estimate area per node from mesh
  const totalMeshArea = estimateMeshArea(fabricMesh);
  const areaPerNode = totalMeshArea / fabricMesh.nodes.length;

  return numContacts * areaPerNode;
}

/**
 * Estimate total mesh area
 */
function estimateMeshArea(mesh) {
  let totalArea = 0;
  for (const elem of mesh.elements) {
    const [i0, i1, i2] = elem.nodes;
    const n0 = mesh.nodes[i0];
    const n1 = mesh.nodes[i1];
    const n2 = mesh.nodes[i2];

    const area = 0.5 * Math.abs(
      (n1.x - n0.x) * (n2.y - n0.y) - (n2.x - n0.x) * (n1.y - n0.y)
    );
    totalArea += area;
  }
  return totalArea;
}

/**
 * Calculate pressure distribution uniformity
 * Lower coefficient of variation indicates more uniform grasp
 * @param {Array} contacts - Array of contact points
 * @returns {Object} - {mean, std, uniformity}
 */
export function calculatePressureUniformity(contacts) {
  if (contacts.length === 0) {
    return { mean: 0, std: 0, uniformity: 0 };
  }

  const forces = contacts.map(c => c.force);
  const mean = forces.reduce((sum, f) => sum + f, 0) / forces.length;

  const variance = forces.reduce((sum, f) => sum + (f - mean) ** 2, 0) / forces.length;
  const std = Math.sqrt(variance);

  // Uniformity score: 1 - CV (coefficient of variation)
  const cv = mean > 0 ? std / mean : 0;
  const uniformity = Math.max(0, 1 - cv);

  return { mean, std, uniformity };
}

/**
 * Calculate wrapping index - measures how well gripper encloses object
 * @param {Object} gripperMesh - Gripper mesh
 * @param {Object} fabricMesh - Fabric mesh
 * @returns {number} - Wrapping index [0, 1]
 */
export function calculateWrappingIndex(gripperMesh, fabricMesh) {
  // Calculate centroid of fabric
  const fabricCentroid = calculateCentroid(fabricMesh);

  // For each fabric point, check how many gripper points are around it
  const angles = [];

  for (const fabricNode of fabricMesh.nodes) {
    const gripperAngles = gripperMesh.nodes.map(gripperNode => {
      const dx = gripperNode.x - fabricNode.x;
      const dy = gripperNode.y - fabricNode.y;
      return Math.atan2(dy, dx);
    });

    // Sort angles
    gripperAngles.sort((a, b) => a - b);

    // Find maximum angular gap
    let maxGap = 0;
    for (let i = 0; i < gripperAngles.length; i++) {
      const next = (i + 1) % gripperAngles.length;
      let gap = gripperAngles[next] - gripperAngles[i];
      if (gap < 0) gap += 2 * Math.PI;
      maxGap = Math.max(maxGap, gap);
    }

    // Wrapping score: 1 - (maxGap / 2π)
    angles.push(1 - maxGap / (2 * Math.PI));
  }

  // Average wrapping across all fabric nodes
  return angles.reduce((sum, a) => sum + a, 0) / angles.length;
}

/**
 * Calculate mesh centroid
 */
function calculateCentroid(mesh) {
  let cx = 0, cy = 0;
  for (const node of mesh.nodes) {
    cx += node.x;
    cy += node.y;
  }
  return [cx / mesh.nodes.length, cy / mesh.nodes.length];
}

/**
 * Calculate grasp force closure
 * Checks if contact forces can resist arbitrary external forces
 * @param {Array} contacts - Array of contact points
 * @param {Object} fabricMesh - Fabric mesh
 * @returns {boolean} - Whether grasp achieves force closure
 */
export function checkForceClosure(contacts, fabricMesh) {
  if (contacts.length < 3) return false;

  // Simplified force closure check: contacts should span multiple directions
  const centroid = calculateCentroid(fabricMesh);

  // Calculate contact directions
  const directions = contacts.map(c => {
    const node = fabricMesh.nodes[c.fabricNode];
    const dx = node.x - centroid[0];
    const dy = node.y - centroid[1];
    const len = Math.sqrt(dx * dx + dy * dy);
    return len > 1e-6 ? [dx / len, dy / len] : [0, 1];
  });

  // Check angular distribution
  const angles = directions.map(([dx, dy]) => Math.atan2(dy, dx));
  angles.sort((a, b) => a - b);

  // Check for sufficient angular coverage (at least 180 degrees)
  let maxGap = 0;
  for (let i = 0; i < angles.length; i++) {
    const next = (i + 1) % angles.length;
    let gap = angles[next] - angles[i];
    if (gap < 0) gap += 2 * Math.PI;
    maxGap = Math.max(maxGap, gap);
  }

  return maxGap < Math.PI; // No gap larger than 180°
}

/**
 * Calculate grasp stiffness - resistance to perturbations
 * @param {Array} contacts - Contact points
 * @param {Object} fabricMesh - Fabric mesh
 * @returns {number} - Grasp stiffness estimate
 */
export function calculateGraspStiffness(contacts, fabricMesh) {
  if (contacts.length === 0) return 0;

  // Sum of contact forces weighted by distance to centroid
  const centroid = calculateCentroid(fabricMesh);
  let totalStiffness = 0;

  for (const contact of contacts) {
    const node = fabricMesh.nodes[contact.fabricNode];
    const dx = node.x - centroid[0];
    const dy = node.y - centroid[1];
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Stiffness contribution: force * distance (moment arm)
    totalStiffness += contact.force * dist;
  }

  return totalStiffness;
}

/**
 * Calculate fabric deformation metric
 * Measures how much the fabric has deformed
 * @param {Object} fabricMesh - Current fabric mesh
 * @returns {Object} - {maxStrain, avgStrain}
 */
export function calculateFabricDeformation(fabricMesh) {
  let maxStrain = 0;
  let totalStrain = 0;
  let count = 0;

  for (const node of fabricMesh.nodes) {
    const dx = node.x - node.x0;
    const dy = node.y - node.y0;
    const displacement = Math.sqrt(dx * dx + dy * dy);

    // Approximate strain as displacement / reference length
    const refLength = 1.0; // Simplified
    const strain = displacement / refLength;

    maxStrain = Math.max(maxStrain, strain);
    totalStrain += strain;
    count++;
  }

  return {
    maxStrain,
    avgStrain: count > 0 ? totalStrain / count : 0
  };
}

/**
 * Composite grasp quality score
 * Combines multiple metrics into overall score [0, 100]
 * @param {Object} simulationResult - Result from FEM simulation
 * @returns {Object} - Detailed metrics and overall score
 */
export function evaluateGraspQuality(simulationResult) {
  const { finalState, contactHistory } = simulationResult;
  const { contacts, gripperMesh, fabricMesh } = finalState;

  // Calculate individual metrics
  const contactArea = calculateContactArea(contacts, fabricMesh);
  const pressureUniformity = calculatePressureUniformity(contacts);
  const wrappingIndex = calculateWrappingIndex(gripperMesh, fabricMesh);
  const forceClosure = checkForceClosure(contacts, fabricMesh);
  const stiffness = calculateGraspStiffness(contacts, fabricMesh);
  const deformation = calculateFabricDeformation(fabricMesh);

  // Normalize metrics to [0, 1]
  const normalizedContactArea = Math.min(1, contactArea / 10); // 10 is reference
  const normalizedWrapping = wrappingIndex;
  const normalizedUniformity = pressureUniformity.uniformity;
  const normalizedStiffness = Math.min(1, stiffness / 100); // 100 is reference

  // Weighted combination
  const weights = {
    contactArea: 0.25,
    wrapping: 0.25,
    uniformity: 0.20,
    forceClosure: 0.15,
    stiffness: 0.15
  };

  const overallScore = (
    weights.contactArea * normalizedContactArea +
    weights.wrapping * normalizedWrapping +
    weights.uniformity * normalizedUniformity +
    weights.forceClosure * (forceClosure ? 1 : 0) +
    weights.stiffness * normalizedStiffness
  ) * 100;

  return {
    overallScore: Math.round(overallScore),
    metrics: {
      contactArea: Math.round(contactArea * 10) / 10,
      wrappingIndex: Math.round(wrappingIndex * 100) / 100,
      pressureUniformity: Math.round(pressureUniformity.uniformity * 100) / 100,
      forceClosure,
      stiffness: Math.round(stiffness * 10) / 10,
      deformation: {
        maxStrain: Math.round(deformation.maxStrain * 100) / 100,
        avgStrain: Math.round(deformation.avgStrain * 100) / 100
      },
      numContacts: contacts.length
    },
    contactHistory
  };
}

/**
 * Compare two gripper designs
 * @param {Object} result1 - First grasp evaluation
 * @param {Object} result2 - Second grasp evaluation
 * @returns {string} - Winner ('gripper1', 'gripper2', or 'tie')
 */
export function compareGrippers(result1, result2) {
  const score1 = result1.overallScore;
  const score2 = result2.overallScore;

  const diff = Math.abs(score1 - score2);
  if (diff < 5) return 'tie';

  return score1 > score2 ? 'gripper1' : 'gripper2';
}
