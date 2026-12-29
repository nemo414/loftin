import type { ActiveSession, TaskItem, TimeOfDay } from '../types/loftin.ts';

export const CLOCK_CANVAS_W = 256;
export const CLOCK_CANVAS_H = 128;
export const MONITOR_CANVAS_W = 1280;
export const MONITOR_CANVAS_H = 496;

const SEVEN_SEG_MAP: Record<string, readonly number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawSevenSegDigit(
  ctx: CanvasRenderingContext2D,
  digit: string,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
): void {
  const segs = SEVEN_SEG_MAP[digit];
  if (!segs) return;
  const half = h / 2;
  const gap = 2;

  const rects: readonly (readonly [number, number, number, number])[] = [
    [x + gap, y, w - gap * 2, t], // A top
    [x + w - t, y + gap, t, half - gap * 1.5], // B top-right
    [x + w - t, y + half + gap * 0.5, t, half - gap * 1.5], // C bot-right
    [x + gap, y + h - t, w - gap * 2, t], // D bottom
    [x, y + half + gap * 0.5, t, half - gap * 1.5], // E bot-left
    [x, y + gap, t, half - gap * 1.5], // F top-left
    [x + gap, y + half - t / 2, w - gap * 2, t], // G middle
  ];

  for (let i = 0; i < 7; i++) {
    if (!segs[i]) continue;
    const [rx, ry, rw, rh] = rects[i];
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 2);
    ctx.fill();
  }
}

export function drawDeskClockCanvas(
  ctx: CanvasRenderingContext2D,
  now: Date,
  showColon: boolean,
): void {
  ctx.fillStyle = '#0F1015';
  ctx.fillRect(0, 0, CLOCK_CANVAS_W, CLOCK_CANVAS_H);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  ctx.save();
  ctx.fillStyle = '#FFC873';
  ctx.shadowColor = 'rgba(255, 190, 96, 0.55)';
  ctx.shadowBlur = 10;

  const y = 30;
  const h = 68;
  const w = 38;
  const t = 10;
  drawSevenSegDigit(ctx, hh[0], 26, y, w, h, t);
  drawSevenSegDigit(ctx, hh[1], 74, y, w, h, t);
  drawSevenSegDigit(ctx, mm[0], 144, y, w, h, t);
  drawSevenSegDigit(ctx, mm[1], 192, y, w, h, t);

  ctx.globalAlpha = showColon ? 1 : 0.24;
  ctx.beginPath();
  ctx.roundRect(123, 45, 10, 11, 2.5);
  ctx.roundRect(123, 72, 10, 11, 2.5);
  ctx.fill();
  ctx.restore();
}

interface MonitorPalette {
  skyStops: readonly string[];
  sunGlow: string;
  sunCore: string;
  moonCut: string;
  starAlpha: number;
  ridgeFar: readonly [string, string];
  ridgeMid: readonly [string, string];
  ridgeNear: readonly [string, string];
  lake: readonly [string, string];
  accent: string;
  tempLabel: string;
}

