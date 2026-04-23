// Finite Element Method solver for soft gripper deformation

import { Vector3, conjugateGradientSolve } from '../utils/mathUtils';
import { NeoHookeanMaterial, PneumaticPressureModel } from './materialModels';

export class FEMSolver {
  constructor(mesh, material) {
    this.mesh = mesh; // { nodes, elements }
    this.material = material;
    this.pressureModel = new PneumaticPressureModel();
    this.dt = 0.01; // Time step
    this.damping = 0.95; // Velocity damping
    this.gravity = new Vector3(0, -9.81, 0);
  }

  /**
   * Initialize solver state
   */
  initialize() {
    this.mesh.nodes.forEach(node => {
      if (!node.velocity) {
        node.velocity = new Vector3(0, 0, 0);
      }
      if (!node.force) {
        node.force = new Vector3(0, 0, 0);
      }
      if (!node.mass) {
        node.mass = 0.001; // kg
      }
      if (!node.fixed) {
        node.fixed = false;
      }
    });

    // Compute rest volumes
    this.restVolumes = this.mesh.elements.map(elem => this.computeElementVolume(elem));
  }

  /**
   * Single time step of FEM simulation
   */
  step(pressure = 0) {
    this.pressureModel.setPressure(pressure);

    // Clear forces
    this.mesh.nodes.forEach(node => {
      node.force = new Vector3(0, 0, 0);
    });

    // Compute elastic forces from Neo-Hookean material
    this.computeElasticForces();

    // Add pneumatic pressure forces
    this.computePneumaticForces();

    // Add gravity
    this.mesh.nodes.forEach(node => {
      if (!node.fixed) {
        node.force = node.force.add(this.gravity.scale(node.mass));
      }
    });

    // Semi-implicit Euler integration
    this.mesh.nodes.forEach(node => {
      if (!node.fixed) {
        // v = v + dt * f/m
        const acceleration = node.force.scale(1 / node.mass);
        node.velocity = node.velocity.add(acceleration.scale(this.dt));

        // Apply damping
        node.velocity = node.velocity.scale(this.damping);

        // x = x + dt * v
        node.pos = node.pos.add(node.velocity.scale(this.dt));
      }
    });

    return this.computeDeformationMetrics();
  }

  /**
   * Compute elastic forces using Neo-Hookean material model
   */
  computeElasticForces() {
    this.mesh.elements.forEach((elem, elemIdx) => {
      const nodes = elem.nodes.map(idx => this.mesh.nodes[idx]);
      const restPos = nodes.map(n => n.restPos);
      const currentPos = nodes.map(n => n.pos);

      // Get element center for variable stiffness
      const center = this.computeElementCenter(currentPos);
      const localMaterial = this.material.createLocalMaterial(center);

      // Compute deformation gradient
      const F = localMaterial.computeDeformationGradient(restPos, currentPos);

      // Compute stress tensor
      const P = localMaterial.computeStress(F);

      // Distribute forces to nodes (simplified)
      const volume = this.restVolumes[elemIdx];
      elem.nodes.forEach(nodeIdx => {
        const node = this.mesh.nodes[nodeIdx];
        if (!node.fixed) {
          // Force contribution (simplified - real FEM uses shape functions)
          const forceContribution = P.multiplyVector(new Vector3(1, 1, 1)).scale(-volume / 4);
          node.force = node.force.add(forceContribution);
        }
      });
    });
  }

  /**
   * Compute pneumatic pressure forces on surface nodes
   */
  computePneumaticForces() {
    const surfaceNodes = this.mesh.nodes.filter(n => n.isSurface);

    surfaceNodes.forEach(node => {
      if (!node.fixed && node.normal) {
        const area = 0.01; // m²
        const pressureForce = node.normal.scale(this.pressureModel.currentPressure * area);
        node.force = node.force.add(pressureForce);
      }
    });
  }

  /**
   * Compute element volume using tetrahedral formula
   */
  computeElementVolume(elem) {
    const nodes = elem.nodes.map(idx => this.mesh.nodes[idx]);
    const p0 = nodes[0].restPos;
    const p1 = nodes[1].restPos;
    const p2 = nodes[2].restPos;
    const p3 = nodes[3].restPos;

    // V = |det([p1-p0, p2-p0, p3-p0])| / 6
    const a = p1.sub(p0);
    const b = p2.sub(p0);
    const c = p3.sub(p0);

    const volume = Math.abs(a.cross(b).dot(c)) / 6;
    return volume;
  }

  /**
   * Compute element center
   */
  computeElementCenter(positions) {
    const sum = positions.reduce((acc, p) => acc.add(p), new Vector3(0, 0, 0));
    return sum.scale(1 / positions.length);
  }

