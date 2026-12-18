import { useEffect, useState } from 'react';

export type HolidayPhase = 'countdown' | 'celebration' | 'ended';

export const NEW_YEAR_2027_MS = new Date('2027-01-01T00:00:00').getTime();
export const HOLIDAY_END_MS = new Date('2027-01-06T00:00:00').getTime();

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getHolidayPhase(nowMs: number = Date.now()): HolidayPhase {
  if (nowMs < NEW_YEAR_2027_MS) {
    return 'countdown';
  }
  if (nowMs < HOLIDAY_END_MS) {
    return 'celebration';
  }
  return 'ended';
}

export function getCountdownParts(nowMs: number = Date.now()): CountdownParts {
  const diff = Math.max(0, NEW_YEAR_2027_MS - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

export function useHolidayClock(): {
  phase: HolidayPhase;
  countdown: CountdownParts;
  nowMs: number;
} {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return {
    phase: getHolidayPhase(nowMs),
    countdown: getCountdownParts(nowMs),
    nowMs,
  };
}
