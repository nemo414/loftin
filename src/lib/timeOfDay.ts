import type { TimeOfDay } from '../types/loftin.ts';

export interface AtmospherePreset {
  label: string;
  bgColor: string;
  skyTop: string;
  skyBottom: string;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  lampColor: string;
  lampIntensity: number;
  lampEmissiveIntensity: number;
  sunDiscPosition: [number, number, number];
  sunDiscColor: string;
  sunDiscOpacity: number;
  nightFactor: number;
}

export const TIME_OF_DAY_OPTIONS: readonly TimeOfDay[] = [
  'morning',
  'noon',
  'afternoon',
  'night',
] as const;

export const TIME_OF_DAY_PRESETS: Record<TimeOfDay, AtmospherePreset> = {
  morning: {
    label: 'Morning',
    bgColor: '#EAE8E1',
    skyTop: '#8FAAC8',
    skyBottom: '#F1E1CD',
    ambientColor: '#F3F6FB',
    ambientIntensity: 0.68,
    sunColor: '#FFE8CE',
    sunIntensity: 0.95,
    sunPosition: [6.5, 6.8, 4.0],
    lampColor: '#FFD89B',
    lampIntensity: 0.35,
    lampEmissiveIntensity: 0.35,
    sunDiscPosition: [-3.5, 5.2, -16],
    sunDiscColor: '#FFF0D4',
    sunDiscOpacity: 0.85,
    nightFactor: 0,
  },
  noon: {
    label: 'Noon',
    bgColor: '#F3EFE6',
    skyTop: '#95BDD9',
    skyBottom: '#EFECE3',
    ambientColor: '#FFF8EE',
    ambientIntensity: 0.78,
    sunColor: '#FFEAD0',
    sunIntensity: 1.15,
    sunPosition: [4.5, 9.5, 5.5],
    lampColor: '#FFD9A0',
    lampIntensity: 0.12,
    lampEmissiveIntensity: 0.15,
    sunDiscPosition: [0.8, 9.0, -16],
    sunDiscColor: '#FFF8E6',
    sunDiscOpacity: 0.75,
    nightFactor: 0,
  },
  afternoon: {
    label: 'Afternoon',
    bgColor: '#EFE2CE',
    skyTop: '#758DB2',
    skyBottom: '#F0BA86',
    ambientColor: '#FFEDD6',
    ambientIntensity: 0.62,
    sunColor: '#FFC985',
    sunIntensity: 1.15,
    sunPosition: [8.5, 4.2, 2.5],
    lampColor: '#FFCA7A',
    lampIntensity: 0.75,
    lampEmissiveIntensity: 0.75,
    sunDiscPosition: [4.2, 3.6, -16],
    sunDiscColor: '#FFD28E',
    sunDiscOpacity: 0.95,
    nightFactor: 0.1,
  },
  night: {
    label: 'Night',
    bgColor: '#1E222B',
    skyTop: '#141926',
    skyBottom: '#263044',
    ambientColor: '#5B6C8F',
    ambientIntensity: 0.32,
    sunColor: '#8CA4D6',
    sunIntensity: 0.34,
    sunPosition: [-4.0, 6.5, -5.0],
    lampColor: '#FFCA7A',
    lampIntensity: 2.8,
    lampEmissiveIntensity: 1.9,
    sunDiscPosition: [2.6, 5.4, -16],
    sunDiscColor: '#FFF1B8',
    sunDiscOpacity: 0,
    nightFactor: 1,
  },
};

export function getTimeOfDayFromDate(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 15) return 'noon';
  if (hour >= 15 && hour < 18) return 'afternoon';
  return 'night';
}

export function resolveTimeOfDay(
  atmosphereLock: TimeOfDay | null,
  date?: Date,
): TimeOfDay {
  return atmosphereLock ?? getTimeOfDayFromDate(date);
}

export function isDarkAtmosphere(timeOfDay: TimeOfDay): boolean {
  return timeOfDay === 'night';
}
