import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, RotateCw, ShoppingBag, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import { CAMERA_RESET_EVENT } from './components/canvas/CameraRig.tsx';
import type { PetMood } from './components/canvas/Pet.tsx';
import { Scene } from './components/canvas/Scene.tsx';
import { AuthModal } from './components/hud/AuthModal.tsx';
import { FeedbackModal } from './components/hud/FeedbackModal.tsx';
import { OnboardingCard } from './components/hud/OnboardingCard.tsx';
import { ReflectionModal } from './components/hud/ReflectionModal.tsx';
import { ShopModal } from './components/hud/ShopModal.tsx';
import { SoundMixer } from './components/hud/SoundMixer.tsx';
import { StudyProfileModal } from './components/hud/StudyProfileModal.tsx';
import { TaskDrawer } from './components/hud/TaskDrawer.tsx';
import { TimerWidget } from './components/hud/TimerWidget.tsx';
import { TopBar } from './components/hud/TopBar.tsx';
import { WardrobeModal } from './components/hud/WardrobeModal.tsx';
import {
  CATALOG,
  ERGONOMIC_CHAIR_ID,
  STARTER_WINDOW_ID,
  getCatalogItem,
} from './data/catalog.ts';
import { getUnlockedChapterIds } from './lib/progression.ts';
import { playCompletionChime } from './lib/soundEffects.ts';
import { getTimeOfDayFromDate, isDarkAtmosphere } from './lib/timeOfDay.ts';
import {
  flushCloudSyncQueue,
  isCloudHydrating,
  pullAndMergeCloudState,
  pushProfileToCloud,
  pushRoomLayoutToCloud,
  pushSessionToCloud,
} from './services/cloudSync.ts';
import { useAuthStore } from './store/useAuthStore.ts';
import { useRoomStore } from './store/useRoomStore.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from './store/useSessionStore.ts';
import { useUserStore } from './store/useUserStore.ts';
import type {
  CharacterState,
  PlacedItem,
  RotationDeg,
  SessionPhase,
  TimeOfDay,
  WallId,
} from './types/loftin.ts';

