/**
 * Finite Element Method solver for soft body contact mechanics
 * Implements nonlinear elasticity with large deformations and contact
 */

import { neoHookeanModel, orthotropicFabricModel, contactPenaltyForce, coulombFriction } from './materialModels.js';
import { pointToSegmentDistance, triangleArea } from './geometryUtils.js';

/**
 * FEM Simulation State
 */
export class FEMSolver {
  constructor(config = {}) {
    this.dt = config.dt || 0.002; // Time step (seconds)
    this.gravity = config.gravity || [0, -9.81]; // m/s²
    this.contactStiffness = config.contactStiffness || 1000;
    this.contactDamping = config.contactDamping || 50;
    this.iterations = config.iterations || 5; // Newton iterations per timestep
    this.contactThreshold = config.contactThreshold || 0.1;

    this.gripperMesh = null;
    this.fabricMesh = null;
    this.gripperMaterial = null;
    this.fabricMaterial = null;

    this.time = 0;
    this.contacts = [];
  }

  /**
   * Initialize simulation with meshes and materials
   */
  initialize(gripperMesh, fabricMesh, gripperMaterial, fabricMaterial) {
    this.gripperMesh = gripperMesh;
    this.fabricMesh = fabricMesh;
    this.gripperMaterial = gripperMaterial;
    this.fabricMaterial = fabricMaterial;

    // Store reference configuration
    this.gripperMesh.nodes.forEach(node => {
      node.x0 = node.x;
      node.y0 = node.y;
      node.mass = this.calculateNodeMass(node, gripperMesh.elements, gripperMaterial.density || 1.0);
    });

    this.fabricMesh.nodes.forEach(node => {
      node.x0 = node.x;
      node.y0 = node.y;
      node.mass = this.calculateNodeMass(node, fabricMesh.elements, fabricMaterial.density || 0.7);
    });
  }

  /**
   * Calculate nodal mass from element volumes
   */
  calculateNodeMass(node, elements, density) {
    let totalArea = 0;
    let contributingElements = 0;

    for (const elem of elements) {
      if (elem.nodes.includes(node.id)) {
        // Find element area (triangle)
        const [i0, i1, i2] = elem.nodes;
        // We need node positions, but simplified: assume unit area contribution
        totalArea += 1.0;
        contributingElements++;
      }
    }

    return contributingElements > 0 ? (totalArea / 3) * density : 0.01;
  }

  /**
   * Single time step integration using semi-implicit Euler
   */
  step(pneumaticPressure = 0) {
    const dt = this.dt;

    // Clear previous contacts
    this.contacts = [];

    // Newton iteration for implicit solve
    for (let iter = 0; iter < this.iterations; iter++) {
      // 1. Calculate internal forces (from material constitutive laws)
      this.calculateInternalForces();

      // 2. Apply pneumatic actuation to gripper
      if (pneumaticPressure > 0) {
        this.applyPneumaticForces(pneumaticPressure);
      }

      // 3. Detect contacts and apply contact forces
      this.detectAndResolveContacts();

      // 4. Apply external forces (gravity)
      this.applyGravity();

      // 5. Update velocities and positions (semi-implicit Euler)
      this.integrateMotion(dt);
    }

    this.time += dt;
  }

  /**
   * Calculate internal forces from hyperelastic stress
   */
  calculateInternalForces() {
    // Reset forces
    this.gripperMesh.nodes.forEach(node => {
      node.fx = 0;
      node.fy = 0;
    });
    this.fabricMesh.nodes.forEach(node => {
      node.fx = 0;
      node.fy = 0;
    });

    // Gripper forces (Neo-Hookean)
    this.calculateElementForces(this.gripperMesh, this.gripperMaterial, 'neoHookean');

    // Fabric forces (Orthotropic)
    this.calculateElementForces(this.fabricMesh, this.fabricMaterial, 'orthotropic');
  }

