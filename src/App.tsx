import { useEffect, useState } from 'react';
import { Scene } from './components/canvas/Scene.tsx';
import { TopBar } from './components/hud/TopBar.tsx';
import { getTimeOfDayFromDate } from './lib/timeOfDay.ts';
import { useUserStore } from './store/useUserStore.ts';
import type { TimeOfDay } from './types/loftin.ts';

export function App() {
  const atmosphereLock = useUserStore((s) => s.atmosphereLock);
  const [clockTimeOfDay, setClockTimeOfDay] = useState<TimeOfDay>(() =>
    getTimeOfDayFromDate(),
  );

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

  const timeOfDay = atmosphereLock ?? clockTimeOfDay;

  return (
    <main className="relative h-full w-full overflow-hidden select-none">
      <Scene timeOfDay={timeOfDay} />
      <TopBar timeOfDay={timeOfDay} />
    </main>
  );
}
