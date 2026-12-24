import type { TimeOfDay } from '../types/loftin.ts';

export interface AtmospherePreset {
  label: string;
  bgColor: string;
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  lampColor: string;
  lampIntensity: number;
  lampEmissiveIntensity: number;
  sunBeamColor: string;
  sunBeamOpacity: number;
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
    bgColor: '#ECE7DF',
    skyTop: '#7EA2C7',
    skyHorizon: '#F2D8BF',
    skyBottom: '#EAE4DA',
    hemiSkyColor: '#E8F0FA',
    hemiGroundColor: '#C8A988',
    hemiIntensity: 0.65,
    ambientColor: '#F5F2EC',
    ambientIntensity: 0.35,
    sunColor: '#FFE5C4',
    sunIntensity: 1.15,
    sunPosition: [6.0, 6.2, 4.5],
    lampColor: '#FFD699',
    lampIntensity: 0.35,
    lampEmissiveIntensity: 0.35,
    sunBeamColor: '#FFEAD0',
    sunBeamOpacity: 0.14,
    sunDiscPosition: [-2.8, 4.8, -16],
    sunDiscColor: '#FFF0D4',
    sunDiscOpacity: 0.9,
    nightFactor: 0,
  },
  noon: {
    label: 'Noon',
    bgColor: '#F3EFE6',
    skyTop: '#7FAFD4',
    skyHorizon: '#DCE8F0',
    skyBottom: '#EFECE3',
    hemiSkyColor: '#F4F7FA',
    hemiGroundColor: '#CFAF8C',
    hemiIntensity: 0.78,
    ambientColor: '#FFF8EE',
    ambientIntensity: 0.42,
    sunColor: '#FFEBD2',
    sunIntensity: 1.3,
    sunPosition: [4.2, 9.2, 5.2],
    lampColor: '#FFD9A0',
    lampIntensity: 0.15,
    lampEmissiveIntensity: 0.18,
    sunBeamColor: '#FFF4E0',
    sunBeamOpacity: 0.09,
    sunDiscPosition: [0.6, 8.2, -16],
    sunDiscColor: '#FFF9E8',
    sunDiscOpacity: 0.8,
    nightFactor: 0,
  },
  afternoon: {
    label: 'Afternoon',
    bgColor: '#EEE0CB',
    skyTop: '#5E78A3',
    skyHorizon: '#F2AE78',
    skyBottom: '#EBD7BD',
    hemiSkyColor: '#FFE2C2',
    hemiGroundColor: '#B58962',
    hemiIntensity: 0.6,
    ambientColor: '#FFEAD2',
    ambientIntensity: 0.34,
    sunColor: '#FFC278',
    sunIntensity: 1.45,
    sunPosition: [8.5, 3.8, 2.2],
    lampColor: '#FFC670',
    lampIntensity: 0.95,
    lampEmissiveIntensity: 0.95,
    sunBeamColor: '#FFC985',
    sunBeamOpacity: 0.22,
    sunDiscPosition: [3.2, 3.5, -16],
    sunDiscColor: '#FFD28E',
    sunDiscOpacity: 0.95,
    nightFactor: 0.12,
  },
  night: {
    label: 'Night',
    bgColor: '#1E222B',
    skyTop: '#101522',
    skyHorizon: '#232E45',
    skyBottom: '#1B202B',
    hemiSkyColor: '#485B82',
    hemiGroundColor: '#29242C',
    hemiIntensity: 0.36,
    ambientColor: '#4F6084',
    ambientIntensity: 0.2,
    sunColor: '#8CA8DE',
    sunIntensity: 0.42,
    sunPosition: [-3.8, 6.2, -5.2],
    lampColor: '#FFC670',
    lampIntensity: 3.6,
    lampEmissiveIntensity: 2.2,
    sunBeamColor: '#8EAEE6',
    sunBeamOpacity: 0.08,
    sunDiscPosition: [2.4, 5.2, -16],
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
