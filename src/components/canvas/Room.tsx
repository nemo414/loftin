import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ERGONOMIC_CHAIR_ID,
  STARTER_CHAIR_ID,
  STARTER_WINDOW_ID,
  getCatalogItem,
} from '../../data/catalog.ts';
import { ROOM_THEMES } from '../../data/rooms.ts';
import {
  DEFAULT_SURFACE_ID,
  canPlaceItem,
  getFootprintWorldCenter,
  getOccupiedCells,
  getRoomGridBounds,
  getSurfaceCellWorldCenter,
  getSurfaceGridsForRoom,
  getWallCellWorldCenter,
  getWallGrid,
  getWallGridsForRoom,
  getWallOpeningsForRoom,
  gridToWorld,
  isNoBlockZone,
  isReservedMainCell,
  isWallCellBlocked,
} from '../../lib/gridUtils.ts';
import {
  CLOCK_CANVAS_H,
  CLOCK_CANVAS_W,
  MONITOR_CANVAS_H,
  MONITOR_CANVAS_W,
  drawDeskClockCanvas,
  drawMonitorCanvas,
} from '../../lib/liveScreenTextures.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import { useSessionStore } from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { PlacedItem, RoomThemeId, RotationDeg, TimeOfDay, WallId } from '../../types/loftin.ts';
import { ErgonomicChairMesh, FurnitureItem } from './FurnitureItem.tsx';
import { GlbModel } from './GlbModel.tsx';
import { IndoKosRoom } from './IndoKosRoom.tsx';
import { StarterRoom } from './StarterRoom.tsx';

const WINDOW_TINT_BY_TIME: Record<TimeOfDay, { color: string; opacity: number }> = {
  morning: { color: '#FFEED4', opacity: 0.14 },
  noon: { color: '#E8F4FF', opacity: 0.11 },
  afternoon: { color: '#FFD2A6', opacity: 0.16 },
  night: { color: '#4B6391', opacity: 0.2 },
};

const LAMP_GLOW_BY_TIME: Record<TimeOfDay, { lamp: number; led: number; screen: number }> = {
  morning: { lamp: 0.75, led: 0.65, screen: 0.78 },
  noon: { lamp: 0.45, led: 0.4, screen: 0.72 },
  afternoon: { lamp: 1.35, led: 1.1, screen: 0.92 },
  night: { lamp: 2.35, led: 1.85, screen: 1.18 },
};

const LAMP_MESH_NAMES = new Set(['DeskLamp_Glow', 'MushroomLamp_Dome', 'Cred_InnerGlowObj']);
const LED_MESH_NAMES = new Set(['Desk_BackLED', 'FloatShelf_LED_0', 'FloatShelf_LED_1']);
const SCREEN_MESH_NAMES = new Set(['Monitor_Screen', 'Desk_MiniClockFace']);
const SHOWCASE_DECOR_PREFIXES = [
  'Alcove_',
  'Cred_',
  'Credenza_',
  'FloatShelf_',
  'Ivy_',
  'FloorPlant_',
  'SnakePlant_',
  'MushroomLamp_',
  'ShelfLow_',
  'ShelfTop_',
  'Floor_CreamRug',
] as const;

function RoomPlaceholderFallback() {
  return (
    <group name="room-fallback">
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.1, 4.0]} />
        <meshStandardMaterial color="#C99663" roughness={0.65} />
      </mesh>
      <mesh position={[-2.08, 1.35, -0.08]} receiveShadow>
        <boxGeometry args={[0.16, 2.7, 4.16]} />
        <meshStandardMaterial color="#EFE6D8" roughness={0.85} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, 1.35, -2.08]} receiveShadow>
        <boxGeometry args={[4.0, 2.7, 0.16]} />
        <meshStandardMaterial color="#EFE6D8" roughness={0.85} side={THREE.FrontSide} />
      </mesh>
    </group>
  );
}

interface RoomProps {
  timeOfDay: TimeOfDay;
  previewRoomId?: RoomThemeId | null;
  isCoffeeSteaming?: boolean;
  pendingItemId: string | null;
  pendingRotation: RotationDeg;
  selectedInstanceId: string | null;
  isMovingSelected: boolean;
  onPlaceOnCell: (gridX: number, gridZ: number) => void;
  onPlaceOnSurface: (surfaceId: string, surfaceX: number, surfaceZ: number) => void;
  onPlaceOnWall: (wallId: WallId, wallX: number, wallY: number) => void;
  onSelectInstance: (instanceId: string | null) => void;
}

