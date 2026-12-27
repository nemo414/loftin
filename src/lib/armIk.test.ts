import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { solveTwoBoneArmIK } from './armIk.ts';

describe('solveTwoBoneArmIK', () => {
  it('moves the hand joint to the exact world-space desk target regardless of bone axes', () => {
    const root = new THREE.Group();
    root.rotation.y = -Math.PI / 2;

    const shoulder = new THREE.Object3D();
    shoulder.position.set(0, 1.05, 0.18);
    // Arbitrary VRM-like initial rotation on parent
    shoulder.quaternion.set(-0.5, -0.42, -0.56, 0.51).normalize();
    root.add(shoulder);

    const upperArm = new THREE.Object3D();
    upperArm.position.set(0, 0.12, 0);
    shoulder.add(upperArm);

    const lowerArm = new THREE.Object3D();
    lowerArm.position.set(0, 0.26, 0);
    upperArm.add(lowerArm);

    const hand = new THREE.Object3D();
    hand.position.set(0, 0.28, 0);
    lowerArm.add(hand);

    root.updateMatrixWorld(true);

    const targetWorld = new THREE.Vector3(-0.15, 0.78, -0.36);
    const poleWorld = new THREE.Vector3(-0.32, 0.65, 0.12);

    solveTwoBoneArmIK(upperArm, lowerArm, hand, targetWorld, poleWorld);

    const solvedHand = hand.getWorldPosition(new THREE.Vector3());
    expect(solvedHand.distanceTo(targetWorld)).toBeLessThan(0.01);
  });
});
