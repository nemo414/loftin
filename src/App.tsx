import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, RotateCw, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import { CAMERA_RESET_EVENT } from './components/canvas/CameraRig.tsx';
import type { PetMood } from './components/canvas/Pet.tsx';
import { Scene } from './components/canvas/Scene.tsx';
import { AuthModal } from './components/hud/AuthModal.tsx';
import { AvatarStudioModal } from './components/hud/AvatarStudioModal.tsx';
import { FeedbackModal } from './components/hud/FeedbackModal.tsx';
import { ItemThumbnail } from './components/hud/ItemThumbnail.tsx';
import { LegalCreditsModal } from './components/hud/LegalCreditsModal.tsx';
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
  getCatalogItem,
  isWindowItemId,
} from './data/catalog.ts';
import { getUnlockedChapterIds } from './lib/progression.ts';
import { ROOM_THEMES } from './data/rooms.ts';
import { playCompletionChime } from './lib/soundEffects.ts';
import { getTimeOfDayFromDate, isDarkAtmosphere } from './lib/timeOfDay.ts';
import {
  deleteReviewTopicFromCloud,
  flushCloudSyncQueue,
  isCloudHydrating,
  pullAndMergeCloudState,
  pushProfileToCloud,
  pushReviewTopicToCloud,
  pushRoomLayoutToCloud,
  pushSessionToCloud,
} from './services/cloudSync.ts';
import { sendStudyNotification } from './services/notifications.ts';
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
  RoomThemeId,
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
  const [isCreditsOpen, setIsCreditsOpen] = useState(false);
  const [isWardrobeOpen, setIsWardrobeOpen] = useState(false);
  const [isAvatarStudioOpen, setIsAvatarStudioOpen] = useState(false);
  const [previewRoomId, setPreviewRoomId] = useState<RoomThemeId | null>(null);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [blurtNote, setBlurtNote] = useState('');
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [isCoffeeSteaming, setIsCoffeeSteaming] = useState(false);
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
  const [dockPage, setDockPage] = useState(0);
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
      setIsAvatarStudioOpen(false);
      setIsWardrobeOpen(false);
      setPreviewRoomId(null);
      setPendingItemId(null);
      setSelectedInstanceId(null);
      setIsMovingSelected(false);
      useRoomStore.getState().setEditMode(false);
      useRoomStore.getState().setCameraMode(useUserStore.getState().focusCamera);
    } else if (currentPhase === 'reflection' && prevPhase === 'focus') {
      playCompletionChime();
      sendStudyNotification(
        'Loftin · Focus Complete',
        'Sesi fokus selesai. Catat refleksi singkat dan klaim koinmu!',
        useUserStore.getState().notificationsEnabled,
      );
    } else if (
      (currentPhase === 'break' || currentPhase === null) &&
      (prevPhase === 'focus' || prevPhase === 'reflection')
    ) {
      useRoomStore.getState().setCameraMode('isometric');
    } else if (currentPhase === null && prevPhase === 'break') {
      playCompletionChime();
      showToast('Break complete, ready when you are!');
      sendStudyNotification(
        'Loftin · Break Complete',
        'Istirahat selesai, siap lanjut belajar lagi?',
        useUserStore.getState().notificationsEnabled,
      );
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
    let prevReviewSnapshot = new Map(
      useSessionStore.getState().reviewTopics.map((topic) => [
        topic.id,
        `${topic.title}|${topic.stageIndex}|${topic.nextReviewAt ?? 'done'}|${topic.completedReviews}`,
      ]),
    );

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

    const unsubSession = useSessionStore.subscribe((state) => {
      const nextSnapshot = new Map<string, string>();
      for (const topic of state.reviewTopics) {
        const sig = `${topic.title}|${topic.stageIndex}|${topic.nextReviewAt ?? 'done'}|${topic.completedReviews}`;
        nextSnapshot.set(topic.id, sig);
        if (!isCloudHydrating() && prevReviewSnapshot.get(topic.id) !== sig) {
          void pushReviewTopicToCloud(userId, topic);
        }
      }
      if (!isCloudHydrating()) {
        for (const oldId of prevReviewSnapshot.keys()) {
          if (!nextSnapshot.has(oldId)) {
            void deleteReviewTopicFromCloud(userId, oldId);
          }
        }
      }
      prevReviewSnapshot = nextSnapshot;
    });

    const handleOnline = () => {
      void flushCloudSyncQueue(userId);
    };
    window.addEventListener('online', handleOnline);

    return () => {
      unsubUser();
      unsubRoom();
      unsubSession();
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
    if (active?.phase !== 'break' && isCoffeeSteaming) {
      setIsCoffeeSteaming(false);
    }
  }, [active?.phase, isCoffeeSteaming]);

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
    setDockPage(0);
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
      setDockPage(0);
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
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

  const characterState: CharacterState = isCelebrating
    ? 'Celebrate'
    : active?.phase === 'focus' || active?.phase === 'reflection'
      ? 'Sit_Focus'
      : 'Sit_Break';

  const unplacedOwnedItems = CATALOG.filter(
    (item) =>
      item.id !== ERGONOMIC_CHAIR_ID &&
      (!isWindowItemId(item.id) || activeRoomId === 'starter_room') &&
      ownedItemIds.includes(item.id) &&
      !placedItems.some((placed) => placed.itemId === item.id),
  );
  const DOCK_PAGE_SIZE = 5;
  const totalDockPages = Math.max(1, Math.ceil(unplacedOwnedItems.length / DOCK_PAGE_SIZE));
  const safeDockPage = Math.min(dockPage, totalDockPages - 1);
  const visibleDockItems = unplacedOwnedItems.slice(
    safeDockPage * DOCK_PAGE_SIZE,
    safeDockPage * DOCK_PAGE_SIZE + DOCK_PAGE_SIZE,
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
        previewRoomId={previewRoomId}
        isCoffeeSteaming={isCoffeeSteaming}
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
        isOverlayPaused={
          isProfileOpen || isAuthOpen || isFeedbackOpen || isCreditsOpen || isAvatarStudioOpen
        }
        isLiveModalOpen={isWardrobeOpen || isShopOpen}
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
        onOpenCredits={() => setIsCreditsOpen(true)}
        onOpenWardrobe={() => setIsWardrobeOpen(true)}
        onOpenAvatarStudio={() => setIsAvatarStudioOpen(true)}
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
          onNotify={showToast}
          isCoffeeSteaming={isCoffeeSteaming}
          onBrewCoffee={() => {
            setIsCoffeeSteaming(true);
            showToast('Kopi hangat diseduh! Nikmati istirahatmu');
          }}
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
            /* Opsi 3: Minimalist macOS-Style Floating Icon Dock */
            <div
              onWheel={(e) => {
                if (totalDockPages <= 1) return;
                if (Math.abs(e.deltaY) < 4 && Math.abs(e.deltaX) < 4) return;
                const dir = e.deltaY > 0 || e.deltaX > 0 ? 1 : -1;
                setDockPage((p) =>
                  Math.max(0, Math.min(totalDockPages - 1, Math.min(p, totalDockPages - 1) + dir)),
                );
              }}
              className={`pointer-events-auto flex max-w-[calc(100vw-1rem)] items-center gap-2 overflow-visible rounded-full px-3 py-2 text-xs ${glassClass}`}
            >
              {unplacedOwnedItems.length > 0 ? (
                <div className="flex items-center gap-1.5 overflow-visible">
                  {totalDockPages > 1 && (
                    <button
                      type="button"
                      disabled={safeDockPage <= 0}
                      onClick={() => setDockPage((p) => Math.max(0, Math.min(p, totalDockPages - 1) - 1))}
                      aria-label="Previous items"
                      className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${mutedTextClass} ${hoverItemClass}`}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {visibleDockItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleStartPlaceItem(item.id)}
                      aria-label={`Place ${item.name}`}
                      className={`group relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border transition-all duration-150 hover:-translate-y-1.5 hover:scale-110 ${
                        isDark
                          ? 'border-white/18 bg-white/[0.11] hover:border-white/55 hover:bg-white/[0.24]'
                          : 'border-black/10 bg-white/60 hover:border-[#242220]/35 hover:bg-white/95'
                      }`}
                    >
                      <ItemThumbnail
                        itemId={item.id}
                        accentColor={item.color}
                        isDark={isDark}
                        size="sm"
                        variant="bare"
                      />
                      <span
                        className={`pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold opacity-0 shadow-lg transition-opacity group-hover:opacity-100 ${
                          isDark
                            ? 'bg-[#10131A]/95 text-[#FBF9F6]'
                            : 'bg-[#242220]/94 text-[#FAF8F4]'
                        }`}
                      >
                        {item.name} · {item.footprint[0]}×{item.footprint[1]}
                      </span>
                    </button>
                  ))}

                  {totalDockPages > 1 && (
                    <button
                      type="button"
                      disabled={safeDockPage >= totalDockPages - 1}
                      onClick={() => setDockPage((p) => Math.min(totalDockPages - 1, p + 1))}
                      aria-label="Next items"
                      className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${mutedTextClass} ${hoverItemClass}`}
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ) : (
                <span className={`px-2 text-[11px] ${mutedTextClass}`}>
                  Click any room item to move
                </span>
              )}

              <span
                className={`mx-0.5 h-6 w-px shrink-0 ${isDark ? 'bg-white/20' : 'bg-black/12'}`}
                aria-hidden="true"
              />

              <div className="flex shrink-0 items-center gap-1.5">
                {editSnapshotRef.current !== null && (
                  <button
                    type="button"
                    onClick={handleRevertEditSession}
                    title="Revert changes made in this Edit session"
                    aria-label="Revert edit session"
                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                      isDark
                        ? 'border-white/16 bg-white/12 text-white/85 hover:bg-white/22'
                        : 'border-black/10 bg-black/[0.06] text-[#242220]/80 hover:bg-black/12'
                    }`}
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsConfirmingReset(true)}
                  title="Reset room to default"
                  aria-label="Reset room to default"
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                    isDark
                      ? 'border-white/16 bg-white/12 text-white/85 hover:bg-danger/30 hover:text-white'
                      : 'border-black/10 bg-black/[0.06] text-[#242220]/80 hover:bg-danger/15 hover:text-danger'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsShopOpen(true)}
                  className={`flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-xs font-medium transition-colors ${
                    isDark
                      ? 'border-white/18 bg-white/14 text-white hover:bg-white/24'
                      : 'border-black/10 bg-black/[0.06] text-[#242220] hover:bg-black/12'
                  }`}
                >
                  Shop
                </button>

                <button
                  type="button"
                  onClick={exitEditMode}
                  className={`flex h-9 cursor-pointer items-center rounded-full px-4 text-xs font-semibold transition-opacity hover:opacity-90 ${
                    isDark ? 'bg-white text-[#181C24]' : 'bg-[#242220] text-[#FAF8F4]'
                  }`}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Live Room Preview Indicator */}
      {previewRoomId && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 top-14 z-30 flex justify-center px-4 sm:top-16"
        >
          <div
            className={`animate-loftin-in flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${glassClass}`}
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
            <span>Previewing {ROOM_THEMES[previewRoomId].name} · Unlock in Studio Inspector</span>
          </div>
        </div>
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
        onClose={() => {
          setIsWardrobeOpen(false);
          setPreviewRoomId(null);
        }}
        onOpenShop={() => setIsShopOpen(true)}
        onOpenAvatarStudio={() => setIsAvatarStudioOpen(true)}
        onNotify={showToast}
        timeOfDay={timeOfDay}
        previewRoomId={previewRoomId}
        onPreviewRoom={setPreviewRoomId}
      />

      <AvatarStudioModal
        isOpen={isAvatarStudioOpen}
        onClose={() => setIsAvatarStudioOpen(false)}
        onSaveComplete={showToast}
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

      <LegalCreditsModal
        isOpen={isCreditsOpen}
        onClose={() => setIsCreditsOpen(false)}
        timeOfDay={timeOfDay}
      />

      {!isLockingIn &&
        !isEditMode &&
        !isShopOpen &&
        !isWardrobeOpen &&
        !isAvatarStudioOpen &&
        !isProfileOpen &&
        !isAuthOpen &&
        !isFeedbackOpen &&
        !isCreditsOpen && (
          <OnboardingCard timeOfDay={timeOfDay} onFinish={showToast} />
        )}
    </main>
  );
}
