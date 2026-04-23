/**
 * Forward Kinematics for Shadow Dexterous Hand
 * 24-DOF articulated hand with realistic link lengths and joint limits
 */

import * as THREE from 'three';

// Shadow Hand specifications (from official docs)
export const SHADOW_HAND_SPEC = {
  fingers: ['thumb', 'index', 'middle', 'ring', 'pinky'],
  jointsPerFinger: 4,

  // Link lengths (meters) - based on Shadow Hand C6 specifications
  linkLengths: {
    thumb: [0.038, 0.032, 0.027, 0.026],
    index: [0.045, 0.025, 0.022, 0.020],
    middle: [0.045, 0.030, 0.025, 0.022],
    ring: [0.045, 0.027, 0.023, 0.020],
    pinky: [0.045, 0.020, 0.018, 0.016]
  },

  // Joint limits (radians)
  jointLimits: {
    MCP: [-0.2, 1.6],  // Metacarpophalangeal
    PIP: [0, 1.6],     // Proximal interphalangeal
    DIP: [0, 1.4],     // Distal interphalangeal
    TIP: [0, 1.2]      // Tip joint
  },

  // Base positions relative to palm center
  basePositions: {
    thumb: { x: -0.02, y: 0, z: 0.03, baseAngle: -Math.PI / 4 },
    index: { x: 0, y: 0, z: 0.02, baseAngle: 0 },
    middle: { x: 0, y: 0, z: 0, baseAngle: 0 },
    ring: { x: 0, y: 0, z: -0.02, baseAngle: 0 },
    pinky: { x: 0, y: 0, z: -0.04, baseAngle: Math.PI / 12 }
  }
};

/**
 * Compute forward kinematics for entire hand
 * Returns fingertip positions and orientations
 */
export function computeHandFK(jointAngles) {
  const fingerNames = SHADOW_HAND_SPEC.fingers;
  const fingertips = {};

  fingerNames.forEach((name, idx) => {
    const fingerAngles = jointAngles.slice(idx * 4, (idx + 1) * 4);
    const tip = computeFingerFK(name, fingerAngles);
    fingertips[name] = tip;
  });

  return fingertips;
}

/**
 * Compute forward kinematics for a single finger
 * Uses standard DH parameters
 */
export function computeFingerFK(fingerName, angles) {
  const linkLengths = SHADOW_HAND_SPEC.linkLengths[fingerName];
  const basePos = SHADOW_HAND_SPEC.basePositions[fingerName];

  // Start at finger base
  let transform = new THREE.Matrix4();
  transform.setPosition(basePos.x, basePos.y, basePos.z);
  transform.multiply(new THREE.Matrix4().makeRotationZ(basePos.baseAngle));

  const jointPositions = [{ ...basePos }];

  // Forward kinematics through each link
  for (let i = 0; i < angles.length; i++) {
    const angle = angles[i];
    const length = linkLengths[i];

    // Rotation about Z-axis (joint flexion)
    const rotation = new THREE.Matrix4().makeRotationZ(angle);
    transform.multiply(rotation);

    // Translation along X-axis (link length)
    const translation = new THREE.Matrix4().makeTranslation(length, 0, 0);
    transform.multiply(translation);

    // Extract current position
    const position = new THREE.Vector3();
    position.setFromMatrixPosition(transform);
    jointPositions.push({
      x: position.x,
      y: position.y,
      z: position.z
    });
  }

  // Extract final transform
  const tipPosition = new THREE.Vector3();
  tipPosition.setFromMatrixPosition(transform);

  const tipOrientation = new THREE.Quaternion();
  tipOrientation.setFromRotationMatrix(transform);

  return {
    position: { x: tipPosition.x, y: tipPosition.y, z: tipPosition.z },
    orientation: tipOrientation,
    jointPositions,
    transform
  };
}

/**
 * Compute inverse kinematics for finger (numerical solution)
 * Finds joint angles that place fingertip at target position
 */
export function computeFingerIK(fingerName, targetPosition, initialAngles) {
  const maxIterations = 50;
  const tolerance = 0.001;
  const alpha = 0.1; // Learning rate

  let angles = [...initialAngles];

  for (let iter = 0; iter < maxIterations; iter++) {
    // Forward kinematics
    const fk = computeFingerFK(fingerName, angles);
    const current = fk.position;

    // Error vector
    const error = {
      x: targetPosition.x - current.x,
      y: targetPosition.y - current.y,
      z: targetPosition.z - current.z
    };

    const errorMag = Math.sqrt(error.x**2 + error.y**2 + error.z**2);

    if (errorMag < tolerance) {
      return { angles, success: true, iterations: iter };
    }

    // Compute Jacobian numerically
    const J = computeFingerJacobian(fingerName, angles);

    // Jacobian transpose method: Δθ = α * J^T * error
    const deltaAngles = multiplyMatrixVector(transpose(J), [error.x, error.y, error.z]);

    // Update angles
    for (let i = 0; i < angles.length; i++) {
      angles[i] += alpha * deltaAngles[i];

      // Enforce joint limits
      const limits = getJointLimits(i);
      angles[i] = Math.max(limits[0], Math.min(limits[1], angles[i]));
    }
  }

  return { angles, success: false, iterations: maxIterations };
}

/**
 * Compute Jacobian matrix for finger
 * J[i][j] = ∂position[i] / ∂angle[j]
 */
export function computeFingerJacobian(fingerName, angles) {
  const epsilon = 0.0001;
  const J = [];

  // Get current position
  const fk0 = computeFingerFK(fingerName, angles);
  const pos0 = fk0.position;

  // Numerical differentiation for each joint
  for (let joint = 0; joint < angles.length; joint++) {
    const perturbedAngles = [...angles];
    perturbedAngles[joint] += epsilon;

    const fk1 = computeFingerFK(fingerName, perturbedAngles);
    const pos1 = fk1.position;

    // Partial derivatives
    J.push([
      (pos1.x - pos0.x) / epsilon,
      (pos1.y - pos0.y) / epsilon,
      (pos1.z - pos0.z) / epsilon
    ]);
  }

  return transpose(J); // Return as 3x4 matrix
}