const MONITOR_PALETTES: Record<TimeOfDay, MonitorPalette> = {
  morning: {
    skyStops: ['#3E5A8A', '#7A86B6', '#D49BA4', '#F4BE9A', '#FFE3B8'],
    sunGlow: 'rgba(255, 232, 180, 0.65)',
    sunCore: 'rgba(255, 250, 224, 0.94)',
    moonCut: '#4A6394',
    starAlpha: 0.22,
    ridgeFar: ['rgba(170, 134, 160, 0.9)', '#7A6898'],
    ridgeMid: ['rgba(116, 98, 146, 0.96)', '#4E4474'],
    ridgeNear: ['#38345E', '#221F3E'],
    lake: ['#5C5082', '#23203E'],
    accent: '#FFAC70',
    tempLabel: '19°C',
  },
  noon: {
    skyStops: ['#2D63A8', '#528BC8', '#89B8E0', '#BBD9EE', '#F0E9DC'],
    sunGlow: 'rgba(255, 246, 212, 0.65)',
    sunCore: 'rgba(255, 252, 235, 0.96)',
    moonCut: '#3970B4',
    starAlpha: 0.0,
    ridgeFar: ['rgba(128, 152, 188, 0.88)', '#5D7CA8'],
    ridgeMid: ['rgba(74, 102, 146, 0.95)', '#3B5682'],
    ridgeNear: ['#2B4166', '#1B2A46'],
    lake: ['#3E6390', '#1C2C4A'],
    accent: '#FFD166',
    tempLabel: '26°C',
  },
  afternoon: {
    skyStops: ['#1E204A', '#4C3A74', '#A86080', '#F08C6E', '#FFD28E'],
    sunGlow: 'rgba(255, 236, 178, 0.76)',
    sunCore: 'rgba(255, 246, 204, 0.96)',
    moonCut: '#342E5E',
    starAlpha: 0.72,
    ridgeFar: ['rgba(152, 102, 128, 0.9)', '#644872'],
    ridgeMid: ['rgba(90, 64, 108, 0.97)', '#382A52'],
    ridgeNear: ['#2C2244', '#1A142E'],
    lake: ['#583E68', '#1A1630'],
    accent: '#FFBE72',
    tempLabel: '21°C',
  },
  night: {
    skyStops: ['#0C1026', '#161D3E', '#262C58', '#3B3D6E', '#52497C'],
    sunGlow: 'rgba(180, 198, 255, 0.35)',
    sunCore: 'rgba(232, 240, 255, 0.85)',
    moonCut: '#111631',
    starAlpha: 0.95,
    ridgeFar: ['rgba(68, 72, 118, 0.88)', '#2F335E'],
    ridgeMid: ['rgba(40, 44, 82, 0.97)', '#1F2348'],
    ridgeNear: ['#181B38', '#0D0F24'],
    lake: ['#272C54', '#0D1026'],
    accent: '#A9C0FF',
    tempLabel: '17°C',
  },
};

const STARS: readonly (readonly [number, number, number, number])[] = Array.from(
  { length: 58 },
  (_, i) => {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const s3 = Math.sin(i * 39.425) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    return [14 + r1 * 1252, 34 + r2 * 150, 0.7 + r3 * 1.9, 0.45 + r3 * 0.5] as const;
  },
);

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const LONG_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;
const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const METHOD_SHORT: Record<ActiveSession['method'], string> = {
  pomodoro: 'POMODORO',
  flowtime: 'FLOWTIME',
  feynman: 'FEYNMAN',
  active_recall: 'RECALL',
  interleaving: 'INTERLEAVE',
  sq3r: 'SQ3R',
  spaced_repetition: 'REVIEW',
};

const DEFAULT_GOALS: readonly { title: string; isCompleted: boolean }[] = [
  { title: 'Finish UI sketch', isCompleted: true },
  { title: 'Review study notes', isCompleted: false },
  { title: 'Deep focus session', isCompleted: false },
  { title: 'Water desk plants', isCompleted: false },
];

function drawGlassCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 18,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 12, 34, 0.24)';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 5, w, h, r);
  ctx.fill();

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(255, 246, 242, 0.36)');
  grad.addColorStop(1, 'rgba(44, 34, 72, 0.28)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 234, 224, 0.54)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawRidge(
  ctx: CanvasRenderingContext2D,
  pts: readonly (readonly [number, number])[],
  colors: readonly [string, string],
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 220, 0, 415);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(1, colors[1]);
  ctx.fillStyle = grad;
  ctx.fill();
}

