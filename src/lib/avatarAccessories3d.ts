import * as THREE from 'three';
import type { AvatarHatId, AvatarNeckId } from '../types/loftin.ts';

export interface ProceduralAttachmentBundle {
  group: THREE.Group;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
}

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
): THREE.Mesh {
  geometries.push(geo);
  if (!materials.includes(mat)) materials.push(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds stylized low-poly 3D headwear in Char_Head local coordinates
 * (front of face = -X, up = +Y, left/right = +Z/-Z).
 */
export function buildHatAttachment(hatId: AvatarHatId): ProceduralAttachmentBundle | null {
  if (hatId === 'none') return null;

  const group = new THREE.Group();
  group.name = `Char_Hat_${hatId}`;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  switch (hatId) {
    case 'bunny_beanie': {
      const knitMat = new THREE.MeshStandardMaterial({ color: '#5A7EAE', roughness: 0.88 });
      const innerEarMat = new THREE.MeshStandardMaterial({ color: '#8EAAD0', roughness: 0.9 });
      const buttonMat = new THREE.MeshStandardMaterial({ color: '#D8A86C', roughness: 0.6 });

      // Snug ribbed beanie dome + cuff
      addMesh(group, new THREE.SphereGeometry(0.156, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), knitMat, geometries, materials, [0.008, 0.21, 0]);
      addMesh(group, new THREE.TorusGeometry(0.148, 0.024, 10, 24), knitMat, geometries, materials, [0.008, 0.228, 0], [Math.PI / 2, 0, 0.14]);
      // Two cute bunny ears
      for (const side of [-1, 1]) {
        const z = side * 0.072;
        addMesh(group, new THREE.CapsuleGeometry(0.026, 0.068, 8, 12), knitMat, geometries, materials, [-0.004, 0.385, z], [side * 0.22, 0, 0.08]);
        addMesh(group, new THREE.CapsuleGeometry(0.015, 0.048, 6, 10), innerEarMat, geometries, materials, [-0.018, 0.384, z], [side * 0.22, 0, 0.08]);
        // Wooden buttons on the cuff
        addMesh(group, new THREE.CylinderGeometry(0.018, 0.018, 0.008, 12), buttonMat, geometries, materials, [-0.145, 0.252, side * 0.052], [0, side * 0.25, Math.PI / 2]);
      }
      break;
    }

    case 'witch_hat': {
      const darkMat = new THREE.MeshStandardMaterial({ color: '#342E38', roughness: 0.82 });
      const bandMat = new THREE.MeshStandardMaterial({ color: '#B66A43', roughness: 0.65 });
      const buckleMat = new THREE.MeshStandardMaterial({ color: '#E2B857', roughness: 0.35, metalness: 0.65 });

      addMesh(group, new THREE.CylinderGeometry(0.24, 0.26, 0.014, 24), darkMat, geometries, materials, [0.008, 0.305, 0], [0, 0, 0.08]);
      addMesh(group, new THREE.ConeGeometry(0.135, 0.27, 20), darkMat, geometries, materials, [0.025, 0.435, 0], [0, 0, -0.16]);
      addMesh(group, new THREE.TorusGeometry(0.132, 0.016, 8, 22), bandMat, geometries, materials, [0.008, 0.322, 0], [Math.PI / 2, 0, 0.08]);
      addMesh(group, new THREE.BoxGeometry(0.016, 0.032, 0.036), buckleMat, geometries, materials, [-0.125, 0.326, 0]);
      break;
    }

    case 'beret': {
      const woolMat = new THREE.MeshStandardMaterial({ color: '#C66A5D', roughness: 0.9 });
      const stemMat = new THREE.MeshStandardMaterial({ color: '#8E4339', roughness: 0.85 });

      addMesh(group, new THREE.SphereGeometry(0.175, 20, 14), woolMat, geometries, materials, [0.025, 0.322, 0.032], [0.22, 0, -0.18], [1.05, 0.42, 1.05]);
      addMesh(group, new THREE.CylinderGeometry(0.008, 0.006, 0.035, 8), stemMat, geometries, materials, [0.038, 0.398, 0.045], [0.2, 0, -0.2]);
      break;
    }

    case 'bucket_hat': {
      const clothMat = new THREE.MeshStandardMaterial({ color: '#E8D5B2', roughness: 0.88 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: '#5A6E8C', roughness: 0.82 });

      addMesh(group, new THREE.CylinderGeometry(0.132, 0.155, 0.115, 22), clothMat, geometries, materials, [0.006, 0.34, 0], [0, 0, 0.06]);
      addMesh(group, new THREE.CylinderGeometry(0.152, 0.215, 0.048, 24, 1, true), clothMat, geometries, materials, [0.006, 0.275, 0], [0, 0, 0.06]);
      addMesh(group, new THREE.TorusGeometry(0.148, 0.012, 8, 24), stripeMat, geometries, materials, [0.006, 0.302, 0], [Math.PI / 2, 0, 0.06]);
      break;
    }

    case 'cat_ears': {
      const bandMat = new THREE.MeshStandardMaterial({ color: '#3A353C', roughness: 0.72 });
      const innerMat = new THREE.MeshStandardMaterial({ color: '#F2A2B4', roughness: 0.85 });

      addMesh(group, new THREE.TorusGeometry(0.148, 0.011, 8, 22, Math.PI), bandMat, geometries, materials, [0, 0.22, 0], [0, Math.PI / 2, 0]);
      for (const side of [-1, 1]) {
        const z = side * 0.095;
        addMesh(group, new THREE.ConeGeometry(0.038, 0.088, 4), bandMat, geometries, materials, [-0.004, 0.382, z], [side * 0.28, Math.PI / 4, 0]);
        addMesh(group, new THREE.ConeGeometry(0.022, 0.056, 4), innerMat, geometries, materials, [-0.016, 0.376, z], [side * 0.28, Math.PI / 4, 0]);
      }
      break;
    }

    case 'headphones': {
      const shellMat = new THREE.MeshStandardMaterial({ color: '#EFEAE2', roughness: 0.38, metalness: 0.12 });
      const cushionMat = new THREE.MeshStandardMaterial({ color: '#3B3736', roughness: 0.85 });
      const accentMat = new THREE.MeshStandardMaterial({ color: '#D97B56', roughness: 0.45, metalness: 0.15 });

      addMesh(group, new THREE.TorusGeometry(0.162, 0.014, 10, 24, Math.PI), shellMat, geometries, materials, [0.006, 0.205, 0], [0, Math.PI / 2, 0]);
      for (const side of [-1, 1]) {
        const z = side * 0.154;
        addMesh(group, new THREE.CylinderGeometry(0.052, 0.052, 0.032, 18), cushionMat, geometries, materials, [0.006, 0.195, z], [Math.PI / 2, 0, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.044, 0.048, 0.024, 18), shellMat, geometries, materials, [0.006, 0.195, z + side * 0.02], [Math.PI / 2, 0, 0]);
        addMesh(group, new THREE.CylinderGeometry(0.024, 0.024, 0.008, 16), accentMat, geometries, materials, [0.006, 0.195, z + side * 0.034], [Math.PI / 2, 0, 0]);
      }
      break;
    }

    case 'ribbon_bow': {
      const silkMat = new THREE.MeshStandardMaterial({ color: '#E88AA0', roughness: 0.55 });
      const knotMat = new THREE.MeshStandardMaterial({ color: '#C65E78', roughness: 0.5 });

      addMesh(group, new THREE.SphereGeometry(0.026, 12, 10), knotMat, geometries, materials, [-0.015, 0.355, 0]);
      for (const side of [-1, 1]) {
        addMesh(group, new THREE.SphereGeometry(0.054, 14, 12), silkMat, geometries, materials, [-0.018, 0.362, side * 0.064], [side * 0.15, 0, 0], [0.55, 0.72, 1.15]);
        addMesh(group, new THREE.BoxGeometry(0.012, 0.068, 0.026), silkMat, geometries, materials, [-0.024, 0.312, side * 0.034], [side * 0.22, 0, 0.12]);
      }
      break;
    }

    case 'crown': {
      const goldMat = new THREE.MeshStandardMaterial({ color: '#E6B84C', roughness: 0.28, metalness: 0.72 });
      const gemMat = new THREE.MeshStandardMaterial({ color: '#D96B43', roughness: 0.25, metalness: 0.3 });

      addMesh(group, new THREE.CylinderGeometry(0.072, 0.064, 0.046, 12, 1, true), goldMat, geometries, materials, [0, 0.352, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const x = Math.cos(a) * 0.068;
        const z = Math.sin(a) * 0.068;
        addMesh(group, new THREE.ConeGeometry(0.018, 0.04, 6), goldMat, geometries, materials, [x, 0.39, z]);
      }
      addMesh(group, new THREE.SphereGeometry(0.013, 10, 10), gemMat, geometries, materials, [-0.07, 0.354, 0]);
      break;
    }
  }

  return { group, disposables: { geometries, materials } };
}

/**
 * Builds stylized low-poly 3D neckwear in Char_Torso local coordinates
 * (front of chest = -X, neck collar around y = 0.33).
 */
export function buildNeckAttachment(neckId: AvatarNeckId): ProceduralAttachmentBundle | null {
  if (neckId === 'none') return null;

  const group = new THREE.Group();
  group.name = `Char_Neck_${neckId}`;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  if (neckId === 'necktie') {
    const tieMat = new THREE.MeshStandardMaterial({ color: '#2F333C', roughness: 0.72 });
    const collarMat = new THREE.MeshStandardMaterial({ color: '#F5F2EB', roughness: 0.8 });

    addMesh(group, new THREE.TorusGeometry(0.076, 0.014, 8, 18), collarMat, geometries, materials, [0, 0.338, 0], [Math.PI / 2, 0, 0]);
    addMesh(group, new THREE.BoxGeometry(0.022, 0.028, 0.032), tieMat, geometries, materials, [-0.088, 0.318, 0]);
    addMesh(group, new THREE.BoxGeometry(0.014, 0.145, 0.034), tieMat, geometries, materials, [-0.106, 0.232, 0], [0, 0, -0.14]);
    addMesh(group, new THREE.ConeGeometry(0.024, 0.032, 4), tieMat, geometries, materials, [-0.118, 0.152, 0], [0, Math.PI / 4, Math.PI - 0.14]);
  } else if (
    neckId === 'ribbon_scarf_gold' ||
    neckId === 'ribbon_scarf_pink' ||
    neckId === 'ribbon_scarf_blue'
  ) {
    const colorMap: Record<typeof neckId, string> = {
      ribbon_scarf_gold: '#EBB052',
      ribbon_scarf_pink: '#F0B6BE',
      ribbon_scarf_blue: '#6E82B4',
    };
    const scarfMat = new THREE.MeshStandardMaterial({ color: colorMap[neckId], roughness: 0.82 });

    addMesh(group, new THREE.TorusGeometry(0.084, 0.024, 10, 20), scarfMat, geometries, materials, [0, 0.33, 0], [Math.PI / 2, 0, 0.08]);
    addMesh(group, new THREE.SphereGeometry(0.026, 10, 10), scarfMat, geometries, materials, [-0.095, 0.312, 0.022]);
    addMesh(group, new THREE.BoxGeometry(0.016, 0.095, 0.036), scarfMat, geometries, materials, [-0.108, 0.252, 0.038], [0.16, 0, -0.12]);
    addMesh(group, new THREE.BoxGeometry(0.016, 0.078, 0.032), scarfMat, geometries, materials, [-0.105, 0.262, -0.01], [-0.18, 0, -0.12]);
  } else if (neckId === 'pearl_necklace') {
    const pearlMat = new THREE.MeshStandardMaterial({ color: '#F7C6D4', roughness: 0.28, metalness: 0.15 });
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const x = Math.cos(a) * 0.088;
      const z = Math.sin(a) * 0.088;
      const dip = x < 0 ? Math.abs(x) * 0.18 : 0;
      addMesh(group, new THREE.SphereGeometry(0.013, 10, 10), pearlMat, geometries, materials, [x, 0.325 - dip, z]);
    }
  }

  return { group, disposables: { geometries, materials } };
}