  /**
   * Compute deformation metrics for visualization
   */
  computeDeformationMetrics() {
    let totalStrain = 0;
    let maxStrain = 0;
    const strainPerNode = [];

    this.mesh.nodes.forEach(node => {
      const displacement = node.pos.sub(node.restPos);
      const strain = displacement.length();
      totalStrain += strain;
      maxStrain = Math.max(maxStrain, strain);
      strainPerNode.push(strain);
    });

    const avgStrain = totalStrain / this.mesh.nodes.length;

    // Compute total elastic energy
    let totalEnergy = 0;
    this.mesh.elements.forEach((elem, elemIdx) => {
      const nodes = elem.nodes.map(idx => this.mesh.nodes[idx]);
      const restPos = nodes.map(n => n.restPos);
      const currentPos = nodes.map(n => n.pos);

      const center = this.computeElementCenter(currentPos);
      const localMaterial = this.material.createLocalMaterial(center);
      const F = localMaterial.computeDeformationGradient(restPos, currentPos);

      const strainEnergy = localMaterial.computeStrainEnergy(F);
      totalEnergy += strainEnergy * this.restVolumes[elemIdx];
    });

    return {
      avgStrain,
      maxStrain,
      strainPerNode,
      totalEnergy,
      pressure: this.pressureModel.currentPressure
    };
  }

  /**
   * Run simulation for multiple steps
   */
  simulate(numSteps, pressureProfile) {
    const history = [];

    for (let i = 0; i < numSteps; i++) {
      const pressure = pressureProfile(i / numSteps);
      const metrics = this.step(pressure);
      history.push({
        step: i,
        metrics,
        nodePositions: this.mesh.nodes.map(n => n.pos.clone())
      });
    }

    return history;
  }

  /**
   * Reset simulation to initial state
   */
  reset() {
    this.mesh.nodes.forEach(node => {
      node.pos = node.restPos.clone();
      node.velocity = new Vector3(0, 0, 0);
      node.force = new Vector3(0, 0, 0);
    });
  }

  /**
   * Get current mesh state for rendering
   */
  getMeshState() {
    return {
      vertices: this.mesh.nodes.map(n => [n.pos.x, n.pos.y, n.pos.z]).flat(),
      indices: this.mesh.elements.map(e => e.nodes).flat(),
      strains: this.computeDeformationMetrics().strainPerNode
    };
  }
}

/**
 * Static FEM solver using linear elasticity (faster for quasi-static problems)
 */
export class StaticFEMSolver {
  constructor(mesh, material) {
    this.mesh = mesh;
    this.material = material;
  }

  /**
   * Solve static equilibrium K*u = f
   * where K is stiffness matrix, u is displacement, f is force
   */
  solve(externalForces) {
    const n = this.mesh.nodes.length;
    const dof = 3 * n; // 3 DOF per node

    // Assemble stiffness matrix (simplified)
    const K = this.assembleStiffnessMatrix();

    // Assemble force vector
    const f = new Array(dof).fill(0);
    externalForces.forEach((force, nodeIdx) => {
      f[nodeIdx * 3 + 0] = force.x;
      f[nodeIdx * 3 + 1] = force.y;
      f[nodeIdx * 3 + 2] = force.z;
    });

    // Apply boundary conditions (fix bottom nodes)
    this.applyBoundaryConditions(K, f);

    // Solve using conjugate gradient
    const u0 = new Array(dof).fill(0);
    const u = conjugateGradientSolve(K, f, u0, 500, 1e-4);

    // Update node positions
    this.mesh.nodes.forEach((node, i) => {
      if (!node.fixed) {
        node.pos = new Vector3(
          node.restPos.x + u[i * 3 + 0],
          node.restPos.y + u[i * 3 + 1],
          node.restPos.z + u[i * 3 + 2]
        );
      }
    });

    return u;
  }

  assembleStiffnessMatrix() {
    const n = this.mesh.nodes.length;
    const dof = 3 * n;
    const K = Array(dof).fill(0).map(() => Array(dof).fill(0));

    // Simplified stiffness assembly
    this.mesh.elements.forEach(elem => {
      const elemK = this.computeElementStiffness(elem);

      elem.nodes.forEach((ni, i) => {
        elem.nodes.forEach((nj, j) => {
          for (let di = 0; di < 3; di++) {
            for (let dj = 0; dj < 3; dj++) {
              K[ni * 3 + di][nj * 3 + dj] += elemK[i * 3 + di][j * 3 + dj];
            }
          }
        });
      });
    });

    return K;
  }

  computeElementStiffness(elem) {
    // Simplified element stiffness matrix for tetrahedral element
    const size = 12; // 4 nodes * 3 DOF
    const Ke = Array(size).fill(0).map(() => Array(size).fill(0));

    const E = 50000; // Young's modulus (simplified)
    const scale = E * 0.0001;

    // Diagonal stiffness (simplified)
    for (let i = 0; i < size; i++) {
      Ke[i][i] = scale;
      if (i < size - 3) {
        Ke[i][i + 3] = -scale * 0.3;
        Ke[i + 3][i] = -scale * 0.3;
      }
    }

    return Ke;
  }

  applyBoundaryConditions(K, f) {
    this.mesh.nodes.forEach((node, i) => {
      if (node.fixed) {
        for (let d = 0; d < 3; d++) {
          const idx = i * 3 + d;
          K[idx] = K[idx].map((_, j) => (j === idx ? 1 : 0));
          f[idx] = 0;
        }
      }
    });
  }
}