  /**
   * Calculate forces from element deformation
   */
  calculateElementForces(mesh, material, modelType) {
    for (const elem of mesh.elements) {
      const [i0, i1, i2] = elem.nodes;
      const n0 = mesh.nodes[i0];
      const n1 = mesh.nodes[i1];
      const n2 = mesh.nodes[i2];

      // Calculate deformed and reference areas
      const area = triangleArea([n0.x, n0.y], [n1.x, n1.y], [n2.x, n2.y]);
      const area0 = triangleArea([n0.x0, n0.y0], [n1.x0, n1.y0], [n2.x0, n2.y0]);

      if (area0 < 1e-10) continue;

      // Simplified deformation gradient (average strain)
      const strain_x = ((n1.x - n0.x) / Math.abs(n1.x0 - n0.x0) - 1);
      const strain_y = ((n2.y - n0.y) / Math.abs(n2.y0 - n0.y0) - 1);

      let stress;
      if (modelType === 'neoHookean') {
        const F = {
          F11: 1 + strain_x,
          F12: 0,
          F21: 0,
          F22: 1 + strain_y
        };
        const result = neoHookeanModel(F, material.C10, material.D1);
        stress = result.stress;
      } else {
        const strain = {
          e11: strain_x,
          e22: strain_y,
          e12: 0
        };
        const result = orthotropicFabricModel(strain, material);
        stress = result.stress;
      }

      // Convert stress to nodal forces
      const force_x = stress.S11 * area * 0.1;
      const force_y = stress.S22 * area * 0.1;

      // Distribute forces to nodes (equal distribution)
      const fx_node = -force_x / 3;
      const fy_node = -force_y / 3;

      n0.fx += fx_node;
      n0.fy += fy_node;
      n1.fx += fx_node;
      n1.fy += fy_node;
      n2.fx += fx_node;
      n2.fy += fy_node;
    }
  }

