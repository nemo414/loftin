import { useEffect, useRef, useState } from 'react';
import { Scene } from './components/canvas/Scene.tsx';
import { ReflectionModal } from './components/hud/ReflectionModal.tsx';
import { StudyProfileModal } from './components/hud/StudyProfileModal.tsx';
import { TaskDrawer } from './components/hud/TaskDrawer.tsx';
import { TimerWidget } from './components/hud/TimerWidget.tsx';
import { TopBar } from './components/hud/TopBar.tsx';
import { getTimeOfDayFromDate } from './lib/timeOfDay.ts';
import { useRoomStore } from './store/useRoomStore.ts';
import { useSessionStore } from './store/useSessionStore.ts';
import { useUserStore } from './store/useUserStore.ts';
import type { CharacterState, SessionPhase, TimeOfDay } from './types/loftin.ts';

export function App() {
  const atmosphereLock = useUserStore((s) => s.atmosphereLock);
  const active = useSessionStore((s) => s.active);

  const [clockTimeOfDay, setClockTimeOfDay] = useState<TimeOfDay>(() =>
    getTimeOfDayFromDate(),
  );
  const [isTasksOpen, setIsTasksOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [blurtNote, setBlurtNote] = useState('');
  const [isWalking, setIsWalking] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);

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

  // Sync camera & walk transition with session phase changes (also handles reload mid-session).
  useEffect(() => {
    const currentPhase = active?.phase ?? null;
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = currentPhase;

    if (currentPhase === 'focus') {
      useRoomStore.getState().setEditMode(false);
      useRoomStore.getState().setCameraMode(useUserStore.getState().focusCamera);

      if (prevPhase === null || prevPhase === 'idle') {
        setIsWalking(true);
        const walkTimer = window.setTimeout(() => setIsWalking(false), 850);
        return () => window.clearTimeout(walkTimer);
      }
    } else if (
      (currentPhase === 'break' || currentPhase === null) &&
      (prevPhase === 'focus' || prevPhase === 'reflection')
    ) {
      useRoomStore.getState().setCameraMode('isometric');
    }
  }, [active?.phase]);

  // If app reloaded directly into an active focus session, switch camera to preferred focus view.
  useEffect(() => {
    if (active?.phase === 'focus') {
      useRoomStore.getState().setCameraMode(useUserStore.getState().focusCamera);
    }
    // Run once on initial mount to restore persisted session camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isCelebrating) return;
    const timer = window.setTimeout(() => setIsCelebrating(false), 2400);
    return () => window.clearTimeout(timer);
  }, [isCelebrating]);

  const timeOfDay = atmosphereLock ?? clockTimeOfDay;

  const characterState: CharacterState = isCelebrating
    ? 'Celebrate'
    : active?.phase === 'focus'
      ? isWalking
        ? 'Walk'
        : 'Sit_Focus'
      : active?.phase === 'reflection'
        ? 'Sit_Focus'
        : active?.phase === 'break'
          ? 'Sit_Break'
          : 'Idle_Stand';

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <Scene timeOfDay={timeOfDay} characterState={characterState} />
      <TopBar
        timeOfDay={timeOfDay}
        isTasksOpen={isTasksOpen}
        onToggleTasks={() => setIsTasksOpen((open) => !open)}
        onOpenProfile={() => setIsProfileOpen(true)}
      />
      <TaskDrawer
        isOpen={isTasksOpen}
        onClose={() => setIsTasksOpen(false)}
        timeOfDay={timeOfDay}
      />
      <TimerWidget
        timeOfDay={timeOfDay}
        blurtNote={blurtNote}
        onBlurtNoteChange={setBlurtNote}
      />
      <ReflectionModal
        timeOfDay={timeOfDay}
        initialNote={blurtNote}
        onComplete={() => {
          setBlurtNote('');
          setIsCelebrating(true);
        }}
      />
      <StudyProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        timeOfDay={timeOfDay}
      />
    </main>
  );
}
