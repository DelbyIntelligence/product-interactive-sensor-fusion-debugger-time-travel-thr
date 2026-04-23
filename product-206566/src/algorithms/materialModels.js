/**
 * Material constitutive models for soft robotics simulation
 * Implements hyperelastic models for soft grippers and orthotropic models for fabrics
 */

/**
 * Neo-Hookean hyperelastic material model (simplified Mooney-Rivlin)
 * Used for soft silicone gripper fingers
 *
 * @param {Object} deformationGradient - F tensor components
 * @param {number} C10 - Material parameter (shear modulus / 2)
 * @param {number} D1 - Material parameter (bulk modulus)
 * @returns {Object} - {stress, energy}
 */
export function neoHookeanModel(deformationGradient, C10, D1) {
  const { F11, F12, F21, F22 } = deformationGradient;

  // Calculate deformation invariants
  const J = F11 * F22 - F12 * F21; // Determinant (volume change)
  const C11 = F11 * F11 + F21 * F21; // Right Cauchy-Green tensor
  const C22 = F12 * F12 + F22 * F22;
  const C12 = F11 * F12 + F21 * F22;

  const I1 = C11 + C22; // First invariant
  const I1_bar = I1 / Math.pow(J, 2/3); // Deviatoric first invariant

  // Strain energy density
  const W = C10 * (I1_bar - 2) + (1 / D1) * Math.pow(J - 1, 2);

  // Calculate 2nd Piola-Kirchhoff stress tensor
  // Simplified for 2D plane stress
  const factor = 2 * C10 / Math.pow(J, 2/3);
  const pressure = 2 / D1 * (J - 1);

  const S11 = factor * (1 - I1_bar / 3) + pressure * J;
  const S22 = factor * (1 - I1_bar / 3) + pressure * J;
  const S12 = 0; // Simplified

  return {
    stress: { S11, S22, S12 },
    energy: W,
    J // Return Jacobian for volume tracking
  };
}

/**
 * Convert material durometer (Shore A) to Neo-Hookean parameters
 * @param {number} durometer - Shore A hardness (0-100)
 * @returns {Object} - {C10, D1}
 */
export function durometerToNeoHookean(durometer) {
  // Empirical correlation: Shore A to shear modulus (MPa)
  // G ≈ exp(0.0235 * durometer - 2.0)
  const G = Math.exp(0.0235 * durometer - 2.0);
  const C10 = G / 2;

  // Assume nearly incompressible (Poisson's ratio ≈ 0.48)
  const K = G * 100; // Bulk modulus >> shear modulus
  const D1 = 2 / K;

  return { C10, D1 };
}

/**
 * Orthotropic fabric material model
 * Different stiffness in warp and weft directions
 *
 * @param {Object} strain - {e11, e22, e12} strain components
 * @param {Object} params - {E1, E2, G12, nu12} material parameters
 * @returns {Object} - {stress, energy}
 */
export function orthotropicFabricModel(strain, params) {
  const { e11, e22, e12 } = strain;
  const { E1, E2, G12, nu12 } = params;

  // Compliance matrix for orthotropic material
  const nu21 = nu12 * E2 / E1;
  const delta = 1 - nu12 * nu21;

  // Stiffness matrix
  const Q11 = E1 / delta;
  const Q22 = E2 / delta;
  const Q12 = nu12 * E2 / delta;
  const Q66 = G12;

  // Calculate stress
  const s11 = Q11 * e11 + Q12 * e22;
  const s22 = Q12 * e11 + Q22 * e22;
  const s12 = Q66 * e12;

  // Strain energy density
  const energy = 0.5 * (s11 * e11 + s22 * e22 + 2 * s12 * e12);

  return {
    stress: { s11, s22, s12 },
    energy,
    stiffness: { Q11, Q22, Q12, Q66 }
  };
}

/**
 * Common fabric material properties database
 */
export const FABRIC_MATERIALS = {
  cotton: {
    name: 'Cotton Canvas',
    E1: 100, // MPa (warp direction)
    E2: 80,  // MPa (weft direction)
    G12: 30, // MPa (shear modulus)
    nu12: 0.3, // Poisson's ratio
    density: 0.6, // g/cm³
    friction: 0.5
  },
  polyester: {
    name: 'Polyester Fabric',
    E1: 150,
    E2: 140,
    G12: 50,
    nu12: 0.35,
    density: 0.8,
    friction: 0.4
  },
  nylon: {
    name: 'Nylon Ripstop',
    E1: 200,
    E2: 180,
    G12: 70,
    nu12: 0.38,
    density: 0.7,
    friction: 0.35
  },
  silicone: {
    name: 'Silicone Sheet',
    E1: 5,
    E2: 5,
    G12: 1.8,
    nu12: 0.48,
    density: 1.2,
    friction: 0.6
  }
};

