import * as THREE from 'three';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _dirAT = new THREE.Vector3();
const _poleVec = new THREE.Vector3();
const _desiredElbow = new THREE.Vector3();
const _curDir = new THREE.Vector3();
const _desDir = new THREE.Vector3();
const _deltaQ = new THREE.Quaternion();
const _worldQ = new THREE.Quaternion();
const _parentWorldQ = new THREE.Quaternion();

/**
 * Analytic 2-bone IK solver for a Three.js skeletal arm chain
 * (upperArm -> lowerArm -> hand). Operates in world space so it is
 * completely independent of bone-local axis conventions (Blender/VRM/glTF).
 */
export function solveTwoBoneArmIK(
  upperArm: THREE.Object3D,
  lowerArm: THREE.Object3D,
  hand: THREE.Object3D,
  targetWorld: THREE.Vector3,
  poleWorld: THREE.Vector3,
): void {
  const upperParent = upperArm.parent;
  if (!upperParent) return;

  upperParent.updateWorldMatrix(true, false);
  upperArm.updateWorldMatrix(false, true);

  upperArm.getWorldPosition(_a);
  lowerArm.getWorldPosition(_b);
  hand.getWorldPosition(_c);

  const l1 = _a.distanceTo(_b);
  const l2 = _b.distanceTo(_c);
  if (l1 < 1e-4 || l2 < 1e-4) return;

  const rawDist = _a.distanceTo(targetWorld);
  const minDist = Math.abs(l1 - l2) + 0.01;
  const maxDist = l1 + l2 - 0.005;
  const d = Math.max(minDist, Math.min(maxDist, rawDist));

  _dirAT.subVectors(targetWorld, _a);
  if (_dirAT.lengthSq() < 1e-8) return;
  _dirAT.normalize();

  const cosAngle = Math.max(
    -1,
    Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)),
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Project pole direction perpendicular to A -> Target
  _poleVec.subVectors(poleWorld, _a);
  _poleVec.addScaledVector(_dirAT, -_poleVec.dot(_dirAT));
  if (_poleVec.lengthSq() < 1e-8) {
    _poleVec.set(0, -1, 0);
    _poleVec.addScaledVector(_dirAT, -_poleVec.dot(_dirAT));
  }
  _poleVec.normalize();

  _desiredElbow
    .copy(_a)
    .addScaledVector(_dirAT, l1 * cosAngle)
    .addScaledVector(_poleVec, l1 * sinAngle);

  // 1. Rotate upperArm so (B - A) aligns with (desiredElbow - A)
  _curDir.subVectors(_b, _a).normalize();
  _desDir.subVectors(_desiredElbow, _a).normalize();
  _deltaQ.setFromUnitVectors(_curDir, _desDir);

  upperArm.getWorldQuaternion(_worldQ);
  _worldQ.premultiply(_deltaQ);
  upperParent.getWorldQuaternion(_parentWorldQ);
  upperArm.quaternion.copy(_parentWorldQ.invert().multiply(_worldQ));
  upperArm.updateMatrixWorld(true);

  // 2. Rotate lowerArm so (C - B) aligns with (targetWorld - B)
  lowerArm.getWorldPosition(_b);
  hand.getWorldPosition(_c);
  _curDir.subVectors(_c, _b).normalize();
  _desDir.subVectors(targetWorld, _b);
  if (_desDir.lengthSq() < 1e-8) return;
  _desDir.normalize();

  _deltaQ.setFromUnitVectors(_curDir, _desDir);
  lowerArm.getWorldQuaternion(_worldQ);
  _worldQ.premultiply(_deltaQ);
  upperArm.getWorldQuaternion(_parentWorldQ);
  lowerArm.quaternion.copy(_parentWorldQ.invert().multiply(_worldQ));
  lowerArm.updateMatrixWorld(true);
}
