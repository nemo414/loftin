import type { PlacedItem, RoomThemeId } from '../types/loftin.ts';
import type { SurfaceGridConfig } from './gridUtils.ts';

export interface ArmSupportPoint {
  readonly relX: number;
  readonly relY: number;
}

export type DeskActivity = 'idle_away' | 'typing' | 'writing' | 'desk_rest';

export interface DeskContactInfo {
  readonly isAtDesk: boolean;
  readonly deskSurfaceY: number | null;
  readonly deskFrontEdgeDist: number | null;
  readonly lateralOffset: number;
  readonly activity: DeskActivity;
}

export interface DeskArmKinematicsParams {
  readonly torsoBaseX: number;
  readonly torsoBaseY: number;
  readonly armLocalX: number;
  readonly armLocalY: number;
  readonly isArmChildOfTorso: boolean;
  readonly supportPoints: readonly ArmSupportPoint[];
  readonly torsoTiltZ: number;
  readonly breathOffset: number;
  readonly deskContact: DeskContactInfo;
  readonly clearance?: number;
}

export interface DetectCharacterDeskContactParams {
  readonly characterPosition: readonly [number, number, number];
  readonly characterRotationY: number;
  readonly surfaces: readonly SurfaceGridConfig[];
  readonly roomId: RoomThemeId;
  readonly placedItems?: readonly PlacedItem[];
}

export const DEFAULT_DESK_CONTACT: DeskContactInfo = {
  isAtDesk: false,
  deskSurfaceY: null,
  deskFrontEdgeDist: null,
  lateralOffset: 0,
  activity: 'idle_away',
};

const HAND_PROBE_DIST = 0.44;
const DESK_SIDE_TOLERANCE = 0.05;
const PROBE_SIDE_TOLERANCE = 0.06;
const PROBE_DEPTH_TOLERANCE = 0.14;
const MIN_T_ENTER = -0.05;
const MAX_T_ENTER = 0.52;
const MIN_T_EXIT = 0.22;
const TARGET_ERGONOMIC_ENTER = 0.3;
const RELAXED_LAP_PITCH = 0.25;
const MIN_TOTAL_ARM_THETA = -0.38;
const MAX_TOTAL_ARM_THETA = 0.12;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function toSurfaceLocalXZ(
  wx: number,
  wz: number,
  surface: SurfaceGridConfig,
): { lx: number; lz: number } {
  const dx = wx - surface.origin[0];
  const dz = wz - surface.origin[2];
  const cos = Math.cos(surface.rotationY);
  const sin = Math.sin(surface.rotationY);
  // Inverse of Three.js Y-rotation: (lx, lz) -> (lx*cos + lz*sin, -lx*sin + lz*cos)
  return {
    lx: dx * cos - dz * sin,
    lz: dx * sin + dz * cos,
  };
}

function rotateDirToSurfaceLocalXZ(
  fx: number,
  fz: number,
  surfaceRotationY: number,
): { lx: number; lz: number } {
  const cos = Math.cos(surfaceRotationY);
  const sin = Math.sin(surfaceRotationY);
  return {
    lx: fx * cos - fz * sin,
    lz: fx * sin + fz * cos,
  };
}

function slabIntersect1D(
  origin: number,
  dir: number,
  minBound: number,
  maxBound: number,
): [number, number] | null {
  if (Math.abs(dir) < 1e-6) {
    if (origin < minBound || origin > maxBound) return null;
    return [-Infinity, Infinity];
  }
  const inv = 1 / dir;
  const t1 = (minBound - origin) * inv;
  const t2 = (maxBound - origin) * inv;
  return t1 <= t2 ? [t1, t2] : [t2, t1];
}

function resolveDeskActivity(
  roomId: RoomThemeId,
  surfaceId: string,
  placedItems?: readonly PlacedItem[],
): DeskActivity {
  if (!placedItems) {
    return roomId === 'starter_room' ? 'desk_rest' : 'typing';
  }
  const onSurface = placedItems.filter(
    (item) => item.layer === 'surface' && (item.surfaceId ?? 'desk_main') === surfaceId,
  );
  if (
    onSurface.some(
      (item) =>
        item.itemId === 'prop_laptop' ||
        item.itemId === 'prop_laptop_red' ||
        item.itemId === 'prop_monitor_uw' ||
        item.itemId === 'prop_monitor_studio' ||
        item.itemId === 'prop_monitor_triple',
    )
  ) {
    return 'typing';
  }
  if (
    onSurface.some(
      (item) => item.itemId === 'prop_notebook' || item.itemId === 'prop_books',
    )
  ) {
    return 'writing';
  }
  return 'desk_rest';
}