function formatClock(now: Date): string {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function formatMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export interface MonitorRenderState {
  now: Date;
  timeOfDay: TimeOfDay;
  activeSession: ActiveSession | null;
  tasks: readonly TaskItem[];
  sessionsToday: number;
}

export function drawMonitorCanvas(
  ctx: CanvasRenderingContext2D,
  state: MonitorRenderState,
): void {
  const { now, timeOfDay, activeSession, tasks, sessionsToday } = state;
  const W = MONITOR_CANVAS_W;
  const H = MONITOR_CANVAS_H;
  const pal = MONITOR_PALETTES[timeOfDay];

  // 1. Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 400);
  const stops = [0, 0.28, 0.56, 0.8, 1];
  pal.skyStops.forEach((col, i) => sky.addColorStop(stops[i], col));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 2. Radiant sun/moon glow tucked between mountain peaks below the center card
  const sunCx = 626;
  const sunCy = 306;
  const halo = ctx.createRadialGradient(sunCx, sunCy, 16, sunCx, sunCy, 280);
  halo.addColorStop(0, pal.sunGlow);
  halo.addColorStop(1, 'rgba(255, 165, 115, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunCx - 300, sunCy - 260, 600, 460);

  ctx.fillStyle = pal.sunCore;
  ctx.beginPath();
  ctx.arc(sunCx, sunCy, 48, 0, Math.PI * 2);
  ctx.fill();

  // 3. Stars
  if (pal.starAlpha > 0.05) {
    ctx.fillStyle = '#FFF6E2';
    for (const [sx, sy, sr, sa] of STARS) {
      ctx.globalAlpha = pal.starAlpha * sa;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Soft crescent moon top-center-left
  if (timeOfDay !== 'noon') {
    ctx.fillStyle = 'rgba(255, 244, 212, 0.88)';
    ctx.beginPath();
    ctx.arc(440, 66, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.moonCut;
    ctx.beginPath();
    ctx.arc(447, 61, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Layered clouds
  const clouds: readonly (readonly [number, number, number, number, number])[] = [
    [145, 144, 240, 20, 0.32],
    [263, 132, 150, 16, 0.25],
    [690, 119, 270, 22, 0.3],
    [828, 109, 155, 15, 0.24],
    [460, 176, 210, 16, 0.22],
    [970, 188, 190, 16, 0.24],
  ];
  for (const [cx, cy, cw, ch, alpha] of clouds) {
    ctx.fillStyle = `rgba(255, 224, 204, ${alpha})`;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, ch / 2);
    ctx.fill();
  }

  // 5. Layered mountains
  drawRidge(
    ctx,
    [
      [0, 415],
      [0, 292],
      [150, 238],
      [305, 286],
      [455, 246],
      [618, 314],
      [765, 232],
      [930, 280],
      [1110, 218],
      [1280, 272],
      [1280, 415],
    ],
    pal.ridgeFar,
  );
  drawRidge(
    ctx,
    [
      [0, 415],
      [0, 322],
      [190, 274],
      [360, 326],
      [520, 288],
      [645, 344],
      [840, 276],
      [1025, 322],
      [1185, 266],
      [1280, 305],
      [1280, 415],
    ],
    pal.ridgeMid,
  );
  drawRidge(
    ctx,
    [
      [0, 415],
      [0, 342],
      [135, 314],
      [285, 360],
      [440, 386],
      [540, 415],
    ],
    pal.ridgeNear,
  );
  drawRidge(
    ctx,
    [
      [690, 415],
      [810, 382],
      [960, 342],
      [1110, 318],
      [1280, 344],
      [1280, 415],
    ],
    pal.ridgeNear,
  );

  // 6. Calm lake reflection
  const lake = ctx.createLinearGradient(0, 396, 0, H);
  lake.addColorStop(0, pal.lake[0]);
  lake.addColorStop(1, pal.lake[1]);
  ctx.fillStyle = lake;
  ctx.fillRect(0, 396, W, H - 396);

  for (let ri = 0; ri < 14; ri++) {
    const ry = 403 + ri * 6;
    const rw = 148 - ri * 6 + Math.sin(ri * 2.1) * 14;
    const rx = sunCx - rw / 2;
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = Math.max(0.08, 0.52 - ri * 0.03);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Tiny warm cabin lights
  ctx.fillStyle = 'rgba(255, 214, 132, 0.88)';
  for (const [lx, ly] of [
    [180, 382],
    [196, 386],
    [224, 388],
    [860, 389],
    [884, 385],
    [916, 380],
    [940, 384],
  ]) {
    ctx.beginPath();
    ctx.arc(lx, ly, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Top Menu Bar
  const timeText = formatClock(now);
  const shortDate = `${SHORT_DAYS[now.getDay()]}, ${SHORT_MONTHS[now.getMonth()]} ${now.getDate()}`;
  const longDate = `${LONG_DAYS[now.getDay()]}, ${SHORT_MONTHS[now.getMonth()]} ${now.getDate()}`;

  ctx.fillStyle = 'rgba(18, 16, 40, 0.42)';
  ctx.fillRect(0, 0, W, 30);

  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(23, 15, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 13.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Loftin OS', 36, 15.5);

  ctx.fillStyle = 'rgba(244, 234, 240, 0.82)';
  ctx.font = '400 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Focus     Notes     Music     Ambience', 136, 15.5);

  // Battery pill + right-aligned real-time date & clock
  ctx.strokeStyle = 'rgba(255, 250, 245, 0.82)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(W - 196, 10, 22, 11);
  ctx.fillStyle = '#8AD298';
  ctx.fillRect(W - 194, 12, 16, 7);

  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${shortDate}   ${timeText}`, W - 160, 15.5);

  // 8. LEFT TOP: Real-time Clock & Weather Card
  drawGlassCard(ctx, 44, 54, 274, 118, 18);
  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(timeText, 64, 104);

  ctx.fillStyle = 'rgba(244, 234, 240, 0.85)';
  ctx.font = '400 15.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(longDate, 68, 146);

  ctx.fillStyle = 'rgba(255, 148, 98, 0.65)';
  ctx.beginPath();
  ctx.roundRect(226, 68, 74, 25, 12.5);
  ctx.fill();
  ctx.fillStyle = '#FFE89B';
  ctx.beginPath();
  ctx.arc(240, 80.5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(pal.tempLabel, 252, 81);

  // 9. LEFT LOWER: Dynamic Monthly Calendar Card
  drawGlassCard(ctx, 44, 186, 274, 202, 18);
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${LONG_MONTHS[month]} ${year}`, 64, 210);

  const dayHeaders = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  ctx.fillStyle = 'rgba(244, 234, 240, 0.8)';
  ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 7; i++) {
    ctx.fillText(dayHeaders[i], 70 + i * 34, 236);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const slot = firstDay + d - 1;
    const row = Math.floor(slot / 7);
    const col = slot % 7;
    if (row > 4) continue;
    const dx = 70 + col * 34;
    const dy = 262 + row * 26;
    if (d === today) {
      ctx.fillStyle = '#F27E62';
      ctx.beginPath();
      ctx.arc(dx, dy, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    } else {
      ctx.fillStyle = 'rgba(244, 234, 240, 0.82)';
      ctx.font = '400 12.5px "Segoe UI", system-ui, sans-serif';
    }
    ctx.fillText(String(d), dx, dy + 0.5);
  }
  ctx.textAlign = 'left';

  // 10. CENTER: Live Focus Timer Ring (synced to useSessionStore!)
  drawGlassCard(ctx, 492, 52, 268, 188, 20);
  const ringCx = 626;
  const ringCy = 132;
  const ringR = 55;

  let timerDisplay = '25:00';
  let timerLabel = 'READY';
  let timerFooter =
    sessionsToday > 0 ? `${sessionsToday} completed today` : 'Deep Focus  •  Idle';
  let ringColor = pal.accent;
  let progress = 0.72;

  if (activeSession) {
    const elapsedMs = Math.max(0, now.getTime() - activeSession.startedAt);
    if (activeSession.phase === 'break' && activeSession.breakMs > 0) {
      const remSec = Math.max(0, Math.ceil((activeSession.breakMs - elapsedMs) / 1000));
      timerDisplay = formatMmSs(remSec);
      timerLabel = 'BREAK';
      timerFooter = `${METHOD_SHORT[activeSession.method]}  •  Rest`;
      ringColor = '#8AD298';
      progress = Math.min(1, elapsedMs / Math.max(1, activeSession.breakMs));
    } else if (activeSession.phase === 'reflection') {
      timerDisplay = 'DONE';
      timerLabel = 'REFLECT';
      timerFooter = 'Rate your focus session';
      ringColor = '#8AD298';
      progress = 1;
    } else if (activeSession.method === 'flowtime') {
      timerDisplay = formatMmSs(Math.floor(elapsedMs / 1000));
      timerLabel = 'FLOW';
      timerFooter = 'Flowtime  •  In the zone';
      ringColor = '#FFD166';
      progress = (elapsedMs / (25 * 60_000)) % 1;
    } else if (activeSession.method === 'interleaving' && activeSession.interleaving) {
      const inter = activeSession.interleaving;
      const blockElapsed = Math.max(0, now.getTime() - inter.blockStartedAt);
      const activeTopic = inter.topics[inter.currentIndex] ?? 'Topik';
      if (inter.awaitingSwitch) {
        timerDisplay = 'SWITCH';
        timerLabel = 'READY';
        timerFooter = `Next: ${inter.topics[(inter.currentIndex + 1) % inter.topics.length] ?? activeTopic}`;
        ringColor = '#FFD166';
        progress = 1;
      } else {
        const remSec = Math.max(0, Math.ceil((inter.blockMs - blockElapsed) / 1000));
        timerDisplay = formatMmSs(remSec);
        timerLabel = `BLK ${inter.completedBlocks + 1}`;
        timerFooter = activeTopic.length > 22 ? `${activeTopic.slice(0, 21)}…` : activeTopic;
        ringColor = pal.accent;
        progress = Math.min(1, blockElapsed / Math.max(1, inter.blockMs));
      }
    } else if (activeSession.method === 'sq3r' && activeSession.sq3r) {
      const sq3r = activeSession.sq3r;
      const stepElapsed = Math.max(0, now.getTime() - sq3r.stepStartedAt);
      if (sq3r.step === 'survey' || sq3r.step === 'read') {
        const targetMs = sq3r.step === 'survey' ? sq3r.surveyMs : sq3r.readMs;
        const remSec = Math.max(0, Math.ceil((targetMs - stepElapsed) / 1000));
        timerDisplay = formatMmSs(remSec);
        timerLabel = sq3r.step.toUpperCase();
        timerFooter = `SQ3R  •  ${sq3r.step === 'survey' ? 'Scan headings' : 'Deep reading'}`;
        ringColor = pal.accent;
        progress = Math.min(1, stepElapsed / Math.max(1, targetMs));
      } else {
        timerDisplay = formatMmSs(Math.floor(elapsedMs / 1000));
        timerLabel = sq3r.step.toUpperCase();
        timerFooter = `SQ3R  •  ${sq3r.step === 'question' ? 'Write questions' : sq3r.step === 'recite' ? 'Summarize' : 'Checklist'}`;
        ringColor = '#8AD298';
        progress = (elapsedMs / (25 * 60_000)) % 1;
      }
    } else if (activeSession.method === 'spaced_repetition') {
      const remSec = Math.max(0, Math.ceil((activeSession.focusMs - elapsedMs) / 1000));
      timerDisplay = formatMmSs(remSec);
      timerLabel = 'REVIEW';
      const title = activeSession.reviewTopicTitle;
      timerFooter = title
        ? title.length > 22
          ? `${title.slice(0, 21)}…`
          : title
        : 'REVIEW  •  Active';
      ringColor = pal.accent;
      progress = Math.min(1, elapsedMs / Math.max(1, activeSession.focusMs));
    } else {
      const remSec = Math.max(0, Math.ceil((activeSession.focusMs - elapsedMs) / 1000));
      timerDisplay = formatMmSs(remSec);
      timerLabel = 'FOCUS';
      timerFooter = `${METHOD_SHORT[activeSession.method]}  •  Active`;
      ringColor = pal.accent;
      progress = Math.min(1, elapsedMs / Math.max(1, activeSession.focusMs));
    }
  }

  ctx.strokeStyle = 'rgba(255, 245, 240, 0.28)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = ringColor;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 29px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(timerDisplay, ringCx, ringCy - 6);
  ctx.fillStyle = 'rgba(244, 234, 240, 0.85)';
  ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(timerLabel, ringCx, ringCy + 20);
  ctx.font = '400 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(timerFooter, ringCx, 216);
  ctx.textAlign = 'left';

  // 11. RIGHT TOP: Now Playing Lo-Fi Card
  drawGlassCard(ctx, 934, 54, 302, 134, 18);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(954, 74, 88, 88, 13);
  ctx.clip();
  const alb = ctx.createLinearGradient(954, 74, 1042, 162);
  alb.addColorStop(0, '#5C3E80');
  alb.addColorStop(1, '#FF9866');
  ctx.fillStyle = alb;
  ctx.fillRect(954, 74, 88, 88);
  ctx.fillStyle = 'rgba(255, 232, 174, 0.96)';
  ctx.beginPath();
  ctx.arc(998, 118, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2A1E3E';
  ctx.beginPath();
  ctx.ellipse(998, 156, 54, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 235, 224, 0.56)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(954, 74, 88, 88, 13);
  ctx.stroke();

  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Rainy Loft', 1058, 92);
  ctx.fillStyle = 'rgba(244, 234, 240, 0.8)';
  ctx.font = '400 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Lo-Fi Study Beats', 1058, 116);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath();
  ctx.roundRect(1058, 137, 154, 6, 3);
  ctx.fill();
  const trackPct = (now.getSeconds() % 60) / 60;
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.roundRect(1058, 137, Math.max(12, 154 * (0.28 + trackPct * 0.65)), 6, 3);
  ctx.fill();
  ctx.fillStyle = '#FFF8F0';
  ctx.beginPath();
  ctx.arc(1058 + Math.max(12, 154 * (0.28 + trackPct * 0.65)), 140, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 234, 240, 0.78)';
  ctx.font = '400 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('1:42', 1058, 158);
  ctx.fillText('3:10', 1190, 158);

  // 12. RIGHT LOWER: Live Today's Goals Checklist
  drawGlassCard(ctx, 934, 206, 302, 184, 18);
  ctx.fillStyle = '#FFFAF5';
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText("Today's Goals", 956, 230);

  const visibleGoals = tasks.length > 0 ? tasks.slice(0, 4) : DEFAULT_GOALS;
  visibleGoals.forEach((goal, idx) => {
    const ty = 266 + idx * 30;
    if (goal.isCompleted) {
      ctx.fillStyle = '#7AAC88';
      ctx.beginPath();
      ctx.arc(967, ty, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(963, ty);
      ctx.lineTo(966, ty + 3.5);
      ctx.lineTo(972, ty - 3.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 234, 240, 0.72)';
    } else {
      ctx.strokeStyle = 'rgba(255, 240, 232, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(967, ty, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFAF5';
    }
    ctx.font = '400 14px "Segoe UI", system-ui, sans-serif';
    const label = goal.title.length > 22 ? `${goal.title.slice(0, 21)}…` : goal.title;
    ctx.fillText(label, 986, ty + 0.5);
  });

  // 13. Bottom Frosted Glass Dock
  const dockW = 374;
  const dockH = 60;
  const dockX = (W - dockW) / 2;
  const dockY = H - 70;
  drawGlassCard(ctx, dockX, dockY, dockW, dockH, 18);

  const iconGrads: readonly (readonly [string, string])[] = [
    ['#F4A261', '#E76F51'],
    ['#8ECAE6', '#3A86FF'],
    ['#A8DADC', '#52B788'],
    ['#CDB4DB', '#8338EC'],
    ['#FFB4A2', '#E5989B'],
    ['#FFD166', '#F77F00'],
    ['#95D5B2', '#40916C'],
  ];
  const activeDots = [false, true, false, true, false, Boolean(activeSession), false];

  for (let i = 0; i < 7; i++) {
    const ix = dockX + 23 + i * 48;
    const iy = dockY + 8;
    const ig = ctx.createLinearGradient(ix, iy, ix + 36, iy + 36);
    ig.addColorStop(0, iconGrads[i][0]);
    ig.addColorStop(1, iconGrads[i][1]);
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.roundRect(ix, iy, 36, 36, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    if (i === 0) {
      ctx.beginPath();
      ctx.moveTo(ix + 10, iy + 12);
      ctx.lineTo(ix + 26, iy + 12);
      ctx.moveTo(ix + 10, iy + 18);
      ctx.lineTo(ix + 24, iy + 18);
      ctx.moveTo(ix + 10, iy + 24);
      ctx.lineTo(ix + 20, iy + 24);
      ctx.stroke();
    } else if (i === 1) {
      ctx.fillRect(ix + 9, iy + 14, 18, 13);
      ctx.fillRect(ix + 9, iy + 11, 8, 4);
    } else if (i === 2) {
      ctx.beginPath();
      ctx.arc(ix + 18, iy + 18, 9, 0, Math.PI * 2);
      ctx.moveTo(ix + 13, iy + 23);
      ctx.lineTo(ix + 23, iy + 13);
      ctx.stroke();
    } else if (i === 3) {
      ctx.beginPath();
      ctx.ellipse(ix + 13.5, iy + 23.5, 3.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ix + 16, iy + 23);
      ctx.lineTo(ix + 16, iy + 11);
      ctx.lineTo(ix + 25, iy + 13);
      ctx.lineTo(ix + 25, iy + 21);
      ctx.stroke();
    } else if (i === 4) {
      ctx.beginPath();
      ctx.moveTo(ix + 14, iy + 13);
      ctx.lineTo(ix + 9, iy + 18);
      ctx.lineTo(ix + 14, iy + 23);
      ctx.moveTo(ix + 22, iy + 13);
      ctx.lineTo(ix + 27, iy + 18);
      ctx.lineTo(ix + 22, iy + 23);
      ctx.stroke();
    } else if (i === 5) {
      ctx.beginPath();
      ctx.arc(ix + 18, iy + 18, 9, 0, Math.PI * 2);
      ctx.moveTo(ix + 18, iy + 18);
      ctx.lineTo(ix + 18, iy + 12);
      ctx.moveTo(ix + 18, iy + 18);
      ctx.lineTo(ix + 23, iy + 20);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(ix + 18, iy + 18, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (activeDots[i]) {
      ctx.fillStyle = '#FFF0E0';
      ctx.beginPath();
      ctx.arc(ix + 18, iy + 43.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const PIXEL_MONITOR_PALETTES: Record<
  TimeOfDay,
  {
    skyTop: string;
    skyMid: string;
    skyLow: string;
    mountain: string;
    windowBg: string;
    windowBorder: string;
    accent: string;
    secondary: string;
  }
> = {
  morning: {
    skyTop: '#5B8FD9',
    skyMid: '#9CC7F0',
    skyLow: '#FFE0B5',
    mountain: '#566494',
    windowBg: '#232842',
    windowBorder: '#F7D59C',
    accent: '#FF9B62',
    secondary: '#69D8B7',
  },
  noon: {
    skyTop: '#3E84D6',
    skyMid: '#7AC2F5',
    skyLow: '#DDF2FF',
    mountain: '#456D9E',
    windowBg: '#1F2C45',
    windowBorder: '#AEE4FF',
    accent: '#FFD15C',
    secondary: '#5CE0C4',
  },
  afternoon: {
    skyTop: '#4A3F7A',
    skyMid: '#C76D7E',
    skyLow: '#FFBE7D',
    mountain: '#3A2B54',
    windowBg: '#231D38',
    windowBorder: '#FFD29E',
    accent: '#FF9466',
    secondary: '#76E2B0',
  },
  night: {
    skyTop: '#161E3D',
    skyMid: '#263466',
    skyLow: '#3F4B85',
    mountain: '#1A2040',
    windowBg: '#13172B',
    windowBorder: '#82C8FF',
    accent: '#59E1FF',
    secondary: '#A68BFF',
  },
};

/**
 * High-contrast, chunky pixel-art desktop screen for 2D Pixel Mode (PTS reference).
 * Drawn on an integer 80x31 pixel grid mapped cleanly to MONITOR_CANVAS_W x MONITOR_CANVAS_H
 * so monitors stay vibrant, glowing, and legible from isometric distance.
 */
export function drawPixelMonitorCanvas(
  ctx: CanvasRenderingContext2D,
  state: MonitorRenderState,
): void {
  const { now, timeOfDay, activeSession, tasks } = state;
  const W = MONITOR_CANVAS_W;
  const H = MONITOR_CANVAS_H;
  const CELL = 16;
  const COLS = Math.floor(W / CELL); // 80
  const ROWS = Math.floor(H / CELL); // 31
  const pal = PIXEL_MONITOR_PALETTES[timeOfDay];

  ctx.imageSmoothingEnabled = false;
  const rect = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * CELL, gy * CELL, gw * CELL, gh * CELL);
  };

  // 1. Crisp 3-band pixel sky backdrop
  rect(0, 0, COLS, 10, pal.skyTop);
  rect(0, 10, COLS, 10, pal.skyMid);
  rect(0, 20, COLS, ROWS - 20, pal.skyLow);

  // Pixel sun / moon disc
  rect(60, 5, 6, 6, '#FFF7CC');
  rect(61, 4, 4, 8, '#FFF7CC');

  // Stepped pixel mountain silhouette along bottom
  for (let x = 0; x < COLS; x++) {
    const ridge = Math.floor(Math.abs(Math.sin(x * 0.16) * 5 + Math.cos(x * 0.09) * 3));
    const topY = ROWS - 5 - ridge;
    rect(x, topY, 1, ROWS - topY, pal.mountain);
  }

  // 2. Bold top OS bar with 3 colorful pixel dots
  rect(0, 0, COLS, 3, '#171A2B');
  rect(2, 1, 2, 1, '#FF6B6B');
  rect(5, 1, 2, 1, '#FFD166');
  rect(8, 1, 2, 1, '#66E39C');
  rect(13, 1, 14, 1, '#D8E3FF');
  rect(COLS - 14, 1, 12, 1, pal.accent);

  // 3. Left pixel widget card (code / notes lines)
  rect(3, 5, 20, 19, '#121524');
  rect(4, 6, 18, 17, pal.windowBg);
  rect(4, 6, 18, 2, pal.windowBorder);
  rect(6, 10, 11, 2, pal.accent);
  rect(6, 14, 14, 1, '#DCE8FF');
  rect(6, 16, 10, 1, '#9CB2E0');
  rect(6, 19, 13, 1, pal.secondary);
  rect(6, 21, 8, 1, '#DCE8FF');

  // 4. Center hero Focus Timer window (big bold bars + progress bar)
  rect(26, 5, 28, 19, '#121524');
  rect(27, 6, 26, 17, pal.windowBg);
  rect(27, 6, 26, 2, pal.accent);

  let progress = 0.72;
  let barColor = pal.accent;
  let statusText = formatClock(now);
  if (activeSession) {
    const elapsedMs = Math.max(0, now.getTime() - activeSession.startedAt);
    if (activeSession.phase === 'break' && activeSession.breakMs > 0) {
      const remSec = Math.max(0, Math.ceil((activeSession.breakMs - elapsedMs) / 1000));
      statusText = formatMmSs(remSec);
      progress = Math.min(1, elapsedMs / Math.max(1, activeSession.breakMs));
      barColor = '#66E39C';
    } else if (activeSession.method === 'flowtime') {
      statusText = formatMmSs(Math.floor(elapsedMs / 1000));
      progress = (elapsedMs / (25 * 60_000)) % 1;
      barColor = '#FFD166';
    } else {
      const remSec = Math.max(0, Math.ceil((activeSession.focusMs - elapsedMs) / 1000));
      statusText = formatMmSs(remSec);
      progress = Math.min(1, elapsedMs / Math.max(1, activeSession.focusMs));
      barColor = '#59E1FF';
    }
  }

  // Bold high-contrast monospace time inside center window
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 96px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(statusText, 40 * CELL, 13.5 * CELL);
  ctx.restore();

  // Chunky glowing pixel progress bar
  rect(30, 18, 20, 3, '#111524');
  const filledCols = Math.max(2, Math.round(18 * progress));
  rect(31, 19, filledCols, 1, barColor);

  // 5. Right pixel card (Checklist + audio equalizer bars)
  rect(57, 5, 20, 19, '#121524');
  rect(58, 6, 18, 17, pal.windowBg);
  rect(58, 6, 18, 2, pal.secondary);
  const visibleGoals = tasks.length > 0 ? tasks.slice(0, 3) : DEFAULT_GOALS.slice(0, 3);
  visibleGoals.forEach((goal, idx) => {
    const gy = 10 + idx * 3;
    rect(60, gy, 2, 2, goal.isCompleted ? '#66E39C' : pal.accent);
    rect(63, gy, 11, 1, goal.isCompleted ? '#8EA3C9' : '#FFFFFF');
  });

  // Mini lo-fi equalizer bars at bottom of right card
  const eqPhase = now.getSeconds();
  for (let i = 0; i < 6; i++) {
    const h = 1 + ((eqPhase + i * 2) % 3);
    rect(60 + i * 2, 22 - h, 1, h, i % 2 === 0 ? pal.accent : pal.secondary);
  }

  // 6. Crisp pixel dock at bottom center
  rect(28, 26, 24, 4, '#141829');
  const dockColors = ['#FF7A6B', '#59C7FF', '#66E39C', '#C78BFF', '#FFD166'];
  dockColors.forEach((col, i) => {
    rect(30 + i * 4, 27, 3, 2, col);
  });
}
