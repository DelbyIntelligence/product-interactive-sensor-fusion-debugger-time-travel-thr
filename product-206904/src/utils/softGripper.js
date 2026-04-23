/**
 * Soft Gripper FEM Simulation and Topology Optimization
 * Neo-Hookean material model with penalty contact
 * SIMP (Solid Isotropic Material with Penalization) topology optimization
 */

import * as THREE from 'three';

// Material properties
const YOUNGS_MODULUS = 1e6; // Pa (soft silicone)
const POISSON_RATIO = 0.48; // Nearly incompressible
const DENSITY = 1100; // kg/m^3
const CONTACT_STIFFNESS = 1e5; // Penalty contact

// Gripper geometry
const GRIPPER_WIDTH = 0.08; // 8cm
const GRIPPER_LENGTH = 0.12; // 12cm
const GRIPPER_THICKNESS = 0.02; // 2cm
const NUM_CHAMBERS = 3;

/**
 * FEM Mesh for soft gripper
 */
class FEMMesh {
  constructor(resolution = 20) {
    this.resolution = resolution;
    this.nodes = [];
    this.elements = [];

    this._generateMesh();
    this._computeMassMatrix();
  }

  _generateMesh() {
    const nx = this.resolution;
    const ny = Math.floor(this.resolution * GRIPPER_LENGTH / GRIPPER_WIDTH);
    const nz = Math.floor(this.resolution * GRIPPER_THICKNESS / GRIPPER_WIDTH);

    // Generate nodes
    for (let k = 0; k <= nz; k++) {
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          this.nodes.push({
            position: new THREE.Vector3(
              i / nx * GRIPPER_WIDTH - GRIPPER_WIDTH / 2,
              j / ny * GRIPPER_LENGTH,
              k / nz * GRIPPER_THICKNESS - GRIPPER_THICKNESS / 2
            ),
            velocity: new THREE.Vector3(0, 0, 0),
            force: new THREE.Vector3(0, 0, 0),
            mass: 0,
            fixed: j === 0 // Fix base
          });
        }
      }
    }

    // Generate hexahedral elements
    for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const idx = (k * (ny + 1) + j) * (nx + 1) + i;
          this.elements.push({
            nodes: [
              idx, idx + 1, idx + (nx + 1) + 1, idx + (nx + 1),
              idx + (nx + 1) * (ny + 1),
              idx + (nx + 1) * (ny + 1) + 1,
              idx + (nx + 1) * (ny + 1) + (nx + 1) + 1,
              idx + (nx + 1) * (ny + 1) + (nx + 1)
            ],
            density: 1.0, // For topology optimization
            chamberID: Math.floor(j / ny * NUM_CHAMBERS)
          });
        }
      }
    }
  }

  _computeMassMatrix() {
    const elementVolume = (GRIPPER_WIDTH / this.resolution) *
                         (GRIPPER_LENGTH / (this.resolution * GRIPPER_LENGTH / GRIPPER_WIDTH)) *
                         (GRIPPER_THICKNESS / (this.resolution * GRIPPER_THICKNESS / GRIPPER_WIDTH));

    const massPerNode = DENSITY * elementVolume / 8; // 8 nodes per hex

    for (const element of this.elements) {
      for (const nodeIdx of element.nodes) {
        this.nodes[nodeIdx].mass += massPerNode * element.density;
      }
    }
  }

  clone() {
    const cloned = new FEMMesh(this.resolution);
    cloned.nodes = this.nodes.map(n => ({
      position: n.position.clone(),
      velocity: n.velocity.clone(),
      force: n.force.clone(),
      mass: n.mass,
      fixed: n.fixed
    }));
    cloned.elements = this.elements.map(e => ({
      nodes: [...e.nodes],
      density: e.density,
      chamberID: e.chamberID
    }));
    return cloned;
  }
}

/**
 * Neo-Hookean material model
 */
class NeoHookeanMaterial {
  constructor() {
    this.E = YOUNGS_MODULUS;
    this.nu = POISSON_RATIO;

    // Lamé parameters
    this.mu = this.E / (2 * (1 + this.nu));
    this.lambda = this.E * this.nu / ((1 + this.nu) * (1 - 2 * this.nu));
  }