export function detectCharacterDeskContact({
  characterPosition,
  characterRotationY,
  surfaces,
  roomId,
  placedItems,
}: DetectCharacterDeskContactParams): DeskContactInfo {
  if (surfaces.length === 0) {
    return DEFAULT_DESK_CONTACT;
  }

  // Character forward axis is local -X rotated around +Y by characterRotationY.
  const fwdX = -Math.cos(characterRotationY);
  const fwdZ = Math.sin(characterRotationY);
  const [cx, , cz] = characterPosition;
  const probeX = cx + fwdX * HAND_PROBE_DIST;
  const probeZ = cz + fwdZ * HAND_PROBE_DIST;

  let bestSurface: SurfaceGridConfig | null = null;
  let bestEnter = 0;
  let bestLateral = 0;
  let bestScore = Infinity;

  for (const surface of surfaces) {
    const halfW = (surface.cols * surface.cellSize) / 2;
    const halfD = (surface.rows * surface.cellSize) / 2;

    const originLocal = toSurfaceLocalXZ(cx, cz, surface);
    const dirLocal = rotateDirToSurfaceLocalXZ(fwdX, fwdZ, surface.rotationY);
    const probeLocal = toSurfaceLocalXZ(probeX, probeZ, surface);

    if (
      Math.abs(probeLocal.lx) > halfW + PROBE_SIDE_TOLERANCE ||
      Math.abs(probeLocal.lz) > halfD + PROBE_DEPTH_TOLERANCE
    ) {
      continue;
    }

    const xSlab = slabIntersect1D(
      originLocal.lx,
      dirLocal.lx,
      -halfW - DESK_SIDE_TOLERANCE,
      halfW + DESK_SIDE_TOLERANCE,
    );
    const zSlab = slabIntersect1D(originLocal.lz, dirLocal.lz, -halfD, halfD);
    if (!xSlab || !zSlab) {
      continue;
    }

    const tEnter = Math.max(xSlab[0], zSlab[0]);
    const tExit = Math.min(xSlab[1], zSlab[1]);

    if (tEnter > tExit || tExit <= MIN_T_EXIT) {
      continue;
    }
    if (tEnter < MIN_T_ENTER || tEnter > MAX_T_ENTER) {
      continue;
    }

    const score = Math.abs(tEnter - TARGET_ERGONOMIC_ENTER);
    if (score < bestScore) {
      bestScore = score;
      bestSurface = surface;
      bestEnter = tEnter;
      bestLateral = clamp(probeLocal.lx / Math.max(halfW, 0.25), -1, 1);
    }
  }

  if (!bestSurface) {
    return DEFAULT_DESK_CONTACT;
  }

  return {
    isAtDesk: true,
    deskSurfaceY: bestSurface.origin[1],
    deskFrontEdgeDist: Math.max(0.18, bestEnter),
    lateralOffset: bestLateral,
    activity: resolveDeskActivity(roomId, bestSurface.id, placedItems),
  };
}

function getShoulderPos(params: DeskArmKinematicsParams): { x: number; y: number } {
  if (!params.isArmChildOfTorso) {
    return { x: params.armLocalX, y: params.armLocalY };
  }
  const sinT = Math.sin(params.torsoTiltZ);
  const cosT = Math.cos(params.torsoTiltZ);
  return {
    x: params.torsoBaseX + params.armLocalX * cosT - params.armLocalY * sinT,
    y: params.torsoBaseY + params.breathOffset + params.armLocalX * sinT + params.armLocalY * cosT,
  };
}

export function evaluateSupportPointWorldY(
  params: Pick<
    DeskArmKinematicsParams,
    'torsoBaseX' | 'torsoBaseY' | 'armLocalX' | 'armLocalY' | 'isArmChildOfTorso' | 'torsoTiltZ' | 'breathOffset'
  >,
  point: ArmSupportPoint,
  armRotZ: number,
): number {
  const shoulder = getShoulderPos({
    ...params,
    supportPoints: [],
    deskContact: DEFAULT_DESK_CONTACT,
  });
  const totalTheta = (params.isArmChildOfTorso ? params.torsoTiltZ : 0) + armRotZ;
  return shoulder.y + point.relX * Math.sin(totalTheta) + point.relY * Math.cos(totalTheta);
}

export function computeDeskArmBaseRotZ(params: DeskArmKinematicsParams): number {
  const torsoOffset = params.isArmChildOfTorso ? params.torsoTiltZ : 0;
  if (!params.deskContact.isAtDesk || params.deskContact.deskSurfaceY === null) {
    return RELAXED_LAP_PITCH - torsoOffset;
  }

  const shoulder = getShoulderPos(params);
  const clearance =
    params.clearance ?? (params.deskContact.activity === 'typing' ? 0.01 : 0.004);
  const targetY = params.deskContact.deskSurfaceY + clearance;
  const edgeDist = params.deskContact.deskFrontEdgeDist ?? 0.28;

  const overDesk = params.supportPoints.filter(
    (pt) => -(shoulder.x + pt.relX) >= edgeDist - 0.04,
  );
  const candidates =
    overDesk.length > 0
      ? overDesk
      : params.supportPoints.filter((pt) => pt.relX <= -0.25);

  if (candidates.length === 0) {
    return -torsoOffset;
  }

  let requiredTotalTheta = MAX_TOTAL_ARM_THETA;
  for (const pt of candidates) {
    if (pt.relX >= -0.05) continue;
    const radius = Math.hypot(pt.relX, pt.relY);
    if (radius < 1e-4) continue;
    const phi = Math.atan2(pt.relY, pt.relX);
    const u = clamp((targetY - shoulder.y) / radius, -0.95, 0.95);
    const thetaForPoint = -Math.PI - Math.asin(u) - phi;
    if (thetaForPoint < requiredTotalTheta) {
      requiredTotalTheta = thetaForPoint;
    }
  }

  const clampedTotalTheta = clamp(
    requiredTotalTheta,
    MIN_TOTAL_ARM_THETA,
    MAX_TOTAL_ARM_THETA,
  );
  return clampedTotalTheta - torsoOffset;
}