/**
 * Contact penalty method for collision response
 * @param {number} penetration - Penetration depth (negative = contact)
 * @param {number} stiffness - Contact stiffness
 * @param {number} damping - Contact damping
 * @param {number} relativeVelocity - Relative velocity at contact
 * @returns {number} - Contact force magnitude
 */
export function contactPenaltyForce(penetration, stiffness, damping, relativeVelocity) {
  if (penetration >= 0) return 0;

  // Penalty force: F = k * penetration + c * velocity
  const elasticForce = -stiffness * penetration;
  const dampingForce = -damping * relativeVelocity;

  return Math.max(0, elasticForce + dampingForce);
}

/**
 * Friction model (Coulomb friction with regularization)
 * @param {number} normalForce - Normal contact force
 * @param {number} tangentialVelocity - Tangential velocity
 * @param {number} mu - Coefficient of friction
 * @param {number} veps - Regularization velocity
 * @returns {number} - Friction force
 */
export function coulombFriction(normalForce, tangentialVelocity, mu, veps = 0.01) {
  if (normalForce <= 0) return 0;

  // Regularized Coulomb friction
  const v_norm = Math.abs(tangentialVelocity);
  const regularization = v_norm < veps
    ? v_norm / veps
    : 1;

  return mu * normalForce * regularization * Math.sign(tangentialVelocity);
}

/**
 * Calculate deformation gradient from displacement field
 * @param {Object} node - Current node
 * @param {Array} neighbors - Neighboring nodes
 * @param {Array} referencePositions - Reference positions
 * @returns {Object} - Deformation gradient F
 */
export function calculateDeformationGradient(node, neighbors, referencePositions) {
  // Use least-squares to compute gradient
  // ∇u = Σ (u_i - u_0) ⊗ ∇φ_i

  let F11 = 1, F12 = 0, F21 = 0, F22 = 1;

  if (neighbors.length < 3) return { F11, F12, F21, F22 };

  // Simplified: use average of edge-based gradients
  let sumF11 = 0, sumF12 = 0, sumF21 = 0, sumF22 = 0;
  let count = 0;

  for (let i = 0; i < neighbors.length; i++) {
    const n = neighbors[i];
    const ref = referencePositions[i];

    const dx = n.x - node.x;
    const dy = n.y - node.y;
    const dX = ref[0] - referencePositions[0][0];
    const dY = ref[1] - referencePositions[0][1];

    const len = Math.sqrt(dX * dX + dY * dY);
    if (len < 1e-6) continue;

    // Approximate gradient
    sumF11 += dx / dX;
    sumF22 += dy / dY;
    count++;
  }

  if (count > 0) {
    F11 = 1 + sumF11 / count;
    F22 = 1 + sumF22 / count;
  }

  return { F11, F12, F21, F22 };
}

/**
 * Calculate strain tensor from deformation gradient
 * @param {Object} F - Deformation gradient
 * @returns {Object} - Green-Lagrange strain tensor
 */
export function calculateStrain(F) {
  const { F11, F12, F21, F22 } = F;

  // E = 0.5 * (F^T * F - I)
  const e11 = 0.5 * (F11 * F11 + F21 * F21 - 1);
  const e22 = 0.5 * (F12 * F12 + F22 * F22 - 1);
  const e12 = 0.5 * (F11 * F12 + F21 * F22);

  return { e11, e22, e12 };
}

/**
 * Pneumatic actuation model
 * Converts chamber pressure to internal stress
 *
 * @param {number} pressure - Pneumatic pressure (kPa)
 * @param {number} chamberVolume - Chamber volume
 * @param {number} wallThickness - Chamber wall thickness
 * @returns {Object} - {stress, force}
 */
export function pneumaticActuation(pressure, chamberVolume, wallThickness) {
  // Simplified thin-wall pressure vessel theory
  // σ = p * r / t (hoop stress)

  const radius = Math.pow(3 * chamberVolume / (4 * Math.PI), 1/3);
  const hoopStress = pressure * radius / wallThickness;

  // Force per unit length
  const force = pressure * radius;

  return {
    stress: hoopStress,
    force: force,
    strain: hoopStress / 1 // Simplified E = 1 MPa
  };
}

/**
 * Material damping (Rayleigh damping)
 * @param {Object} materialParams - Material parameters
 * @param {number} velocity - Node velocity
 * @returns {number} - Damping force
 */
export function rayleighDamping(materialParams, velocity) {
  const { alpha, beta } = materialParams;
  const { mass, stiffness } = materialParams;

  // C = α * M + β * K
  const dampingCoeff = alpha * mass + beta * stiffness;

  return -dampingCoeff * velocity;
}