  computeStress(F) {
    // F is deformation gradient (3x3)
    // Neo-Hookean: W = (mu/2)(tr(C) - 3) - mu*ln(J) + (lambda/2)*ln(J)^2
    // where C = F^T * F, J = det(F)

    const J = this._determinant(F);
    const C = this._matmul(this._transpose(F), F);
    const trC = C[0][0] + C[1][1] + C[2][2];

    // First Piola-Kirchhoff stress
    const P = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0]
    ];

    const Finv = this._inverse(F);
    const FinvT = this._transpose(Finv);

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        P[i][j] = this.mu * F[i][j] +
                  (this.lambda * Math.log(J) - this.mu) * FinvT[i][j];
      }
    }

    return P;
  }

  _determinant(M) {
    return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
           M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
           M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  }

  _transpose(M) {
    return [
      [M[0][0], M[1][0], M[2][0]],
      [M[0][1], M[1][1], M[2][1]],
      [M[0][2], M[1][2], M[2][2]]
    ];
  }

  _matmul(A, B) {
    const result = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 3; k++) {
          result[i][j] += A[i][k] * B[k][j];
        }
      }
    }
    return result;
  }

  _inverse(M) {
    const det = this._determinant(M);
    const invDet = 1 / det;

    return [
      [
        invDet * (M[1][1] * M[2][2] - M[1][2] * M[2][1]),
        invDet * (M[0][2] * M[2][1] - M[0][1] * M[2][2]),
        invDet * (M[0][1] * M[1][2] - M[0][2] * M[1][1])
      ],
      [
        invDet * (M[1][2] * M[2][0] - M[1][0] * M[2][2]),
        invDet * (M[0][0] * M[2][2] - M[0][2] * M[2][0]),
        invDet * (M[0][2] * M[1][0] - M[0][0] * M[1][2])
      ],
      [
        invDet * (M[1][0] * M[2][1] - M[1][1] * M[2][0]),
        invDet * (M[0][1] * M[2][0] - M[0][0] * M[2][1]),
        invDet * (M[0][0] * M[1][1] - M[0][1] * M[1][0])
      ]
    ];
  }
}

/**
 * FEM Simulator with explicit time integration
 */
export class FEMSimulator {
  constructor(mesh) {
    this.mesh = mesh;
    this.material = new NeoHookeanMaterial();
    this.dt = 0.001; // 1ms timestep
    this.time = 0;
    this.chamberPressures = Array(NUM_CHAMBERS).fill(0);
  }

  /**
   * Single simulation step
   */
  step() {
    // Reset forces
    for (const node of this.mesh.nodes) {
      node.force.set(0, 0, 0);
    }

    // Compute internal forces
    this._computeInternalForces();

    // Apply pneumatic pressure
    this._applyPneumaticForces();

    // Explicit integration (semi-implicit Euler)
    for (const node of this.mesh.nodes) {
      if (!node.fixed && node.mass > 0) {
        // v = v + dt * f / m
        node.velocity.addScaledVector(node.force, this.dt / node.mass);

        // Damping
        node.velocity.multiplyScalar(0.99);

        // x = x + dt * v
        node.position.addScaledVector(node.velocity, this.dt);
      }
    }

    this.time += this.dt;
  }

  _computeInternalForces() {
    for (const element of this.elements) {
      if (element.density < 0.1) continue; // Skip void elements in topology opt

      // Compute deformation gradient (simplified for hex element)
      const nodes = element.nodes.map(idx => this.mesh.nodes[idx]);

      // Reference configuration
      const X0 = nodes[0].position;
      const dX1 = nodes[1].position.clone().sub(X0);
      const dX3 = nodes[3].position.clone().sub(X0);
      const dX4 = nodes[4].position.clone().sub(X0);

      // Deformation gradient approximation
      const F = [
        [dX1.x, dX3.x, dX4.x],
        [dX1.y, dX3.y, dX4.y],
        [dX1.z, dX3.z, dX4.z]
      ];

      // Compute stress
      const P = this.material.computeStress(F);

      // Distribute forces to nodes (simplified)
      const elementForce = new THREE.Vector3(
        -(P[0][0] + P[0][1] + P[0][2]),
        -(P[1][0] + P[1][1] + P[1][2]),
        -(P[2][0] + P[2][1] + P[2][2])
      );

      for (const nodeIdx of element.nodes) {
        this.mesh.nodes[nodeIdx].force.add(elementForce.clone().multiplyScalar(0.125));
      }
    }
  }

  _applyPneumaticForces() {
    for (const element of this.mesh.elements) {
      const pressure = this.chamberPressures[element.chamberID];
      if (pressure > 0) {
        // Apply pressure force to element nodes (outward normal)
        const nodes = element.nodes.map(idx => this.mesh.nodes[idx]);

        // Simplified: assume pressure acts in +z direction
        const pressureForce = new THREE.Vector3(0, 0, pressure * 0.0001);

        for (const nodeIdx of element.nodes) {
          this.mesh.nodes[nodeIdx].force.add(pressureForce);
        }
      }
    }
  }

  setPressure(chamberID, pressure) {
    this.chamberPressures[chamberID] = pressure;
  }

  getPressures() {
    return this.chamberPressures;
  }