export function Room({
  timeOfDay,
  previewRoomId = null,
  isCoffeeSteaming = false,
  pendingItemId,
  pendingRotation,
  selectedInstanceId,
  isMovingSelected,
  onPlaceOnCell,
  onPlaceOnSurface,
  onPlaceOnWall,
  onSelectInstance,
}: RoomProps) {
  const [hoveredCell, setHoveredCell] = useState<{ gridX: number; gridZ: number } | null>(null);
  const [hoveredSurfaceCell, setHoveredSurfaceCell] = useState<{
    surfaceId: string;
    surfaceX: number;
    surfaceZ: number;
  } | null>(null);
  const [hoveredWallCell, setHoveredWallCell] = useState<{
    wallId: WallId;
    wallX: number;
    wallY: number;
  } | null>(null);
  const [liveMonitorTexture, setLiveMonitorTexture] = useState<THREE.CanvasTexture | null>(null);
  const [liveClockTexture, setLiveClockTexture] = useState<THREE.CanvasTexture | null>(null);
  const windowGlassMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const lampMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const ledMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const screenMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const showcaseNodesRef = useRef<THREE.Object3D[]>([]);
  const defaultChairNodesRef = useRef<THREE.Object3D[]>([]);
  const defaultMonitorNodesRef = useRef<THREE.Object3D[]>([]);
  const liveClockRef = useRef<{
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
  } | null>(null);
  const liveMonitorRef = useRef<{
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
  } | null>(null);
  const proceduralClockRef = useRef<{
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
  } | null>(null);
  const proceduralMonitorRef = useRef<{
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
  } | null>(null);
  const lastMonitorMinuteRef = useRef<string>('');

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const activeSession = useSessionStore((s) => s.active);
  const tasks = useSessionStore((s) => s.tasks);
  const sessionLogs = useSessionStore((s) => s.sessionLogs);
  const roomPreset = useUserStore((s) => s.roomPreset) ?? 'starter';
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const starterRoomTier = useUserStore((s) => s.starterRoomTier) ?? 0;
  const effectiveRoomId = previewRoomId ?? activeRoomId;
  const equippedChairId = useUserStore((s) => s.equippedChairId);
  const roomTheme = ROOM_THEMES[effectiveRoomId] ?? ROOM_THEMES.starter_room;
  const activeRoomUrl = roomTheme.modelUrl;
  const placedItems = useMemo(
    () => placedItemsByRoom[effectiveRoomId] ?? [],
    [effectiveRoomId, placedItemsByRoom],
  );
  const roomBounds = useMemo(
    () => getRoomGridBounds(effectiveRoomId, starterRoomTier),
    [effectiveRoomId, starterRoomTier],
  );
  const gridCells = useMemo(
    () =>
      Array.from({ length: roomBounds.cols * roomBounds.rows }, (_, index) => ({
        gridX: index % roomBounds.cols,
        gridZ: Math.floor(index / roomBounds.cols),
      })),
    [roomBounds.cols, roomBounds.rows],
  );
  const surfaceGrids = useMemo(
    () => getSurfaceGridsForRoom(effectiveRoomId, placedItems),
    [effectiveRoomId, placedItems],
  );
  const wallGrids = useMemo(
    () => getWallGridsForRoom(effectiveRoomId, starterRoomTier),
    [effectiveRoomId, starterRoomTier],
  );
  const wallOpenings = useMemo(
    () => getWallOpeningsForRoom(effectiveRoomId, placedItems, starterRoomTier),
    [effectiveRoomId, placedItems, starterRoomTier],
  );
  const isErgoChairEquipped = equippedChairId === ERGONOMIC_CHAIR_ID;

  const sessionsToday = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const cutoff = startOfDay.getTime();
    return sessionLogs.filter((log) => log.completedAt >= cutoff).length;
  }, [sessionLogs]);

  const applyTimeMaterials = useCallback((tod: TimeOfDay) => {
    const win = WINDOW_TINT_BY_TIME[tod];
    for (const glass of windowGlassMatsRef.current) {
      glass.color.set(win.color);
      glass.opacity = win.opacity;
      glass.needsUpdate = true;
    }
    const glow = LAMP_GLOW_BY_TIME[tod];
    for (const m of lampMatsRef.current) m.emissiveIntensity = glow.lamp;
    for (const m of ledMatsRef.current) m.emissiveIntensity = glow.led;
    for (const m of screenMatsRef.current) m.emissiveIntensity = glow.screen;
  }, []);

  const handlePrepareStudio = useCallback(
    (studio: THREE.Group) => {
      // Dispose any previous room's cloned materials & live textures on room switch
      liveClockRef.current?.tex.dispose();
      liveClockRef.current = null;
      liveMonitorRef.current?.tex.dispose();
      liveMonitorRef.current = null;
      for (const g of windowGlassMatsRef.current) g.dispose();
      for (const m of lampMatsRef.current) m.dispose();
      for (const m of ledMatsRef.current) m.dispose();
      for (const m of screenMatsRef.current) m.dispose();

      const glassMats: THREE.MeshStandardMaterial[] = [];
      const lamps: THREE.MeshStandardMaterial[] = [];
      const leds: THREE.MeshStandardMaterial[] = [];
      const screens: THREE.MeshStandardMaterial[] = [];
      const showcaseNodes: THREE.Object3D[] = [];
      const chairNodes: THREE.Object3D[] = [];
      const monitorNodes: THREE.Object3D[] = [];

      studio.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const name = child.name;

        if (name.startsWith('Chair_')) {
          chairNodes.push(child);
          child.visible = !isErgoChairEquipped;
        }

        if (name.startsWith('Monitor_') && !child.userData?.proceduralScreen) {
          monitorNodes.push(child);
        }

        if (SHOWCASE_DECOR_PREFIXES.some((prefix) => name.startsWith(prefix))) {
          showcaseNodes.push(child);
          child.visible = roomPreset === 'showcase';
        }

        if (name.startsWith('Win_GlowPane')) {
          // Turn opaque white pane into clear architectural glass so live sky, moon, stars, snow & NYC facade show through!
          child.castShadow = false;
          child.receiveShadow = false;
          const glassMat = new THREE.MeshStandardMaterial({
            color: WINDOW_TINT_BY_TIME[timeOfDay].color,
            transparent: true,
            opacity: WINDOW_TINT_BY_TIME[timeOfDay].opacity,
            roughness: 0.08,
            metalness: 0.06,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          child.material = glassMat;
          glassMats.push(glassMat);
          return;
        }

        const isLamp = LAMP_MESH_NAMES.has(name);
        const isLed = LED_MESH_NAMES.has(name);
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const hasLiveScreenMat = mats.some(
          (mat) =>
            mat instanceof THREE.MeshStandardMaterial &&
            (mat.name === 'Mat_MonitorScreen' || mat.name === 'Mat_DeskClockScreen'),
        );
        const isScreen = SCREEN_MESH_NAMES.has(name) || hasLiveScreenMat;

        if (isLamp || isLed || isScreen) {
          child.castShadow = false;
          const nextMats = mats.map((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              const cloned = mat.clone();
              if (isLamp) lamps.push(cloned);
              if (isLed) leds.push(cloned);

              // Attach real-time CanvasTexture for Desk_MiniClockFace (works even if glTF split mesh)
              if (
                (name === 'Desk_MiniClockFace' || cloned.name === 'Mat_DeskClockScreen') &&
                typeof document !== 'undefined'
              ) {
                const canvas = document.createElement('canvas');
                canvas.width = CLOCK_CANVAS_W;
                canvas.height = CLOCK_CANVAS_H;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  drawDeskClockCanvas(ctx, new Date(), true);
                  const isProceduralScreen = Boolean(child.userData?.proceduralScreen);
      const tex = new THREE.CanvasTexture(canvas);
                  tex.colorSpace = THREE.SRGBColorSpace;
                  tex.flipY = isProceduralScreen ? true : (cloned.map?.flipY ?? false);
                  tex.anisotropy = 4;
                  cloned.map = tex;
                  cloned.emissiveMap = tex;
                  cloned.emissive = new THREE.Color('#FFFFFF');
                  liveClockRef.current = { ctx, tex };
                }
                screens.push(cloned);
              } else if (
                cloned.name === 'Mat_MonitorScreen' &&
                typeof document !== 'undefined'
              ) {
                const canvas = document.createElement('canvas');
                canvas.width = MONITOR_CANVAS_W;
                canvas.height = MONITOR_CANVAS_H;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  const now = new Date();
                  lastMonitorMinuteRef.current = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}:${now.getMinutes()}`;
                  drawMonitorCanvas(ctx, {
                    now,
                    timeOfDay,
                    activeSession,
                    tasks,
                    sessionsToday,
                  });
                  const isProceduralScreen = Boolean(child.userData?.proceduralScreen);
                  const tex = new THREE.CanvasTexture(canvas);
                  tex.colorSpace = THREE.SRGBColorSpace;
                  tex.flipY = isProceduralScreen ? true : (cloned.map?.flipY ?? false);
                  tex.anisotropy = 4;
                  cloned.map = tex;
                  cloned.emissiveMap = tex;
                  cloned.emissive = new THREE.Color('#FFFFFF');
                  liveMonitorRef.current = { ctx, tex };
                }
                screens.push(cloned);
              } else if (isScreen && cloned.emissiveIntensity > 0.05) {
                screens.push(cloned);
              }

              return cloned;
            }
            return mat;
          });
          child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
        }
      });

      windowGlassMatsRef.current = glassMats;
      lampMatsRef.current = lamps;
      ledMatsRef.current = leds;
      screenMatsRef.current = screens;
      showcaseNodesRef.current = showcaseNodes;
      defaultChairNodesRef.current = chairNodes;
      defaultMonitorNodesRef.current = monitorNodes;
      applyTimeMaterials(timeOfDay);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Instantly toggle Showcase decor vs Minimal Starter room without reloading GLB
  useEffect(() => {
    const show = roomPreset === 'showcase';
    for (const node of showcaseNodesRef.current) {
      node.visible = show;
    }
  }, [roomPreset]);

  // Swap default room chair visibility when Ergonomic Chair is equipped
  useEffect(() => {
    for (const node of defaultChairNodesRef.current) {
      node.visible = !isErgoChairEquipped;
    }
  }, [isErgoChairEquipped]);

  // Standalone live CanvasTextures (flipY=true) shared by procedural desk props (laptop, monitor, clock)
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const clockCanvas = document.createElement('canvas');
    clockCanvas.width = CLOCK_CANVAS_W;
    clockCanvas.height = CLOCK_CANVAS_H;
    const clockCtx = clockCanvas.getContext('2d');
    if (clockCtx) {
      drawDeskClockCanvas(clockCtx, new Date(), true);
      const clockTex = new THREE.CanvasTexture(clockCanvas);
      clockTex.colorSpace = THREE.SRGBColorSpace;
      clockTex.flipY = true;
      clockTex.anisotropy = 4;
      clockTex.needsUpdate = true;
      proceduralClockRef.current = { ctx: clockCtx, tex: clockTex };
      setLiveClockTexture(clockTex);
    }

    const monCanvas = document.createElement('canvas');
    monCanvas.width = MONITOR_CANVAS_W;
    monCanvas.height = MONITOR_CANVAS_H;
    const monCtx = monCanvas.getContext('2d');
    if (monCtx) {
      drawMonitorCanvas(monCtx, {
        now: new Date(),
        timeOfDay,
        activeSession,
        tasks,
        sessionsToday,
      });
      const monTex = new THREE.CanvasTexture(monCanvas);
      monTex.colorSpace = THREE.SRGBColorSpace;
      monTex.flipY = true;
      monTex.anisotropy = 4;
      monTex.needsUpdate = true;
      proceduralMonitorRef.current = { ctx: monCtx, tex: monTex };
      setLiveMonitorTexture(monTex);
    }

    return () => {
      proceduralClockRef.current?.tex.dispose();
      proceduralClockRef.current = null;
      proceduralMonitorRef.current?.tex.dispose();
      proceduralMonitorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      liveClockRef.current?.tex.dispose();
      liveMonitorRef.current?.tex.dispose();
      for (const g of windowGlassMatsRef.current) g.dispose();
      for (const m of lampMatsRef.current) m.dispose();
      for (const m of ledMatsRef.current) m.dispose();
      for (const m of screenMatsRef.current) m.dispose();
    };
  }, []);

  useEffect(() => {
    applyTimeMaterials(timeOfDay);
  }, [applyTimeMaterials, timeOfDay]);

  const redrawLiveScreens = useCallback(
    (forceMonitor = false) => {
      const now = new Date();
      const showColon = now.getSeconds() % 2 === 0;

      if (liveClockRef.current) {
        drawDeskClockCanvas(liveClockRef.current.ctx, now, showColon);
        liveClockRef.current.tex.needsUpdate = true;
      }
      if (proceduralClockRef.current) {
        drawDeskClockCanvas(proceduralClockRef.current.ctx, now, showColon);
        proceduralClockRef.current.tex.needsUpdate = true;
      }

      if (liveMonitorRef.current || proceduralMonitorRef.current) {
        const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}:${now.getMinutes()}`;
        const shouldDrawMonitor =
          forceMonitor ||
          Boolean(activeSession) ||
          lastMonitorMinuteRef.current !== minuteKey;

        if (shouldDrawMonitor) {
          lastMonitorMinuteRef.current = minuteKey;
          const payload = {
            now,
            timeOfDay,
            activeSession,
            tasks,
            sessionsToday,
          };
          if (liveMonitorRef.current) {
            drawMonitorCanvas(liveMonitorRef.current.ctx, payload);
            liveMonitorRef.current.tex.needsUpdate = true;
          }
          if (proceduralMonitorRef.current) {
            drawMonitorCanvas(proceduralMonitorRef.current.ctx, payload);
            proceduralMonitorRef.current.tex.needsUpdate = true;
          }
        }
      }
    },
    [activeSession, sessionsToday, tasks, timeOfDay],
  );

  // Immediately refresh monitor & desk clock when state/atmosphere changes, and tick 1 Hz using Date.now()
  useEffect(() => {
    redrawLiveScreens(true);

    const tick = () => {
      if (document.visibilityState === 'visible') {
        redrawLiveScreens(false);
      }
    };
    const intervalId = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        redrawLiveScreens(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [redrawLiveScreens]);

  const pendingCatalog = pendingItemId ? getCatalogItem(pendingItemId) : undefined;
  const selectedItem = selectedInstanceId
    ? placedItems.find((item) => item.instanceId === selectedInstanceId)
    : undefined;
  const selectedCatalog = selectedItem ? getCatalogItem(selectedItem.itemId) : undefined;

  const previewState = useMemo(() => {
    if (!isEditMode || !hoveredCell) return null;

    if (
      pendingCatalog &&
      (pendingCatalog.layer === 'flooring' || pendingCatalog.layer === 'main')
    ) {
      const candidate: PlacedItem = {
        instanceId: '__preview__',
        itemId: pendingCatalog.id,
        layer: pendingCatalog.layer,
        gridX: hoveredCell.gridX,
        gridZ: hoveredCell.gridZ,
        rotation: pendingRotation,
      };
      const cells = getOccupiedCells(
        hoveredCell.gridX,
        hoveredCell.gridZ,
        pendingCatalog.footprint,
        pendingRotation,
      );
      return {
        valid: canPlaceItem(candidate, placedItems, undefined, effectiveRoomId, roomBounds),
        keys: new Set(cells.map((c) => `${c.gridX},${c.gridZ}`)),
      };
    }

    if (
      isMovingSelected &&
      selectedItem &&
      selectedCatalog &&
      (selectedCatalog.layer === 'flooring' || selectedCatalog.layer === 'main')
    ) {
      const candidate: PlacedItem = {
        ...selectedItem,
        gridX: hoveredCell.gridX,
        gridZ: hoveredCell.gridZ,
      };
      const cells = getOccupiedCells(
        hoveredCell.gridX,
        hoveredCell.gridZ,
        selectedCatalog.footprint,
        selectedItem.rotation,
      );
      return {
        valid: canPlaceItem(candidate, placedItems, selectedItem.instanceId, effectiveRoomId, roomBounds),
        keys: new Set(cells.map((c) => `${c.gridX},${c.gridZ}`)),
      };
    }

    return null;
  }, [
    effectiveRoomId,
    roomBounds,
    hoveredCell,
    isEditMode,
    isMovingSelected,
    pendingCatalog,
    pendingRotation,
    placedItems,
    selectedCatalog,
    selectedItem,
  ]);

  const surfacePreviewState = useMemo(() => {
    if (!isEditMode || !hoveredSurfaceCell) return null;

    if (pendingCatalog && pendingCatalog.layer === 'surface') {
      const candidate: PlacedItem = {
        instanceId: '__surface_preview__',
        itemId: pendingCatalog.id,
        layer: 'surface',
        surfaceId: hoveredSurfaceCell.surfaceId,
        surfaceX: hoveredSurfaceCell.surfaceX,
        surfaceZ: hoveredSurfaceCell.surfaceZ,
        rotation: pendingRotation,
      };
      const cells = getOccupiedCells(
        hoveredSurfaceCell.surfaceX,
        hoveredSurfaceCell.surfaceZ,
        pendingCatalog.footprint,
        pendingRotation,
      );
      return {
        surfaceId: hoveredSurfaceCell.surfaceId,
        valid: canPlaceItem(candidate, placedItems, undefined, effectiveRoomId, roomBounds),
        keys: new Set(cells.map((c) => `${c.gridX},${c.gridZ}`)),
      };
    }

    if (
      isMovingSelected &&
      selectedItem &&
      selectedCatalog &&
      selectedCatalog.layer === 'surface'
    ) {
      const candidate: PlacedItem = {
        ...selectedItem,
        surfaceId: hoveredSurfaceCell.surfaceId,
        surfaceX: hoveredSurfaceCell.surfaceX,
        surfaceZ: hoveredSurfaceCell.surfaceZ,
      };
      const cells = getOccupiedCells(
        hoveredSurfaceCell.surfaceX,
        hoveredSurfaceCell.surfaceZ,
        selectedCatalog.footprint,
        selectedItem.rotation,
      );
      return {
        surfaceId: hoveredSurfaceCell.surfaceId,
        valid: canPlaceItem(candidate, placedItems, selectedItem.instanceId, effectiveRoomId, roomBounds),
        keys: new Set(cells.map((c) => `${c.gridX},${c.gridZ}`)),
      };
    }

    return null;
  }, [
    effectiveRoomId,
    roomBounds,
    hoveredSurfaceCell,
    isEditMode,
    isMovingSelected,
    pendingCatalog,
    pendingRotation,
    placedItems,
    selectedCatalog,
    selectedItem,
  ]);

  const wallPreviewState = useMemo(() => {
    if (!isEditMode || !hoveredWallCell) return null;

    if (pendingCatalog && pendingCatalog.layer === 'wall') {
      const candidate: PlacedItem = {
        instanceId: '__wall_preview__',
        itemId: pendingCatalog.id,
        layer: 'wall',
        wallId: hoveredWallCell.wallId,
        wallX: hoveredWallCell.wallX,
        wallY: hoveredWallCell.wallY,
        rotation: 0,
      };
      const [w, h] = pendingCatalog.footprint;
      const keys = new Set<string>();
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
          keys.add(`${hoveredWallCell.wallX + dx},${hoveredWallCell.wallY + dy}`);
        }
      }
      return {
        wallId: hoveredWallCell.wallId,
        valid: canPlaceItem(candidate, placedItems, undefined, effectiveRoomId, roomBounds),
        keys,
      };
    }

    if (
      isMovingSelected &&
      selectedItem &&
      selectedCatalog &&
      selectedCatalog.layer === 'wall'
    ) {
      const candidate: PlacedItem = {
        ...selectedItem,
        wallId: hoveredWallCell.wallId,
        wallX: hoveredWallCell.wallX,
        wallY: hoveredWallCell.wallY,
      };
      const [w, h] = selectedCatalog.footprint;
      const keys = new Set<string>();
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
          keys.add(`${hoveredWallCell.wallX + dx},${hoveredWallCell.wallY + dy}`);
        }
      }
      return {
        wallId: hoveredWallCell.wallId,
        valid: canPlaceItem(candidate, placedItems, selectedItem.instanceId, effectiveRoomId, roomBounds),
        keys,
      };
    }

    return null;
  }, [
    effectiveRoomId,
    roomBounds,
    hoveredWallCell,
    isEditMode,
    isMovingSelected,
    pendingCatalog,
    placedItems,
    selectedCatalog,
    selectedItem,
  ]);

  const occupiedSlotIds = useMemo(() => {
    const set = new Set<string>();
    for (const item of placedItems) {
      if (item.slotId) set.add(item.slotId);
      if (item.itemId === 'prop_monitor_uw' || item.itemId === 'prop_laptop') {
        set.add('desk_back_center');
      }
      if (item.itemId === 'prop_lamp') {
        set.add('desk_back_left');
      }
      if (item.itemId === 'prop_deskmat') {
        set.add('desk_mat');
      }
    }
    return set;
  }, [placedItems]);

  const hasUltrawideMonitor = occupiedSlotIds.has('desk_back_center');

  // Hide built-in GLB monitors when player places an upgraded Ultrawide Monitor or Study Laptop
  useEffect(() => {
    for (const node of defaultMonitorNodesRef.current) {
      node.visible = !hasUltrawideMonitor;
    }
  }, [hasUltrawideMonitor]);

  return (
    <group name="room-diorama">
      {/* Room 3D Environment: Starter Room, Kamar Kos Hujan, or Blender GLB */}
      {effectiveRoomId === 'starter_room' ? (
        <StarterRoom
          key="starter_room"
          bounds={roomBounds}
          openings={wallOpenings}
          onPrepare={handlePrepareStudio}
        />
      ) : effectiveRoomId === 'indo_kos_rain' ? (
        <IndoKosRoom
          key="indo_kos_rain"
          onPrepare={handlePrepareStudio}
          occupiedSlots={occupiedSlotIds}
        />
      ) : (
        <GlbModel
          key={effectiveRoomId}
          url={activeRoomUrl}
          fallback={<RoomPlaceholderFallback />}
          onPrepare={handlePrepareStudio}
        />
      )}

      {/* Equipped Ergonomic Chair replaces default static studio chair in non-starter rooms */}
      {isErgoChairEquipped && effectiveRoomId !== 'starter_room' && (
        <group
          name="equipped-ergonomic-chair"
          position={[
            roomTheme.characterPosition[0],
            roomTheme.characterPosition[1],
            roomTheme.characterPosition[2],
          ]}
          rotation={[0, roomTheme.characterRotationY + Math.PI / 2, 0]}
        >
          <ErgonomicChairMesh />
        </group>
      )}

      {/* 3D Ghost Preview in Edit Room Mode when hovering grid cells */}
      {isEditMode && hoveredCell && previewState && (() => {
        const ghostItem =
          pendingCatalog &&
          (pendingCatalog.layer === 'flooring' || pendingCatalog.layer === 'main')
            ? { itemId: pendingCatalog.id, footprint: pendingCatalog.footprint, rotation: pendingRotation }
            : isMovingSelected &&
                selectedItem &&
                selectedCatalog &&
                (selectedCatalog.layer === 'flooring' || selectedCatalog.layer === 'main')
              ? { itemId: selectedCatalog.id, footprint: selectedCatalog.footprint, rotation: selectedItem.rotation }
              : null;
        if (!ghostItem) return null;
        const [gx, gz] = getFootprintWorldCenter(
          hoveredCell.gridX,
          hoveredCell.gridZ,
          ghostItem.footprint,
          ghostItem.rotation,
        );
        return (
          <group name="edit-ghost-preview" position={[gx, 0.025, gz]}>
            <FurnitureItem
              itemId={ghostItem.itemId}
              position={[0, 0, 0]}
              rotationY={(ghostItem.rotation * Math.PI) / 180}
            />
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.28, 0.35, 24]} />
              <meshBasicMaterial
                color={previewState.valid ? '#7A9A7E' : '#C84B31'}
                transparent
                opacity={0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })()}

      {/* 3D Ghost Preview on Desk Sub-Grid when hovering a 6x3 cell */}
      {isEditMode && hoveredSurfaceCell && surfacePreviewState && (() => {
        const ghostItem =
          pendingCatalog && pendingCatalog.layer === 'surface'
            ? {
                itemId: pendingCatalog.id,
                footprint: pendingCatalog.footprint,
                rotation: pendingRotation,
                surfaceRole: pendingCatalog.surfaceRole,
              }
            : isMovingSelected &&
                selectedItem &&
                selectedCatalog &&
                selectedCatalog.layer === 'surface'
              ? {
                  itemId: selectedCatalog.id,
                  footprint: selectedCatalog.footprint,
                  rotation: selectedItem.rotation,
                  surfaceRole: selectedCatalog.surfaceRole,
                }
              : null;
        if (!ghostItem) return null;
        const surface = surfaceGrids.find((s) => s.id === hoveredSurfaceCell.surfaceId);
        if (!surface) return null;
        const [sx, sy, sz] = getSurfaceCellWorldCenter(
          surface,
          hoveredSurfaceCell.surfaceX,
          hoveredSurfaceCell.surfaceZ,
          ghostItem.footprint,
          ghostItem.rotation,
        );
        const yOffset = ghostItem.surfaceRole === 'underlay' ? 0.004 : 0.012;
        return (
          <group name="edit-surface-ghost-preview" position={[sx, sy + yOffset, sz]}>
            <FurnitureItem
              itemId={ghostItem.itemId}
              position={[0, 0, 0]}
              rotationY={surface.rotationY + (ghostItem.rotation * Math.PI) / 180}
              monitorTexture={
                ghostItem.itemId === 'prop_monitor_uw' || ghostItem.itemId === 'prop_laptop'
                  ? liveMonitorTexture
                  : null
              }
              clockTexture={ghostItem.itemId === 'prop_clock_led' ? liveClockTexture : null}
            />
            <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.1, 0.14, 20]} />
              <meshBasicMaterial
                color={surfacePreviewState.valid ? '#7A9A7E' : '#C84B31'}
                transparent
                opacity={0.9}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })()}

      {/* 3D Ghost Preview on 8x4 Wall Grid when hovering a wall cell */}
      {isEditMode && hoveredWallCell && wallPreviewState && (() => {
        const ghostItem =
          pendingCatalog && pendingCatalog.layer === 'wall'
            ? { itemId: pendingCatalog.id, footprint: pendingCatalog.footprint }
            : isMovingSelected &&
                selectedItem &&
                selectedCatalog &&
                selectedCatalog.layer === 'wall'
              ? { itemId: selectedCatalog.id, footprint: selectedCatalog.footprint }
              : null;
        if (!ghostItem) return null;
        const wall = getWallGrid(effectiveRoomId, hoveredWallCell.wallId, starterRoomTier);
        const [wx, wy, wz] = getWallCellWorldCenter(
          wall,
          hoveredWallCell.wallX,
          hoveredWallCell.wallY,
          ghostItem.footprint,
        );
        const offsetNudge = ghostItem.itemId === STARTER_WINDOW_ID ? 0.11 : 0.018;
        const gx = wall.id === 'wall_left' ? wx + offsetNudge : wx;
        const gz = wall.id === 'wall_back' ? wz + offsetNudge : wz;
        return (
          <group name="edit-wall-ghost-preview" position={[gx, wy, gz]}>
            <FurnitureItem
              itemId={ghostItem.itemId}
              position={[0, 0, 0]}
              rotationY={wall.rotationY}
              timeOfDay={timeOfDay}
            />
            <mesh
              position={[
                wall.id === 'wall_left' ? 0.03 : 0,
                0,
                wall.id === 'wall_back' ? 0.03 : 0,
              ]}
              rotation={[0, wall.rotationY, 0]}
            >
              <ringGeometry args={[0.18, 0.23, 24]} />
              <meshBasicMaterial
                color={wallPreviewState.valid ? '#7A9A7E' : '#C84B31'}
                transparent
                opacity={0.9}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })()}

      {/* Placed Furniture & Props from Shop */}
      <group name="placed-items">
        {placedItems.map((placed) => {
          const catalogItem = getCatalogItem(placed.itemId);
          if (!catalogItem) return null;

          if (placed.layer === 'wall') {
            if (
              !placed.wallId ||
              placed.wallX === undefined ||
              placed.wallY === undefined
            ) {
              return null;
            }
            const wall = getWallGrid(effectiveRoomId, placed.wallId, starterRoomTier);
            const [wx, wy, wz] = getWallCellWorldCenter(
              wall,
              placed.wallX,
              placed.wallY,
              catalogItem.footprint,
            );
            return (
              <FurnitureItem
                key={placed.instanceId}
                itemId={placed.itemId}
                position={[wx, wy, wz]}
                rotationY={wall.rotationY}
                isEditMode={isEditMode}
                isSelected={selectedInstanceId === placed.instanceId}
                timeOfDay={timeOfDay}
                onSelect={() => onSelectInstance(placed.instanceId)}
              />
            );
          }

          if (placed.layer === 'surface') {
            if (placed.surfaceX === undefined || placed.surfaceZ === undefined) return null;
            const surface = surfaceGrids.find(
              (s) => s.id === (placed.surfaceId ?? DEFAULT_SURFACE_ID),
            );
            if (!surface) return null;
            const [sx, sy, sz] = getSurfaceCellWorldCenter(
              surface,
              placed.surfaceX,
              placed.surfaceZ,
              catalogItem.footprint,
              placed.rotation,
            );
            const yOffset = catalogItem.surfaceRole === 'underlay' ? 0.001 : 0.008;
            return (
              <FurnitureItem
                key={placed.instanceId}
                itemId={placed.itemId}
                position={[sx, sy + yOffset, sz]}
                rotationY={surface.rotationY + (placed.rotation * Math.PI) / 180}
                isEditMode={isEditMode}
                isSelected={selectedInstanceId === placed.instanceId}
                monitorTexture={
                  placed.itemId === 'prop_monitor_uw' || placed.itemId === 'prop_laptop'
                    ? liveMonitorTexture
                    : null
                }
                clockTexture={placed.itemId === 'prop_clock_led' ? liveClockTexture : null}
                isCoffeeSteaming={isCoffeeSteaming}
                onSelect={() => onSelectInstance(placed.instanceId)}
              />
            );
          }

          if (placed.gridX === undefined || placed.gridZ === undefined) return null;
          const [wx, wz] = getFootprintWorldCenter(
            placed.gridX,
            placed.gridZ,
            catalogItem.footprint,
            placed.rotation,
          );
          const rotRad = (placed.rotation * Math.PI) / 180;
          return (
            <FurnitureItem
              key={placed.instanceId}
              itemId={placed.itemId}
              position={[wx, 0, wz]}
              rotationY={rotRad}
              isEditMode={isEditMode}
              isSelected={selectedInstanceId === placed.instanceId}
              useErgoChairVisual={
                placed.itemId === STARTER_CHAIR_ID && isErgoChairEquipped
              }
              onSelect={() => onSelectInstance(placed.instanceId)}
            />
          );
        })}
      </group>

      {/* Edit Room Dynamic Grid Overlay + No-Block Zone + Slot Markers */}
      {isEditMode && (
        <group name="edit-grid-overlay">
          {gridCells.map((cell) => {
            const [wx, wz] = gridToWorld(cell.gridX, cell.gridZ);
            const key = `${cell.gridX},${cell.gridZ}`;
            const isPreview = previewState?.keys.has(key) ?? false;
            const noBlock = isNoBlockZone(cell, effectiveRoomId);
            const reserved = isReservedMainCell(cell, effectiveRoomId);

            let color = '#FFFFFF';
            let opacity = 0.08;
            if (isPreview) {
              color = previewState?.valid ? '#7A9A7E' : '#C84B31';
              opacity = 0.55;
            } else if (noBlock) {
              color = '#C84B31';
              opacity = 0.42;
            } else if (reserved) {
              color = '#6E6A66';
              opacity = 0.22;
            }

            return (
              <mesh
                key={key}
                position={[wx, 0.018, wz]}
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHoveredCell(cell);
                }}
                onPointerOut={() => {
                  setHoveredCell((prev) =>
                    prev && prev.gridX === cell.gridX && prev.gridZ === cell.gridZ
                      ? null
                      : prev,
                  );
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (pendingItemId || isMovingSelected) {
                    onPlaceOnCell(cell.gridX, cell.gridZ);
                  } else {
                    const rug = placedItems.find((item) => {
                      if (item.layer !== 'flooring') return false;
                      if (item.gridX === undefined || item.gridZ === undefined) return false;
                      const cat = getCatalogItem(item.itemId);
                      if (!cat) return false;
                      return getOccupiedCells(
                        item.gridX,
                        item.gridZ,
                        cat.footprint,
                        item.rotation,
                      ).some((c) => c.gridX === cell.gridX && c.gridZ === cell.gridZ);
                    });
                    onSelectInstance(rug ? rug.instanceId : null);
                  }
                }}
              >
                <planeGeometry args={[0.46, 0.46]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={opacity}
                  depthWrite={false}
                />
              </mesh>
            );
          })}

          {/* Nested Desk Sub-Grid Overlay (e.g., 7x3 tiles on top of desk) */}
          {surfaceGrids.map((surface) => {
            const cells: { surfaceX: number; surfaceZ: number }[] = [];
            for (let z = 0; z < surface.rows; z++) {
              for (let x = 0; x < surface.cols; x++) {
                cells.push({ surfaceX: x, surfaceZ: z });
              }
            }
            const isSurfaceActive =
              pendingCatalog?.layer === 'surface' ||
              (isMovingSelected && selectedCatalog?.layer === 'surface');

            return (
              <group key={surface.id} name={`surface-subgrid-${surface.id}`}>
                {cells.map(({ surfaceX, surfaceZ }) => {
                  const [sx, sy, sz] = getSurfaceCellWorldCenter(
                    surface,
                    surfaceX,
                    surfaceZ,
                  );
                  const key = `${surfaceX},${surfaceZ}`;
                  const isPreview =
                    surfacePreviewState?.surfaceId === surface.id &&
                    surfacePreviewState.keys.has(key);

                  let color = '#FFFFFF';
                  let opacity = isSurfaceActive ? 0.24 : 0.08;
                  if (isPreview) {
                    color = surfacePreviewState?.valid ? '#7A9A7E' : '#C84B31';
                    opacity = 0.65;
                  }

                  const tileSize = surface.cellSize - 0.022;
                  return (
                    <mesh
                      key={`${surface.id}-${key}`}
                      position={[sx, sy + 0.011, sz]}
                      rotation={[-Math.PI / 2, 0, surface.rotationY]}
                      onPointerOver={(e) => {
                        e.stopPropagation();
                        setHoveredSurfaceCell({
                          surfaceId: surface.id,
                          surfaceX,
                          surfaceZ,
                        });
                      }}
                      onPointerOut={() => {
                        setHoveredSurfaceCell((prev) =>
                          prev &&
                          prev.surfaceId === surface.id &&
                          prev.surfaceX === surfaceX &&
                          prev.surfaceZ === surfaceZ
                            ? null
                            : prev,
                        );
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isSurfaceActive) {
                          onPlaceOnSurface(surface.id, surfaceX, surfaceZ);
                        } else {
                          const underlay = placedItems.find((item) => {
                            if (item.layer !== 'surface') return false;
                            if ((item.surfaceId ?? DEFAULT_SURFACE_ID) !== surface.id) return false;
                            if (item.surfaceX === undefined || item.surfaceZ === undefined) return false;
                            const cat = getCatalogItem(item.itemId);
                            if (!cat || cat.surfaceRole !== 'underlay') return false;
                            return getOccupiedCells(
                              item.surfaceX,
                              item.surfaceZ,
                              cat.footprint,
                              item.rotation,
                            ).some((c) => c.gridX === surfaceX && c.gridZ === surfaceZ);
                          });
                          onSelectInstance(underlay ? underlay.instanceId : null);
                        }
                      }}
                    >
                      <planeGeometry args={[tileSize, tileSize]} />
                      <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={opacity}
                        depthWrite={false}
                      />
                    </mesh>
                  );
                })}
              </group>
            );
          })}

          {/* 2D Wall Grid Overlay (8x4 on Back Wall & Left Wall) */}
          {wallGrids.map((wall) => {
            const cells: { wallX: number; wallY: number }[] = [];
            for (let y = 0; y < wall.rows; y++) {
              for (let x = 0; x < wall.cols; x++) {
                cells.push({ wallX: x, wallY: y });
              }
            }
            const isWallActive =
              pendingCatalog?.layer === 'wall' ||
              (isMovingSelected && selectedCatalog?.layer === 'wall');

            return (
              <group key={wall.id} name={`wall-grid-${wall.id}`}>
                {cells.map(({ wallX, wallY }) => {
                  const blocked = isWallCellBlocked(wall, wallX, wallY);
                  if (blocked && !isWallActive) return null;

                  const [wx, wy, wz] = getWallCellWorldCenter(wall, wallX, wallY);
                  const key = `${wallX},${wallY}`;
                  const isPreview =
                    wallPreviewState?.wallId === wall.id &&
                    wallPreviewState.keys.has(key);

                  let color = '#FFFFFF';
                  let opacity = isWallActive ? 0.2 : 0.06;
                  if (isPreview) {
                    color = wallPreviewState?.valid ? '#7A9A7E' : '#C84B31';
                    opacity = 0.6;
                  } else if (blocked) {
                    color = '#C84B31';
                    opacity = 0.2;
                  }

                  const tileSize = wall.cellSize - 0.04;
                  const nudge = 0.012;
                  return (
                    <mesh
                      key={`${wall.id}-${key}`}
                      position={[
                        wall.id === 'wall_left' ? wx + nudge : wx,
                        wy,
                        wall.id === 'wall_back' ? wz + nudge : wz,
                      ]}
                      rotation={[0, wall.rotationY, 0]}
                      onPointerOver={(e) => {
                        e.stopPropagation();
                        setHoveredWallCell({ wallId: wall.id, wallX, wallY });
                      }}
                      onPointerOut={() => {
                        setHoveredWallCell((prev) =>
                          prev &&
                          prev.wallId === wall.id &&
                          prev.wallX === wallX &&
                          prev.wallY === wallY
                            ? null
                            : prev,
                        );
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isWallActive) {
                          onPlaceOnWall(wall.id, wallX, wallY);
                        } else {
                          const wallItem = placedItems.find((item) => {
                            if (item.layer !== 'wall') return false;
                            if (item.wallId !== wall.id) return false;
                            if (item.wallX === undefined || item.wallY === undefined) return false;
                            const cat = getCatalogItem(item.itemId);
                            if (!cat) return false;
                            const [w, h] = cat.footprint;
                            return (
                              wallX >= item.wallX &&
                              wallX < item.wallX + w &&
                              wallY >= item.wallY &&
                              wallY < item.wallY + h
                            );
                          });
                          onSelectInstance(wallItem ? wallItem.instanceId : null);
                        }
                      }}
                    >
                      <planeGeometry args={[tileSize, tileSize]} />
                      <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={opacity}
                        side={THREE.DoubleSide}
                        depthWrite={false}
                      />
                    </mesh>
                  );
                })}
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