  /**
   * Apply pneumatic actuation forces
   */
  applyPneumaticForces(pressure) {
    // Apply expansion force to gripper nodes
    for (const node of this.gripperMesh.nodes) {
      // Compute outward normal direction (simplified: radial from centroid)
      const centroid = this.calculateMeshCentroid(this.gripperMesh);
      const dx = node.x - centroid[0];
      const dy = node.y - centroid[1];
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 1e-6) {
        const nx = dx / dist;
        const ny = dy / dist;

        // Pressure force magnitude (proportional to chamber pressure)
        const forceMag = pressure * 0.1;

        node.fx += forceMag * nx;
        node.fy += forceMag * ny;
      }
    }
  }

  /**
   * Calculate mesh centroid
   */
  calculateMeshCentroid(mesh) {
    let cx = 0, cy = 0;
    for (const node of mesh.nodes) {
      cx += node.x;
      cy += node.y;
    }
    return [cx / mesh.nodes.length, cy / mesh.nodes.length];
  }

  /**
   * Detect contacts between gripper and fabric
   */
  detectAndResolveContacts() {
    const threshold = this.contactThreshold;

    // Check each fabric node against gripper boundary
    for (const fabricNode of this.fabricMesh.nodes) {
      let minDist = Infinity;
      let closestGripperNode = null;
      let contactNormal = [0, 0];

      // Find closest gripper surface
      for (const gripperNode of this.gripperMesh.nodes) {
        const dx = fabricNode.x - gripperNode.x;
        const dy = fabricNode.y - gripperNode.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < minDist) {
          minDist = dist;
          closestGripperNode = gripperNode;
          contactNormal = dist > 1e-6 ? [dx / dist, dy / dist] : [0, 1];
        }
      }

      // If penetration detected
      if (minDist < threshold && closestGripperNode) {
        const penetration = threshold - minDist;

        // Calculate relative velocity
        const relVel = (fabricNode.vx - closestGripperNode.vx) * contactNormal[0] +
                       (fabricNode.vy - closestGripperNode.vy) * contactNormal[1];

        // Contact force (penalty method)
        const normalForce = contactPenaltyForce(
          -penetration,
          this.contactStiffness,
          this.contactDamping,
          relVel
        );

        // Apply contact forces
        const fx = normalForce * contactNormal[0];
        const fy = normalForce * contactNormal[1];

        fabricNode.fx += fx;
        fabricNode.fy += fy;
        closestGripperNode.fx -= fx;
        closestGripperNode.fy -= fy;

        // Friction
        const tangent = [-contactNormal[1], contactNormal[0]];
        const tangentVel = (fabricNode.vx - closestGripperNode.vx) * tangent[0] +
                          (fabricNode.vy - closestGripperNode.vy) * tangent[1];

        const frictionForce = coulombFriction(
          normalForce,
          tangentVel,
          this.fabricMaterial.friction || 0.5
        );

        fabricNode.fx -= frictionForce * tangent[0];
        fabricNode.fy -= frictionForce * tangent[1];
        closestGripperNode.fx += frictionForce * tangent[0];
        closestGripperNode.fy += frictionForce * tangent[1];

        // Store contact for visualization
        this.contacts.push({
          fabricNode: fabricNode.id,
          gripperNode: closestGripperNode.id,
          force: normalForce,
          penetration: penetration
        });
      }
    }
  }

  /**
   * Apply gravity forces
   */
  applyGravity() {
    for (const node of this.fabricMesh.nodes) {
      node.fx += node.mass * this.gravity[0];
      node.fy += node.mass * this.gravity[1];
    }
  }

  /**
   * Integrate equations of motion
   */
  integrateMotion(dt) {
    // Semi-implicit Euler integration

    // Update gripper (with constraints on some nodes)
    for (const node of this.gripperMesh.nodes) {
      // Apply constraints (e.g., fixed base)
      if (node.fixed) continue;

      // v_{n+1} = v_n + dt * a_n
      const ax = node.fx / node.mass;
      const ay = node.fy / node.mass;

      node.vx += dt * ax;
      node.vy += dt * ay;

      // Apply damping
      node.vx *= 0.99;
      node.vy *= 0.99;

      // x_{n+1} = x_n + dt * v_{n+1}
      node.x += dt * node.vx;
      node.y += dt * node.vy;
    }

    // Update fabric
    for (const node of this.fabricMesh.nodes) {
      const ax = node.fx / node.mass;
      const ay = node.fy / node.mass;

      node.vx += dt * ax;
      node.vy += dt * ay;

      // Apply damping
      node.vx *= 0.98;
      node.vy *= 0.98;

      node.x += dt * node.vx;
      node.y += dt * node.vy;

      // Ground collision
      if (node.y < -5) {
        node.y = -5;
        node.vy = Math.max(0, node.vy);
      }
    }
  }

  /**
   * Get current simulation state
   */
  getState() {
    return {
      time: this.time,
      gripperMesh: this.gripperMesh,
      fabricMesh: this.fabricMesh,
      contacts: this.contacts
    };
  }

  /**
   * Reset simulation
   */
  reset() {
    this.time = 0;
    this.contacts = [];

    // Reset to reference configuration
    if (this.gripperMesh) {
      this.gripperMesh.nodes.forEach(node => {
        node.x = node.x0;
        node.y = node.y0;
        node.vx = 0;
        node.vy = 0;
      });
    }

    if (this.fabricMesh) {
      this.fabricMesh.nodes.forEach(node => {
        node.x = node.x0;
        node.y = node.y0;
        node.vx = 0;
        node.vy = 0;
      });
    }
  }
}

/**
 * Run full grasp simulation and return success metrics
 */
export function simulateGrasp(gripperGeometry, fabricObject, pneumaticPressure, duration = 2.0) {
  const solver = new FEMSolver({
    dt: 0.005,
    contactStiffness: 1500,
    iterations: 3
  });

  solver.initialize(
    gripperGeometry.mesh,
    fabricObject.mesh,
    gripperGeometry.material,
    fabricObject.material
  );

  const steps = Math.floor(duration / solver.dt);
  const contactHistory = [];

  // Run simulation
  for (let i = 0; i < steps; i++) {
    // Ramp up pressure over first 0.5 seconds
    const t = solver.time;
    const pressure = t < 0.5 ? (t / 0.5) * pneumaticPressure : pneumaticPressure;

    solver.step(pressure);

    // Record contact data
    if (i % 10 === 0) {
      contactHistory.push({
        time: solver.time,
        numContacts: solver.contacts.length,
        totalForce: solver.contacts.reduce((sum, c) => sum + c.force, 0)
      });
    }
  }

  return {
    finalState: solver.getState(),
    contactHistory,
    success: contactHistory[contactHistory.length - 1]?.numContacts > 3
  };
}