  reset() {
    this.time = 0;
    this.chamberPressures.fill(0);
    for (const node of this.mesh.nodes) {
      node.velocity.set(0, 0, 0);
    }
  }
}

/**
 * Topology Optimizer using SIMP method
 * Minimizes L2 distance between glove pressure and gripper contact forces
 */
export class TopologyOptimizer {
  constructor() {
    this.targetPressure = null;
    this.mesh = new FEMMesh(15);
    this.simulator = new FEMSimulator(this.mesh);
    this.iteration = 0;
    this.objectiveHistory = [];
  }

  /**
   * Set target pressure distribution from glove
   */
  setTarget(glovePressure) {
    this.targetPressure = glovePressure.map(z => ({
      location: z.location,
      pressure: z.pressure
    }));
  }

  /**
   * Run single optimization iteration
   */
  optimize() {
    if (!this.targetPressure) return;

    // Current objective value
    const objective = this._computeObjective();
    this.objectiveHistory.push(objective);

    // Compute sensitivity via finite differences
    const sensitivities = this._computeSensitivities();

    // Update density distribution
    this._updateDensities(sensitivities);

    // Enforce constraints (connectivity, volume)
    this._enforceConstraints();

    this.iteration++;

    return {
      iteration: this.iteration,
      objective: objective,
      convergence: this._checkConvergence()
    };
  }

  _computeObjective() {
    // Simulate current design
    for (let i = 0; i < 50; i++) {
      this.simulator.step();
    }

    // Compute contact forces at gripper surface
    const gripperForces = this._getContactForces();

    // L2 distance to target
    let error = 0;
    for (let i = 0; i < Math.min(gripperForces.length, this.targetPressure.length); i++) {
      const diff = gripperForces[i] - this.targetPressure[i].pressure;
      error += diff * diff;
    }

    return Math.sqrt(error);
  }

  _getContactForces() {
    // Extract forces from gripper tip nodes
    const tipNodes = this.mesh.nodes.filter(n =>
      n.position.y > GRIPPER_LENGTH * 0.8
    );

    return tipNodes.map(n => n.force.length());
  }

  _computeSensitivities() {
    const sensitivities = [];
    const epsilon = 0.01;

    for (let i = 0; i < this.mesh.elements.length; i++) {
      const element = this.mesh.elements[i];
      const originalDensity = element.density;

      // Finite difference
      element.density = Math.min(1, originalDensity + epsilon);
      const objPlus = this._computeObjective();

      element.density = Math.max(0, originalDensity - epsilon);
      const objMinus = this._computeObjective();

      element.density = originalDensity;

      sensitivities.push((objPlus - objMinus) / (2 * epsilon));
    }

    return sensitivities;
  }

  _updateDensities(sensitivities) {
    const learningRate = 0.01;

    for (let i = 0; i < this.mesh.elements.length; i++) {
      const element = this.mesh.elements[i];

      // Gradient descent
      element.density -= learningRate * sensitivities[i];

      // SIMP penalization
      element.density = Math.pow(element.density, 3);

      // Clamp to [0, 1]
      element.density = Math.max(0, Math.min(1, element.density));
    }
  }

  _enforceConstraints() {
    // Volume constraint: maintain 50% material
    const avgDensity = this.mesh.elements.reduce((sum, e) => sum + e.density, 0) / this.mesh.elements.length;
    const targetVolume = 0.5;

    if (avgDensity < targetVolume - 0.05) {
      // Scale up densities
      for (const element of this.mesh.elements) {
        element.density *= 1.01;
      }
    } else if (avgDensity > targetVolume + 0.05) {
      // Scale down densities
      for (const element of this.mesh.elements) {
        element.density *= 0.99;
      }
    }

    // Clamp
    for (const element of this.mesh.elements) {
      element.density = Math.max(0, Math.min(1, element.density));
    }
  }

  _checkConvergence() {
    if (this.objectiveHistory.length < 10) return false;

    const recent = this.objectiveHistory.slice(-10);
    const variance = this._variance(recent);

    return variance < 0.01;
  }

  _variance(arr) {
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((sum, val) => sum + (val - mean) ** 2, 0) / arr.length;
  }

  getMesh() {
    return this.mesh;
  }

  getProgress() {
    return {
      iteration: this.iteration,
      objective: this.objectiveHistory[this.objectiveHistory.length - 1] || 0,
      objectiveHistory: this.objectiveHistory,
      converged: this._checkConvergence()
    };
  }

  reset() {
    this.iteration = 0;
    this.objectiveHistory = [];
    this.mesh = new FEMMesh(15);
    this.simulator = new FEMSimulator(this.mesh);
  }
}

export { FEMMesh, NUM_CHAMBERS };
