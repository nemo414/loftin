import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  ListTodo,
  PencilRuler,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { CAMERA_RESET_EVENT } from './components/canvas/CameraRig.tsx';
import type { PetMood } from './components/canvas/Pet.tsx';
import { Scene } from './components/canvas/Scene.tsx';
import { AuthModal } from './components/hud/AuthModal.tsx';
import { AvatarStudioModal } from './components/hud/AvatarStudioModal.tsx';
import { CoinStoreModal } from './components/hud/CoinStoreModal.tsx';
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
import {
  CATALOG,
  ERGONOMIC_CHAIR_ID,
  getCatalogItem,
  isWindowItemId,
} from './data/catalog.ts';
import { getUnlockedChapterIds } from './lib/progression.ts';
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
import {
  getSlotFloors,
  selectActiveRoomSlot,
  useRoomStore,
} from './store/useRoomStore.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from './store/useSessionStore.ts';
import { getOwnedItemQuantity, useUserStore } from './store/useUserStore.ts';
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
  const itemQuantities = useUserStore((s) => s.itemQuantities);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const active = useSessionStore((s) => s.active);
  const isLockingIn = useSessionStore(selectIsLockingIn);

  const isEditMode = useRoomStore((s) => s.isEditMode);
  const activeRoomSlot = useRoomStore(selectActiveRoomSlot);
  const activeFloors = getSlotFloors(activeRoomSlot);
  const activeFloorLevel = activeRoomSlot.activeFloorLevel ?? 1;
  const switchActiveFloor = useRoomStore((s) => s.switchActiveFloor);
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
  const [isAvatarStudioOpen, setIsAvatarStudioOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isCoinStoreOpen, setIsCoinStoreOpen] = useState(false);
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
      setIsCoinStoreOpen(false);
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
        setIsAvatarStudioOpen(false);
        setIsCoinStoreOpen(false);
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

  const unplacedOwnedItems = CATALOG.filter((item) => {
    if (item.id === ERGONOMIC_CHAIR_ID) return false;
    if (isWindowItemId(item.id) && activeRoomId !== 'starter_room') return false;
    const ownedQty = getOwnedItemQuantity(ownedItemIds, itemQuantities, item.id);
    if (ownedQty <= 0) return false;
    const placedCount = placedItems.filter((placed) => placed.itemId === item.id).length;
    return ownedQty - placedCount > 0;
  });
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
          isProfileOpen ||
          isAuthOpen ||
          isFeedbackOpen ||
          isCreditsOpen ||
          isAvatarStudioOpen ||
          isCoinStoreOpen
        }
        isLiveModalOpen={isShopOpen}
      />

      <TopBar
        timeOfDay={timeOfDay}
        isTasksOpen={isTasksOpen}
        isSoundOpen={isSoundOpen}
        hasActiveSound={hasActiveSound}
        onToggleTasks={() => {
          setIsSoundOpen(false);
          setIsShopOpen(false);
          setIsTasksOpen((open) => !open);
        }}
        onToggleSound={() => {
          setIsTasksOpen(false);
          setIsShopOpen(false);
          setIsSoundOpen((open) => !open);
        }}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onOpenCredits={() => setIsCreditsOpen(true)}
        onOpenAvatarStudio={() => {
          setIsTasksOpen(false);
          setIsSoundOpen(false);
          setIsShopOpen(false);
          setIsAvatarStudioOpen(true);
        }}
        onOpenShop={() => {
          setIsTasksOpen(false);
          setIsSoundOpen(false);
          setIsShopOpen(true);
        }}
        onOpenCoinStore={() => setIsCoinStoreOpen(true)}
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
          onOpenMethodSelector={() => {
            setIsTasksOpen(false);
            setIsSoundOpen(false);
            setIsShopOpen(false);
          }}
          isCoffeeSteaming={isCoffeeSteaming}
          onBrewCoffee={() => {
            setIsCoffeeSteaming(true);
            showToast('Kopi hangat diseduh! Nikmati istirahatmu');
          }}
        />
      ) : (
        <section
          aria-label="Edit room controls"
          className="pointer-events-none fixed inset-x-0 bottom-2 z-20 flex flex-col items-center gap-2 px-2 min-[600px]:bottom-5 min-[600px]:px-3"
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
            /* Layer B Unified Cozy Edit Dock (horizontal swipe strip on <600px) */
            <div
              onWheel={(e) => {
                if (totalDockPages <= 1) return;
                if (Math.abs(e.deltaY) < 4 && Math.abs(e.deltaX) < 4) return;
                const dir = e.deltaY > 0 || e.deltaX > 0 ? 1 : -1;
                setDockPage((p) =>
                  Math.max(0, Math.min(totalDockPages - 1, Math.min(p, totalDockPages - 1) + dir)),
                );
              }}
              className="catalog-surface pointer-events-auto flex max-w-[calc(100vw-0.75rem)] items-center gap-2 overflow-x-auto rounded-2xl px-3 py-2 text-xs min-[600px]:overflow-visible min-[600px]:rounded-full"
            >
              {unplacedOwnedItems.length > 0 ? (
                <div className="studio-scroll-hidden flex items-center gap-1.5 overflow-x-auto min-[600px]:overflow-visible">
                  {totalDockPages > 1 && (
                    <button
                      type="button"
                      disabled={safeDockPage <= 0}
                      onClick={() => setDockPage((p) => Math.max(0, Math.min(p, totalDockPages - 1) - 1))}
                      aria-label="Previous items"
                      className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#756E65] transition-colors hover:bg-[#EFEAE0] disabled:cursor-not-allowed disabled:opacity-30 min-[600px]:flex"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {visibleDockItems.map((item) => {
                    const ownedQty = getOwnedItemQuantity(
                      ownedItemIds,
                      itemQuantities,
                      item.id,
                    );
                    const placedCount = placedItems.filter(
                      (placed) => placed.itemId === item.id,
                    ).length;
                    const availableCount = Math.max(1, ownedQty - placedCount);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleStartPlaceItem(item.id)}
                        aria-label={`Place ${item.name}`}
                        className="group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#DFD8CA] bg-[#EFEAE0] transition-all duration-150 hover:-translate-y-1 hover:border-[#B86B4B]"
                      >
                        <ItemThumbnail
                          itemId={item.id}
                          accentColor={item.color}
                          size="md"
                          variant="bare"
                        />
                        {availableCount > 1 && (
                          <span className="pointer-events-none absolute -top-1.5 -right-1.5 rounded-full bg-[#2B2723] px-1.5 py-0.5 text-[9px] font-bold text-[#F7F4EE] shadow-sm">
                            x{availableCount}
                          </span>
                        )}
                        <span className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2B2723] px-2.5 py-1 text-[10px] font-semibold text-[#F7F4EE] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 min-[600px]:inline">
                          {item.name} · {item.footprint[0]}×{item.footprint[1]}
                          {availableCount > 1 ? ` (x${availableCount})` : ''}
                        </span>
                      </button>
                    );
                  })}

                  {totalDockPages > 1 && (
                    <button
                      type="button"
                      disabled={safeDockPage >= totalDockPages - 1}
                      onClick={() => setDockPage((p) => Math.min(totalDockPages - 1, p + 1))}
                      aria-label="Next items"
                      className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#756E65] transition-colors hover:bg-[#EFEAE0] disabled:cursor-not-allowed disabled:opacity-30 min-[600px]:flex"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ) : (
                <span className="px-2 text-[11px] text-[#756E65]">
                  Click any room item to move
                </span>
              )}

              <span className="mx-0.5 h-6 w-px shrink-0 bg-[#DFD8CA]" aria-hidden="true" />

              <div className="flex shrink-0 items-center gap-1.5">
                {editSnapshotRef.current !== null && (
                  <button
                    type="button"
                    onClick={handleRevertEditSession}
                    title="Revert changes made in this Edit session"
                    aria-label="Revert edit session"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DFD8CA] bg-[#EFEAE0] text-[#756E65] transition-colors hover:text-[#2B2723]"
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsConfirmingReset(true)}
                  title="Reset room to default"
                  aria-label="Reset room to default"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DFD8CA] bg-[#EFEAE0] text-[#756E65] transition-colors hover:text-[#C84B31]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsShopOpen(true)}
                  className="flex h-9 cursor-pointer items-center rounded-full border border-[#DFD8CA] bg-[#EFEAE0] px-3.5 text-xs font-semibold text-[#2B2723] transition-colors hover:bg-white"
                >
                  Shop
                </button>

                <button
                  type="button"
                  onClick={exitEditMode}
                  className="flex h-9 cursor-pointer items-center rounded-full bg-[#4E6E5D] px-4 text-xs font-semibold text-[#F7F4EE] transition-opacity hover:opacity-90"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Split-Screen Bottom Action Dock (< 600px, 52px bar; hidden in Edit Mode where Compact Edit Bar takes over) */}
      {!isEditMode && (
        <nav
          aria-label="Mobile quick actions"
          className={`pointer-events-auto fixed inset-x-0 bottom-0 z-20 flex h-[52px] items-center justify-around border-t px-2 min-[600px]:hidden ${glassClass}`}
        >
          <button
            type="button"
            onClick={() => {
              setIsSoundOpen(false);
              setIsShopOpen(false);
              setIsTasksOpen((open) => !open);
            }}
            aria-pressed={isTasksOpen}
            className={`flex h-9 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors ${
              isTasksOpen ? 'text-[#4E6E5D]' : mutedTextClass
            }`}
          >
            <ListTodo className="h-4 w-4" aria-hidden="true" />
            <span>Tasks</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsTasksOpen(false);
              setIsShopOpen(false);
              setIsSoundOpen((open) => !open);
            }}
            aria-pressed={isSoundOpen}
            className={`relative flex h-9 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors ${
              isSoundOpen ? 'text-[#4E6E5D]' : mutedTextClass
            }`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>Sound</span>
            {hasActiveSound && (
              <span className="absolute top-1 right-1/3 h-1.5 w-1.5 rounded-full bg-[#4E6E5D]" />
            )}
          </button>

          {!isLockingIn && (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsTasksOpen(false);
                  setIsSoundOpen(false);
                  setIsShopOpen((open) => !open);
                }}
                aria-pressed={isShopOpen}
                className={`flex h-9 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors ${
                  isShopOpen ? 'text-[#B86B4B]' : mutedTextClass
                }`}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Shop</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsTasksOpen(false);
                  setIsSoundOpen(false);
                  setIsShopOpen(false);
                  handleToggleEditMode();
                }}
                className={`flex h-9 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition-colors ${mutedTextClass}`}
              >
                <PencilRuler className="h-4 w-4" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </>
          )}
        </nav>
      )}

      {/* Floating Multi-Floor Switcher Pill (shown when active room has 2+ floors) */}
      {activeFloors.length > 1 && (
        <aside
          aria-label="Floor switcher"
          className={`pointer-events-auto fixed left-3 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-1 rounded-2xl p-1.5 shadow-lg ${glassClass}`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center ${mutedTextClass}`}
            title="Switch floor"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {[...activeFloors]
            .sort((a, b) => b.level - a.level)
            .map((floor) => {
              const isCurrent = floor.level === activeFloorLevel;
              return (
                <button
                  key={floor.level}
                  type="button"
                  onClick={() => {
                    if (isCurrent) return;
                    if (switchActiveFloor(floor.level)) {
                      setSelectedInstanceId(null);
                      setIsMovingSelected(false);
                      showToast(`Switched to ${floor.name}`);
                    }
                  }}
                  aria-pressed={isCurrent}
                  title={floor.name}
                  className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl text-[11px] font-bold transition-colors ${
                    isCurrent
                      ? 'bg-[#4E6E5D] text-[#F7F4EE] shadow-sm'
                      : `${mutedTextClass} ${hoverItemClass}`
                  }`}
                >
                  L{floor.level}
                </button>
              );
            })}
        </aside>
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
        onOpenCoinStore={() => {
          setIsShopOpen(false);
          setIsCoinStoreOpen(true);
        }}
        onNotify={showToast}
      />

      <CoinStoreModal
        isOpen={isCoinStoreOpen}
        onClose={() => setIsCoinStoreOpen(false)}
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
        !isAvatarStudioOpen &&
        !isCoinStoreOpen &&
        !isProfileOpen &&
        !isAuthOpen &&
        !isFeedbackOpen &&
        !isCreditsOpen && (
          <OnboardingCard timeOfDay={timeOfDay} onFinish={showToast} />
        )}
    </main>
  );
}