function createInstanceId(itemId: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${itemId}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${itemId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function App() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const atmosphereLock = useUserStore((s) => s.atmosphereLock);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const active = useSessionStore((s) => s.active);
  const isLockingIn = useSessionStore(selectIsLockingIn);

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const placedItems = placedItemsByRoom[activeRoomId] ?? [];
  const setEditMode = useRoomStore((s) => s.setEditMode);
  const placeItem = useRoomStore((s) => s.placeItem);
  const moveItem = useRoomStore((s) => s.moveItem);
  const moveSurfaceItem = useRoomStore((s) => s.moveSurfaceItem);
  const moveWallItem = useRoomStore((s) => s.moveWallItem);
  const rotateItem = useRoomStore((s) => s.rotateItem);
  const removeItem = useRoomStore((s) => s.removeItem);
  const setRoomItems = useRoomStore((s) => s.setRoomItems);
  const resetRoomToDefault = useRoomStore((s) => s.resetRoomToDefault);

  const [clockTimeOfDay, setClockTimeOfDay] = useState<TimeOfDay>(() =>
    getTimeOfDayFromDate(),
  );
  const [isTasksOpen, setIsTasksOpen] = useState(false);
  const [isSoundOpen, setIsSoundOpen] = useState(false);
  const [hasActiveSound, setHasActiveSound] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isWardrobeOpen, setIsWardrobeOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [blurtNote, setBlurtNote] = useState('');
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Edit Room interactive state
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [pendingRotation, setPendingRotation] = useState<RotationDeg>(0);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [isMovingSelected, setIsMovingSelected] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const editSnapshotRef = useRef<PlacedItem[] | null>(null);

  const prevPhaseRef = useRef<SessionPhase | null>(active?.phase ?? null);

  useEffect(() => {
    const syncClock = () => {
      setClockTimeOfDay(getTimeOfDayFromDate());
    };

    const intervalId = window.setInterval(syncClock, 60_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Sync camera, Focus Lock, and walk transition with session phase changes.
  useEffect(() => {
    const currentPhase = active?.phase ?? null;
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = currentPhase;

    if (currentPhase === 'focus') {
      setIsShopOpen(false);
      setIsWardrobeOpen(false);
      setPendingItemId(null);
      setSelectedInstanceId(null);
      setIsMovingSelected(false);
      useRoomStore.getState().setEditMode(false);
      useRoomStore.getState().setCameraMode(useUserStore.getState().focusCamera);
    } else if (currentPhase === 'reflection' && prevPhase === 'focus') {
      playCompletionChime();
    } else if (
      (currentPhase === 'break' || currentPhase === null) &&
      (prevPhase === 'focus' || prevPhase === 'reflection')
    ) {
      useRoomStore.getState().setCameraMode('isometric');
    } else if (currentPhase === null && prevPhase === 'break') {
      playCompletionChime();
      showToast('Break complete — ready when you are!');
    }
  }, [active?.phase, showToast]);

  // Subscribe to Supabase OAuth / session state changes on mount (no-op when offline/unconfigured).
  useEffect(() => {
    return useAuthStore.getState().initAuthListener();
  }, []);

  // Auto-Sync Cloud Save: pull on sign-in, debounced push on store changes, flush queue when online.
  useEffect(() => {
    const userId = currentUser?.id;
    if (!userId || currentUser.role === 'admin') return;

    void pullAndMergeCloudState(userId);

    let profileTimer: number | null = null;
    let roomTimer: number | null = null;

    const unsubUser = useUserStore.subscribe(() => {
      if (isCloudHydrating()) return;
      if (profileTimer !== null) window.clearTimeout(profileTimer);
      profileTimer = window.setTimeout(() => {
        void pushProfileToCloud(userId);
      }, 1200);
    });

    const unsubRoom = useRoomStore.subscribe((state) => {
      if (isCloudHydrating()) return;
      if (roomTimer !== null) window.clearTimeout(roomTimer);
      const roomId = useUserStore.getState().activeRoomId ?? 'starter_room';
      const items = state.placedItemsByRoom[roomId] ?? [];
      roomTimer = window.setTimeout(() => {
        void pushRoomLayoutToCloud(userId, roomId, items);
      }, 1200);
    });

    const handleOnline = () => {
      void flushCloudSyncQueue(userId);
    };
    window.addEventListener('online', handleOnline);

    return () => {
      unsubUser();
      unsubRoom();
      if (profileTimer !== null) window.clearTimeout(profileTimer);
      if (roomTimer !== null) window.clearTimeout(roomTimer);
      window.removeEventListener('online', handleOnline);
    };
  }, [currentUser]);

  // Restore focus camera on reload mid-session.
  useEffect(() => {
    if (active?.phase === 'focus') {
      useRoomStore.getState().setCameraMode(useUserStore.getState().focusCamera);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isCelebrating) return;
    const timer = window.setTimeout(() => setIsCelebrating(false), 2400);
    return () => window.clearTimeout(timer);
  }, [isCelebrating]);

  const exitEditMode = useCallback(() => {
    setPendingItemId(null);
    setSelectedInstanceId(null);
    setIsMovingSelected(false);
    setIsConfirmingReset(false);
    editSnapshotRef.current = null;
    setEditMode(false);
  }, [setEditMode]);

  const handleToggleEditMode = useCallback(() => {
    if (isLockingIn) return;
    if (isEditMode) {
      exitEditMode();
    } else {
      editSnapshotRef.current = placedItems.map((item) => ({ ...item }));
      setIsShopOpen(false);
      setPendingItemId(null);
      setSelectedInstanceId(null);
      setIsMovingSelected(false);
      setIsConfirmingReset(false);
      setEditMode(true);
    }
  }, [exitEditMode, isEditMode, isLockingIn, placedItems, setEditMode]);

  const handleStartPlaceItem = useCallback(
    (itemId: string) => {
      if (isLockingIn) return;
      if (!isEditMode) {
        editSnapshotRef.current = placedItems.map((item) => ({ ...item }));
      }
      setEditMode(true);
      setSelectedInstanceId(null);
      setIsMovingSelected(false);
      setIsConfirmingReset(false);
      setPendingItemId(itemId);
      setPendingRotation(0);
    },
    [isEditMode, isLockingIn, placedItems, setEditMode],
  );

  const handleRevertEditSession = useCallback(() => {
    if (editSnapshotRef.current !== null) {
      setRoomItems(editSnapshotRef.current, activeRoomId);
    }
    exitEditMode();
    showToast('Changes cancelled');
  }, [activeRoomId, exitEditMode, setRoomItems, showToast]);

  const handleRotateAction = useCallback(() => {
    if (pendingItemId) {
      setPendingRotation((r) => ((r + 90) % 360) as RotationDeg);
    } else if (selectedInstanceId) {
      rotateItem(selectedInstanceId);
    }
  }, [pendingItemId, rotateItem, selectedInstanceId]);

  // Keyboard shortcuts in Edit Room mode: R to rotate, Escape to cancel/exit.
  useEffect(() => {
    if (!isEditMode) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        handleRotateAction();
      } else if (event.key === 'Escape') {
        if (pendingItemId) {
          setPendingItemId(null);
        } else if (isMovingSelected) {
          setIsMovingSelected(false);
        } else if (selectedInstanceId) {
          setSelectedInstanceId(null);
        } else {
          exitEditMode();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    exitEditMode,
    handleRotateAction,
    isEditMode,
    isMovingSelected,
    pendingItemId,
    selectedInstanceId,
  ]);

  // Global keyboard shortcuts: 1/2/3 switch cameras, Escape closes open overlays.
  useEffect(() => {
    const handleGlobalKeys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (event.key === '1' || event.key === '2' || event.key === '3') {
        const mode =
          event.key === '1'
            ? 'isometric'
            : event.key === '2'
              ? 'topdown'
              : 'lockin';
        useRoomStore.getState().setCameraMode(mode);
        window.dispatchEvent(new CustomEvent(CAMERA_RESET_EVENT));
        if (isLockingIn) {
          useUserStore.getState().setFocusCamera(mode);
        }
      } else if (event.key === 'Escape' && !isEditMode) {
        setIsShopOpen(false);
        setIsWardrobeOpen(false);
        setIsProfileOpen(false);
        setIsAuthOpen(false);
        setIsFeedbackOpen(false);
        setIsTasksOpen(false);
        setIsSoundOpen(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [isEditMode, isLockingIn]);

  const handlePlaceOnCell = useCallback(
    (gridX: number, gridZ: number) => {
      if (pendingItemId) {
        const catalogItem = getCatalogItem(pendingItemId);
        if (
          !catalogItem ||
          (catalogItem.layer !== 'flooring' && catalogItem.layer !== 'main')
        ) {
          return;
        }
        const ok = placeItem({
          instanceId: createInstanceId(catalogItem.id),
          itemId: catalogItem.id,
          layer: catalogItem.layer,
          gridX,
          gridZ,
          rotation: pendingRotation,
        });
        if (ok) {
          setPendingItemId(null);
          setPendingRotation(0);
          showToast(`Placed ${catalogItem.name}`);
        }
        return;
      }

      if (isMovingSelected && selectedInstanceId) {
        const ok = moveItem(selectedInstanceId, gridX, gridZ);
        if (ok) {
          setIsMovingSelected(false);
          setSelectedInstanceId(null);
          showToast('Item moved');
        }
      }
    },
    [
      isMovingSelected,
      moveItem,
      pendingItemId,
      pendingRotation,
      placeItem,
      selectedInstanceId,
      showToast,
    ],
  );

  const handlePlaceOnSurface = useCallback(
    (surfaceId: string, surfaceX: number, surfaceZ: number) => {
      if (pendingItemId) {
        const catalogItem = getCatalogItem(pendingItemId);
        if (!catalogItem || catalogItem.layer !== 'surface') return;
        const ok = placeItem({
          instanceId: createInstanceId(catalogItem.id),
          itemId: catalogItem.id,
          layer: 'surface',
          surfaceId,
          surfaceX,
          surfaceZ,
          rotation: pendingRotation,
        });
        if (ok) {
          setPendingItemId(null);
          setPendingRotation(0);
          showToast(`Placed ${catalogItem.name}`);
        }
        return;
      }

      if (isMovingSelected && selectedInstanceId) {
        const target = placedItems.find((item) => item.instanceId === selectedInstanceId);
        if (!target || target.layer !== 'surface') return;
        const ok = moveSurfaceItem(selectedInstanceId, surfaceId, surfaceX, surfaceZ);
        if (ok) {
          setIsMovingSelected(false);
          setSelectedInstanceId(null);
          showToast('Item moved');
        }
      }
    },
    [
      isMovingSelected,
      moveSurfaceItem,
      pendingItemId,
      pendingRotation,
      placeItem,
      placedItems,
      selectedInstanceId,
      showToast,
    ],
  );

  const handlePlaceOnWall = useCallback(
    (wallId: WallId, wallX: number, wallY: number) => {
      if (pendingItemId) {
        const catalogItem = getCatalogItem(pendingItemId);
        if (!catalogItem || catalogItem.layer !== 'wall') {
          return;
        }
        const ok = placeItem({
          instanceId: createInstanceId(catalogItem.id),
          itemId: catalogItem.id,
          layer: 'wall',
          wallId,
          wallX,
          wallY,
          rotation: 0,
        });
        if (ok) {
          setPendingItemId(null);
          showToast(`Placed ${catalogItem.name}`);
        }
        return;
      }

      if (isMovingSelected && selectedInstanceId) {
        const target = placedItems.find((item) => item.instanceId === selectedInstanceId);
        if (!target || target.layer !== 'wall') return;
        const ok = moveWallItem(selectedInstanceId, wallId, wallX, wallY);
        if (ok) {
          setIsMovingSelected(false);
          setSelectedInstanceId(null);
          showToast('Wall item moved');
        }
      }
    },
    [
      isMovingSelected,
      moveWallItem,
      pendingItemId,
      placeItem,
      placedItems,
      selectedInstanceId,
      showToast,
    ],
  );

  const timeOfDay = atmosphereLock ?? clockTimeOfDay;
  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1C2029]/86 border border-white/10 text-[#F4EFE6] shadow-[0_6px_24px_rgba(0,0,0,0.28)] backdrop-blur-md'
    : 'bg-[#FAF6F0]/88 border border-[#DDD3C4]/80 text-[#2E2A27] shadow-[0_6px_22px_rgba(68,52,36,0.09)] backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B5B0A8]' : 'text-[#756D65]';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-[#E8DFD1]/70';

  const characterState: CharacterState = isCelebrating
    ? 'Celebrate'
    : active?.phase === 'focus' || active?.phase === 'reflection'
      ? 'Sit_Focus'
      : 'Sit_Break';

  const unplacedOwnedItems = CATALOG.filter(
    (item) =>
      item.id !== ERGONOMIC_CHAIR_ID &&
      (item.id !== STARTER_WINDOW_ID || activeRoomId === 'starter_room') &&
      ownedItemIds.includes(item.id) &&
      !placedItems.some((placed) => placed.itemId === item.id),
  );

  const pendingCatalog = pendingItemId ? getCatalogItem(pendingItemId) : undefined;
  const selectedPlaced = selectedInstanceId
    ? placedItems.find((item) => item.instanceId === selectedInstanceId)
    : undefined;
  const selectedCatalog = selectedPlaced
    ? getCatalogItem(selectedPlaced.itemId)
    : undefined;
  const canRotateSelected =
    selectedPlaced?.layer === 'main' ||
    selectedPlaced?.layer === 'flooring' ||
    selectedPlaced?.layer === 'surface';

  const petMood: PetMood = isCelebrating
    ? 'celebrate'
    : active?.phase === 'focus' || active?.phase === 'reflection'
      ? 'sleep'
      : 'awake';

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <Scene
        timeOfDay={timeOfDay}
        characterState={characterState}
        petMood={petMood}
        pendingItemId={pendingItemId}
        pendingRotation={pendingRotation}
        selectedInstanceId={selectedInstanceId}
        isMovingSelected={isMovingSelected}
        onPlaceOnCell={handlePlaceOnCell}
        onPlaceOnSurface={handlePlaceOnSurface}
        onPlaceOnWall={handlePlaceOnWall}
        onSelectInstance={(id) => {
          if (id === null) {
            setSelectedInstanceId(null);
            setIsMovingSelected(false);
            return;
          }
          if (id === selectedInstanceId && isMovingSelected) {
            setSelectedInstanceId(null);
            setIsMovingSelected(false);
            return;
          }
          setPendingItemId(null);
          setIsConfirmingReset(false);
          setSelectedInstanceId(id);
          setIsMovingSelected(true);
        }}
        onPetted={(petName) => showToast(`${petName} purrs happily!`)}
        isOverlayPaused={isShopOpen || isProfileOpen || isAuthOpen || isFeedbackOpen}
        isLiveModalOpen={isWardrobeOpen}
      />

      <TopBar
        timeOfDay={timeOfDay}
        isTasksOpen={isTasksOpen}
        isSoundOpen={isSoundOpen}
        hasActiveSound={hasActiveSound}
        onToggleTasks={() => {
          setIsSoundOpen(false);
          setIsTasksOpen((open) => !open);
        }}
        onToggleSound={() => {
          setIsTasksOpen(false);
          setIsSoundOpen((open) => !open);
        }}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onOpenWardrobe={() => setIsWardrobeOpen(true)}
        onOpenShop={() => setIsShopOpen(true)}
        onToggleEditMode={handleToggleEditMode}
      />

      <TaskDrawer
        isOpen={isTasksOpen}
        onClose={() => setIsTasksOpen(false)}
        timeOfDay={timeOfDay}
      />

      <SoundMixer
        isOpen={isSoundOpen}
        onClose={() => setIsSoundOpen(false)}
        timeOfDay={timeOfDay}
        onActiveChange={setHasActiveSound}
      />

      {!isEditMode ? (
        <TimerWidget
          timeOfDay={timeOfDay}
          blurtNote={blurtNote}
          onBlurtNoteChange={setBlurtNote}
        />
      ) : (
        <section
          aria-label="Edit room controls"
          className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3 sm:bottom-5"
        >
          {/* Placing Mode Bar */}
          {pendingCatalog ? (
            <div
              className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full px-3.5 py-2 text-xs ${glassClass}`}
            >
              <span className="font-medium">
                Click a{' '}
                {pendingCatalog.layer === 'surface'
                  ? 'desk grid cell'
                  : pendingCatalog.layer === 'wall'
                    ? 'wall grid cell'
                    : 'floor grid cell'}{' '}
                to place <strong>{pendingCatalog.name}</strong>
              </span>
              {(pendingCatalog.layer === 'flooring' ||
                pendingCatalog.layer === 'main' ||
                pendingCatalog.layer === 'surface') && (
                <button
                  type="button"
                  onClick={handleRotateAction}
                  className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium ${hoverItemClass}`}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono">{pendingRotation}° (R)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPendingItemId(null)}
                className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium ${mutedTextClass} ${hoverItemClass}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          ) : selectedPlaced && selectedCatalog ? (
            /* Direct 1-Click Move Action Bar */
            <div
              className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full px-3.5 py-2 text-xs ${glassClass}`}
            >
              <span className="font-medium">
                Moving <strong>{selectedCatalog.name}</strong> · Click cell
              </span>
              {canRotateSelected && (
                <button
                  type="button"
                  onClick={handleRotateAction}
                  className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium ${hoverItemClass}`}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono">{selectedPlaced.rotation}° (R)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  removeItem(selectedPlaced.instanceId);
                  setSelectedInstanceId(null);
                  setIsMovingSelected(false);
                }}
                className="flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-danger hover:bg-danger/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Store</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedInstanceId(null);
                  setIsMovingSelected(false);
                }}
                aria-label="Cancel move"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${mutedTextClass} ${hoverItemClass}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : isConfirmingReset ? (
            /* Inline Reset Room Confirmation */
            <div
              className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-2 text-xs ${glassClass}`}
            >
              <span className="font-medium">Reset room to default?</span>
              <button
                type="button"
                onClick={() => {
                  resetRoomToDefault(activeRoomId);
                  setSelectedInstanceId(null);
                  setIsMovingSelected(false);
                  setPendingItemId(null);
                  setIsConfirmingReset(false);
                  showToast('Room reset to default (all items stored in inventory)');
                }}
                className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-danger px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Yes, Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingReset(false)}
                className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-medium ${mutedTextClass} ${hoverItemClass}`}
              >
                <span>Cancel</span>
              </button>
            </div>
          ) : (
            /* Default Edit Room Inventory Bar */
            <div
              className={`pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl px-3.5 py-2 text-xs ${glassClass}`}
            >
              {unplacedOwnedItems.length > 0 ? (
                <div className="flex max-w-[65vw] items-center gap-1.5 overflow-x-auto py-0.5">
                  {unplacedOwnedItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleStartPlaceItem(item.id)}
                      className={`flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                        isDark
                          ? 'border-white/10 bg-white/5 hover:bg-white/15'
                          : 'border-black/10 bg-black/[0.03] hover:bg-black/10'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <span className={mutedTextClass}>
                  Click any item to move it right away, or buy more in Shop.
                </span>
              )}

              <button
                type="button"
                onClick={() => setIsConfirmingReset(true)}
                title="Reset room to default"
                className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-danger hover:bg-danger/10`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>

              {editSnapshotRef.current !== null && (
                <button
                  type="button"
                  onClick={handleRevertEditSession}
                  title="Revert changes made in this Edit session"
                  className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium ${mutedTextClass} ${hoverItemClass}`}
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Revert</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsShopOpen(true)}
                className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium ${hoverItemClass}`}
              >
                <ShoppingBag className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
                <span>Shop</span>
              </button>

              <button
                type="button"
                onClick={exitEditMode}
                className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Done</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-4 sm:top-16"
        >
          <div
            className={`animate-loftin-in flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${glassClass}`}
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <ReflectionModal
        timeOfDay={timeOfDay}
        initialNote={blurtNote}
        onComplete={() => {
          setBlurtNote('');
          setIsCelebrating(true);
          const totalMins = useSessionStore
            .getState()
            .sessionLogs.reduce((acc, log) => acc + log.durationMinutes, 0);
          const userState = useUserStore.getState();
          for (const chapterId of getUnlockedChapterIds(totalMins)) {
            if (!userState.unlockedChapters.includes(chapterId)) {
              userState.unlockChapter(chapterId);
            }
          }
          const latestLog = useSessionStore.getState().sessionLogs[0];
          if (latestLog && currentUser && currentUser.role !== 'admin') {
            void pushSessionToCloud(currentUser.id, latestLog);
          }
          showToast('Session logged & coins claimed!');
        }}
      />

      <StudyProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        timeOfDay={timeOfDay}
      />

      <WardrobeModal
        isOpen={isWardrobeOpen}
        onClose={() => setIsWardrobeOpen(false)}
        onOpenShop={() => setIsShopOpen(true)}
        onNotify={showToast}
        timeOfDay={timeOfDay}
      />

      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        timeOfDay={timeOfDay}
        onStartPlaceItem={handleStartPlaceItem}
        onNotify={showToast}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        timeOfDay={timeOfDay}
        onAuthenticated={showToast}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        timeOfDay={timeOfDay}
        onSubmitted={showToast}
      />

      {!isLockingIn &&
        !isEditMode &&
        !isShopOpen &&
        !isWardrobeOpen &&
        !isProfileOpen &&
        !isAuthOpen &&
        !isFeedbackOpen && (
          <OnboardingCard timeOfDay={timeOfDay} onFinish={showToast} />
        )}
    </main>
  );
}
