// Material models for soft robotics FEM simulation

import { Matrix3, computeGreenStrain } from '../utils/mathUtils';

/**
 * Neo-Hookean hyperelastic material model
 * Strain energy density: W = (μ/2)(I₁ - 3) - μ ln(J) + (λ/2)(ln(J))²
 * where I₁ = tr(C) is the first invariant and J = det(F) is the volume ratio
 */
export class NeoHookeanMaterial {
  constructor(youngsModulus, poissonRatio) {
    this.E = youngsModulus; // Young's modulus (Pa)
    this.nu = poissonRatio; // Poisson's ratio

    // Lamé parameters
    this.mu = this.E / (2 * (1 + this.nu)); // Shear modulus
    this.lambda = (this.E * this.nu) / ((1 + this.nu) * (1 - 2 * this.nu)); // First Lamé parameter
  }

  /**
   * Compute strain energy density
   * @param {Matrix3} F - Deformation gradient
   * @returns {number} - Strain energy per unit volume
   */
  computeStrainEnergy(F) {
    const C = F.transpose().multiply(F); // Right Cauchy-Green tensor
    const I1 = C.trace(); // First invariant
    const J = F.determinant(); // Jacobian (volume ratio)

    if (J <= 0) return Infinity; // Invalid deformation

    const lnJ = Math.log(J);

    // Neo-Hookean strain energy
    const W = (this.mu / 2) * (I1 - 3) - this.mu * lnJ + (this.lambda / 2) * lnJ * lnJ;

    return W;
  }

  /**
   * Compute first Piola-Kirchhoff stress tensor P
   * P = ∂W/∂F
   */
  computeStress(F) {
    const J = F.determinant();
    if (J <= 0) {
      // Return zero stress for invalid deformation
      return new Matrix3();
    }

    const lnJ = Math.log(J);
    const Finv = F.inverse();
    const FinvT = Finv.transpose();

    // P = μ(F - F^(-T)) + λ ln(J) F^(-T)
    const term1 = F.elements.map((val, i) => this.mu * (val - FinvT.elements[i]));
    const term2 = FinvT.elements.map(val => this.lambda * lnJ * val);

    return new Matrix3(
      term1.map((val, i) => val + term2[i])
    );
  }

  /**
   * Compute elastic forces from stress
   */
  computeElasticForces(nodes, elements, restVolumes) {
    const forces = nodes.map(() => ({ x: 0, y: 0, z: 0 }));

    elements.forEach((elem, elemIdx) => {
      const nodeIndices = elem.nodes;
      const restPos = nodeIndices.map(i => nodes[i].restPos);
      const currentPos = nodeIndices.map(i => nodes[i].pos);

      // Compute deformation gradient
      const F = this.computeDeformationGradient(restPos, currentPos);

      // Compute stress
      const P = this.computeStress(F);

      // Compute forces on each node (simplified)
      const volume = restVolumes[elemIdx];
      const force = P.multiplyVector({ x: 1, y: 1, z: 1 }).scale(volume / 4);

      nodeIndices.forEach(nodeIdx => {
        forces[nodeIdx].x -= force.x;
        forces[nodeIdx].y -= force.y;
        forces[nodeIdx].z -= force.z;
      });
    });

    return forces;
  }

  computeDeformationGradient(restPos, currentPos) {
    // Simplified deformation gradient computation for tetrahedral element
    // In a real FEM code, this would use shape function derivatives

    const dr = [
      { x: currentPos[1].x - currentPos[0].x, y: currentPos[1].y - currentPos[0].y, z: currentPos[1].z - currentPos[0].z },
      { x: currentPos[2].x - currentPos[0].x, y: currentPos[2].y - currentPos[0].y, z: currentPos[2].z - currentPos[0].z },
      { x: currentPos[3].x - currentPos[0].x, y: currentPos[3].y - currentPos[0].y, z: currentPos[3].z - currentPos[0].z }
    ];

    const dR = [
      { x: restPos[1].x - restPos[0].x, y: restPos[1].y - restPos[0].y, z: restPos[1].z - restPos[0].z },
      { x: restPos[2].x - restPos[0].x, y: restPos[2].y - restPos[0].y, z: restPos[2].z - restPos[0].z },
      { x: restPos[3].x - restPos[0].x, y: restPos[3].y - restPos[0].y, z: restPos[3].z - restPos[0].z }
    ];

    // F = dr * dR^(-1)
    // Simplified: assume small deformations
    const scale = 0.1;
    return new Matrix3([
      1 + dr[0].x * scale, dr[1].x * scale, dr[2].x * scale,
      dr[0].y * scale, 1 + dr[1].y * scale, dr[2].y * scale,
      dr[0].z * scale, dr[1].z * scale, 1 + dr[2].z * scale
    ]);
  }
}

/**
 * Pneumatic pressure model for soft gripper
 */
export class PneumaticPressureModel {
  constructor(maxPressure = 50000) { // 50 kPa
    this.maxPressure = maxPressure;
    this.currentPressure = 0;
  }

  setPressure(pressure) {
    this.currentPressure = Math.max(0, Math.min(this.maxPressure, pressure));
  }

  /**
   * Compute pressure forces on surface elements
   */
  computePressureForces(surfaceNodes, surfaceNormals) {
    return surfaceNodes.map((node, i) => {
      const normal = surfaceNormals[i];
      const area = node.area || 0.01; // Surface area associated with node

      return {
        x: normal.x * this.currentPressure * area,
        y: normal.y * this.currentPressure * area,
        z: normal.z * this.currentPressure * area
      };
    });
  }
}

/**
 * Variable stiffness material with spatial variation
 */
export class VariableStiffnessMaterial {
  constructor(baseYoungsModulus, stiffnessMap) {
    this.baseE = baseYoungsModulus;
    this.stiffnessMap = stiffnessMap; // 2D array of stiffness values
    this.poissonRatio = 0.45; // Near-incompressible for soft materials
  }

  /**
   * Get Young's modulus at a specific location
   */
  getYoungsModulus(x, y, z) {
    // Map 3D position to 2D stiffness map
    const u = Math.floor((x + 1) / 2 * (this.stiffnessMap.length - 1));
    const v = Math.floor((y + 1) / 2 * (this.stiffnessMap[0].length - 1));

    const mapValue = this.stiffnessMap[Math.max(0, Math.min(u, this.stiffnessMap.length - 1))]
                                      [Math.max(0, Math.min(v, this.stiffnessMap[0].length - 1))];

    // Map stiffness value (0-1) to Young's modulus range (10 kPa - 1 MPa)
    return 10000 + mapValue * 990000;
  }

  /**
   * Create Neo-Hookean material for a specific element
   */
  createLocalMaterial(centerPos) {
    const E = this.getYoungsModulus(centerPos.x, centerPos.y, centerPos.z);
    return new NeoHookeanMaterial(E, this.poissonRatio);
  }
}
