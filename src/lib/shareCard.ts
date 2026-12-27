import { STUDY_METHOD_LABELS } from './studyAnalytics.ts';
import type { StudyMethod } from '../types/loftin.ts';

export type ShareCardKind = 'session' | 'chapter' | 'summary';

export interface ShareCardData {
  kind: ShareCardKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  accentHex: string;
  secondaryHex: string;
  metrics: { label: string; value: string }[];
  footerNote: string;
  dateLabel: string;
}

export function formatFocusStars(rating: number): string {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  return `${'★'.repeat(clamped)}${'☆'.repeat(5 - clamped)}`;
}

export function buildSessionShareCardData(input: {
  method: StudyMethod;
  durationMinutes: number;
  focusRating: number;
  coinsEarned: number;
  streakDays: number;
  completedAt?: number;
}): ShareCardData {
  const dateObj = new Date(input.completedAt ?? Date.now());
  const dateLabel = dateObj.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const mins = Math.max(0, Math.round(input.durationMinutes));
  const coins = Math.max(0, Math.round(input.coinsEarned));
  const streak = Math.max(0, Math.round(input.streakDays));

  return {
    kind: 'session',
    eyebrow: 'LOFTIN SESSION RECEIPT',
    title: STUDY_METHOD_LABELS[input.method],
    subtitle: 'Deep focus completed inside your isometric study room',
    accentHex: '#D96B43',
    secondaryHex: '#7A9A7E',
    metrics: [
      { label: 'DURATION', value: `${mins} min` },
      { label: 'FOCUS', value: formatFocusStars(input.focusRating) },
      { label: 'COINS', value: `+${coins}` },
      { label: 'STREAK', value: `${streak}d` },
    ],
    footerNote: 'loftin-ten.vercel.app',
    dateLabel,
  };
}