/**
 * Compute contact points between hand and object
 * Uses simplified collision detection with sphere primitives
 */
export function computeContactPoints(handJointAngles, objectGeometry) {
  const fingertips = computeHandFK(handJointAngles);
  const contacts = [];

  Object.entries(fingertips).forEach(([fingerName, tip]) => {
    const tipPos = tip.position;

    // Check collision with object
    const collision = checkSphereObjectCollision(
      tipPos,
      0.008, // Fingertip radius (8mm)
      objectGeometry
    );

    if (collision.hit) {
      contacts.push({
        finger: fingerName,
        position: collision.point,
        normal: collision.normal,
        depth: collision.depth
      });
    }
  });

  return contacts;
}

/**
 * Check sphere-object collision
 */
function checkSphereObjectCollision(sphereCenter, sphereRadius, objectGeometry) {
  const { type, params } = objectGeometry;

  if (type === 'box') {
    return checkSphereBoxCollision(sphereCenter, sphereRadius, params);
  } else if (type === 'cylinder') {
    return checkSphereCylinderCollision(sphereCenter, sphereRadius, params);
  } else if (type === 'connector') {
    return checkSphereConnectorCollision(sphereCenter, sphereRadius, params);
  }

  return { hit: false };
}

function checkSphereBoxCollision(sphereCenter, sphereRadius, boxParams) {
  const { width, height, depth, position } = boxParams;

  // Find closest point on box to sphere center
  const closestPoint = {
    x: Math.max(position.x - width/2, Math.min(sphereCenter.x, position.x + width/2)),
    y: Math.max(position.y - height/2, Math.min(sphereCenter.y, position.y + height/2)),
    z: Math.max(position.z - depth/2, Math.min(sphereCenter.z, position.z + depth/2))
  };

  const dx = sphereCenter.x - closestPoint.x;
  const dy = sphereCenter.y - closestPoint.y;
  const dz = sphereCenter.z - closestPoint.z;
  const distance = Math.sqrt(dx*dx + dy*dy + dz*dz);

  if (distance < sphereRadius) {
    const normal = distance > 0 ?
      { x: dx/distance, y: dy/distance, z: dz/distance } :
      { x: 0, y: 1, z: 0 };

    return {
      hit: true,
      point: closestPoint,
      normal,
      depth: sphereRadius - distance
    };
  }

  return { hit: false };
}

function checkSphereCylinderCollision(sphereCenter, sphereRadius, cylinderParams) {
  const { radius, height, position } = cylinderParams;

  // Distance from sphere center to cylinder axis
  const dx = sphereCenter.x - position.x;
  const dz = sphereCenter.z - position.z;
  const radialDistance = Math.sqrt(dx*dx + dz*dz);

  // Check if within height bounds
  const yDist = Math.abs(sphereCenter.y - position.y);
  if (yDist > height/2 + sphereRadius) {
    return { hit: false };
  }

  // Check radial collision
  if (radialDistance < radius + sphereRadius) {
    const normal = radialDistance > 0 ?
      { x: dx/radialDistance, y: 0, z: dz/radialDistance } :
      { x: 1, y: 0, z: 0 };

    const contactPoint = {
      x: position.x + normal.x * radius,
      y: sphereCenter.y,
      z: position.z + normal.z * radius
    };

    return {
      hit: true,
      point: contactPoint,
      normal,
      depth: radius + sphereRadius - radialDistance
    };
  }

  return { hit: false };
}

function checkSphereConnectorCollision(sphereCenter, sphereRadius, connectorParams) {
  // Industrial connector: cylinder with mounting flanges
  const { bodyRadius, bodyHeight, flangeRadius, position } = connectorParams;

  // Check collision with main body (cylinder)
  const bodyCollision = checkSphereCylinderCollision(
    sphereCenter,
    sphereRadius,
    { radius: bodyRadius, height: bodyHeight, position }
  );

  if (bodyCollision.hit) return bodyCollision;

  // Check collision with flanges (disks at top/bottom)
  const flangePositions = [
    { ...position, y: position.y + bodyHeight/2 },
    { ...position, y: position.y - bodyHeight/2 }
  ];

  for (const flangePos of flangePositions) {
    const dx = sphereCenter.x - flangePos.x;
    const dz = sphereCenter.z - flangePos.z;
    const radialDist = Math.sqrt(dx*dx + dz*dz);
    const yDist = Math.abs(sphereCenter.y - flangePos.y);

    if (radialDist < flangeRadius && yDist < sphereRadius) {
      return {
        hit: true,
        point: { x: flangePos.x + dx, y: flangePos.y, z: flangePos.z + dz },
        normal: { x: 0, y: Math.sign(sphereCenter.y - flangePos.y), z: 0 },
        depth: sphereRadius - yDist
      };
    }
  }

  return { hit: false };
}

/**
 * Get joint limits for specific joint index
 */
function getJointLimits(jointIndex) {
  const jointTypes = ['MCP', 'PIP', 'DIP', 'TIP'];
  const type = jointTypes[jointIndex % 4];
  return SHADOW_HAND_SPEC.jointLimits[type];
}

// Matrix utilities
function transpose(M) {
  return M[0].map((_, colIdx) => M.map(row => row[colIdx]));
}

function multiplyMatrixVector(M, v) {
  return M.map(row =>
    row.reduce((sum, val, idx) => sum + val * v[idx], 0)
  );
}