export function buildChapterShareCardData(input: {
  chapterTitle: string;
  caption: string;
  arcLabel: string;
  requiredHours: number;
  totalMinutes: number;
  roomLevel: number;
  streakDays: number;
}): ShareCardData {
  const hoursLogged = (Math.max(0, input.totalMinutes) / 60).toFixed(1);
  return {
    kind: 'chapter',
    eyebrow: `CHAPTER MILESTONE · ${Math.max(1, Math.round(input.requiredHours))}H`,
    title: input.chapterTitle,
    subtitle: input.caption,
    accentHex: '#E6A756',
    secondaryHex: '#7A9A7E',
    metrics: [
      { label: 'ARC', value: input.arcLabel },
      { label: 'TOTAL TIME', value: `${hoursLogged}h` },
      { label: 'ROOM LEVEL', value: `Lv.${Math.max(1, Math.min(5, Math.round(input.roomLevel)))}` },
      { label: 'STREAK', value: `${Math.max(0, Math.round(input.streakDays))}d` },
    ],
    footerNote: 'loftin-ten.vercel.app',
    dateLabel: new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
}

export function buildSummaryShareCardData(input: {
  totalSessions: number;
  totalMinutes: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  streakDays: number;
  topMethod: StudyMethod | null;
  roomLevel: number;
}): ShareCardData {
  const hours = (Math.max(0, input.totalMinutes) / 60).toFixed(1);
  return {
    kind: 'summary',
    eyebrow: 'LOFTIN STUDY PROFILE',
    title: input.topMethod ? STUDY_METHOD_LABELS[input.topMethod] : 'Building Focus Habit',
    subtitle: input.topMethod
      ? 'Top-performing study method from your completed sessions'
      : `Today ${Math.round(input.todayMinutes)}m / ${Math.round(input.dailyGoalMinutes)}m goal`,
    accentHex: '#D96B43',
    secondaryHex: '#7A9A7E',
    metrics: [
      { label: 'SESSIONS', value: `${Math.max(0, Math.round(input.totalSessions))}` },
      { label: 'TOTAL FOCUS', value: `${hours}h` },
      { label: 'STREAK', value: `${Math.max(0, Math.round(input.streakDays))}d` },
      { label: 'ROOM LEVEL', value: `Lv.${Math.max(1, Math.min(5, Math.round(input.roomLevel)))}` },
    ],
    footerNote: 'loftin-ten.vercel.app',
    dateLabel: new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawLoftinRibbonMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 64;
  ctx.scale(s, s);

  drawRoundedRect(ctx, 0, 0, 64, 64, 16);
  ctx.fillStyle = '#1C1B19';
  ctx.fill();

  drawRoundedRect(ctx, 28, 37, 18, 12, 3.2);
  ctx.fillStyle = '#D9683F';
  ctx.fill();

  drawRoundedRect(ctx, 18, 15, 13, 22, 3.2);
  ctx.fillStyle = '#EBD5BE';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(18, 28.5);
  ctx.bezierCurveTo(18, 33.9, 21.4, 37, 29.8, 37);
  ctx.lineTo(31, 37);
  ctx.bezierCurveTo(28.4, 39.8, 28.6, 46.5, 32.8, 49);
  ctx.lineTo(25.5, 49);
  ctx.bezierCurveTo(20.2, 49, 18, 46.2, 18, 40.8);
  ctx.closePath();
  ctx.fillStyle = '#FAF6F0';
  ctx.fill();

  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function renderShareCardToDataUrl(data: ShareCardData): string | null {
  if (typeof document === 'undefined') return null;
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm Studio dark gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#161820');
  bg.addColorStop(0.55, '#1F1D1B');
  bg.addColorStop(1, '#2D241E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft corner glow orbs
  const glowA = ctx.createRadialGradient(880, 260, 20, 880, 260, 440);
  glowA.addColorStop(0, 'rgba(217, 107, 67, 0.28)');
  glowA.addColorStop(1, 'rgba(217, 107, 67, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(200, 1100, 20, 200, 1100, 440);
  glowB.addColorStop(0, 'rgba(122, 154, 126, 0.22)');
  glowB.addColorStop(1, 'rgba(122, 154, 126, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  // Outer Studio Glass card frame
  drawRoundedRect(ctx, 76, 92, width - 152, height - 184, 48);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.stroke();

  // Brand Header
  drawLoftinRibbonMark(ctx, 136, 156, 84);
  ctx.fillStyle = '#FBF9F6';
  ctx.font = '700 42px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('Loftin', 244, 206);
  ctx.fillStyle = 'rgba(251, 249, 246, 0.56)';
  ctx.font = '500 22px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(data.dateLabel, 244, 238);

  // Eyebrow badge
  ctx.fillStyle = data.accentHex;
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(data.eyebrow, 136, 354);

  // Main Title
  ctx.fillStyle = '#FBF9F6';
  ctx.font = '700 68px system-ui, -apple-system, "Segoe UI", sans-serif';
  const titleLines = wrapText(ctx, data.title, width - 272, 2);
  let cursorY = 446;
  for (const line of titleLines) {
    ctx.fillText(line, 136, cursorY);
    cursorY += 78;
  }

  // Subtitle
  ctx.fillStyle = 'rgba(251, 249, 246, 0.72)';
  ctx.font = '400 30px system-ui, -apple-system, "Segoe UI", sans-serif';
  const subtitleLines = wrapText(ctx, data.subtitle, width - 272, 3);
  cursorY += 16;
  for (const line of subtitleLines) {
    ctx.fillText(line, 136, cursorY);
    cursorY += 42;
  }

  // Polaroid warm accent rule
  const barY = Math.max(660, cursorY + 34);
  drawRoundedRect(ctx, 136, barY, 160, 8, 4);
  ctx.fillStyle = data.accentHex;
  ctx.fill();

  // 2x2 Metrics Grid
  const gridTop = barY + 56;
  const cellW = (width - 272 - 28) / 2;
  const cellH = 178;
  data.metrics.slice(0, 4).forEach((metric, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 136 + col * (cellW + 28);
    const y = gridTop + row * (cellH + 28);

    drawRoundedRect(ctx, x, y, cellW, cellH, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.075)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 249, 246, 0.54)';
    ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(metric.label, x + 32, y + 60);

    ctx.fillStyle = index === 2 ? data.accentHex : index === 3 ? '#B4D6B8' : '#FBF9F6';
    ctx.font = '700 44px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(metric.value.slice(0, 18), x + 32, y + 128);
  });

  // Footer
  ctx.fillStyle = 'rgba(251, 249, 246, 0.45)';
  ctx.font = '500 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(data.footerNote, 136, height - 148);
  ctx.textAlign = 'right';
  ctx.fillText('3D Study Sanctuary', width - 136, height - 148);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export function downloadShareCardPng(data: ShareCardData, filename: string): boolean {
  const url = renderShareCardToDataUrl(data);
  if (!url) return false;
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  link.click();
  return true;
}
