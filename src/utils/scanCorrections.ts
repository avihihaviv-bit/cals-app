/**
 * Remembers when the user corrects what the AI saw ("Chicken breast" was
 * really tofu), so the next photo analysis is told about it and the same
 * mistake isn't repeated. Stored only on this device.
 */
const KEY = 'nutrition-ai-scan-corrections';
const MAX = 25;

export interface ScanCorrection {
  /** What the AI called it. */
  from: string;
  /** What the user said it really was. */
  to: string;
  /** Database id of the chosen food, when there is one. */
  toId?: string;
  times: number;
  at: number;
}

function read(): ScanCorrection[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as ScanCorrection[]) : [];
    return Array.isArray(list) ? list.filter((c) => c && typeof c.from === 'string' && typeof c.to === 'string') : [];
  } catch {
    return [];
  }
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function rememberCorrection(from: string | undefined, to: string, toId?: string) {
  if (!from || !to || same(from, to)) return;
  const list = read();
  const existing = list.find((c) => same(c.from, from) && same(c.to, to));
  const next = existing
    ? [{ ...existing, toId: toId ?? existing.toId, times: existing.times + 1, at: Date.now() }, ...list.filter((c) => c !== existing)]
    : [{ from, to, toId, times: 1, at: Date.now() }, ...list];
  try {
    localStorage.setItem(KEY, JSON.stringify(next.slice(0, MAX)));
  } catch {
    /* storage full or blocked — corrections are a nice-to-have */
  }
}

export function getCorrections(): ScanCorrection[] {
  return read();
}

/** The correction the user made before for this AI name, if any. */
export function correctionFor(aiName: string): ScanCorrection | undefined {
  return read().find((c) => same(c.from, aiName));
}

/** Lines for the AI prompt, most recent first. */
export function correctionsForPrompt(): string {
  const list = read().slice(0, 12);
  const portions = portionsForPrompt();
  if (list.length === 0) return portions ? `Portion corrections (judge sizes for these foods accordingly):\n${portions}` : '';
  const lines = list.map((c) => `- You said "${c.from}" → it was really "${c.to}"${c.times > 1 ? ` (${c.times} times)` : ''}`).join('\n');
  return portions ? `${lines}\nPortion corrections (judge sizes for these foods accordingly):\n${portions}` : lines;
}

// ---- Portions: how much this user really eats compared with the AI's photo estimate ----

const PORTION_KEY = 'nutrition-ai-portion-corrections';
const MAX_PORTIONS = 40;

export interface PortionCorrection {
  food: string;
  /** user grams ÷ AI grams, one per correction (newest first, last 5 kept). */
  ratios: number[];
  lastAi: number;
  lastUser: number;
  at: number;
}

function readPortions(): PortionCorrection[] {
  try {
    const list = JSON.parse(localStorage.getItem(PORTION_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((c) => c && typeof c.food === 'string' && Array.isArray(c.ratios)) : [];
  } catch {
    return [];
  }
}

/** The user changed a photo estimate (AI said 150 g, it was 220 g). Small changes (under 15%) are ignored. */
export function rememberPortion(food: string | undefined, aiGrams: number, userGrams: number) {
  if (!food || !(aiGrams > 0) || !(userGrams > 0)) return;
  const ratio = userGrams / aiGrams;
  if (Math.abs(ratio - 1) < 0.15 || ratio > 4 || ratio < 0.25) return;
  const list = readPortions();
  const existing = list.find((c) => same(c.food, food));
  const entry: PortionCorrection = {
    food,
    ratios: [Math.round(ratio * 100) / 100, ...(existing?.ratios ?? [])].slice(0, 5),
    lastAi: Math.round(aiGrams),
    lastUser: Math.round(userGrams),
    at: Date.now(),
  };
  try {
    localStorage.setItem(PORTION_KEY, JSON.stringify([entry, ...list.filter((c) => c !== existing)].slice(0, MAX_PORTIONS)));
  } catch {
    /* nice-to-have */
  }
}

/**
 * How much to scale the AI's estimate for this food, from this user's own
 * corrections: the median of the last ones, only after at least 2 that agree
 * in direction, limited to ×0.6–×1.8. Undefined = no adjustment.
 */
export function portionFactorFor(food: string): number | undefined {
  const c = readPortions().find((x) => same(x.food, food));
  if (!c || c.ratios.length < 2) return undefined;
  const ups = c.ratios.filter((r) => r > 1).length;
  if (ups !== 0 && ups !== c.ratios.length) return undefined; // sometimes more, sometimes less: no clear habit
  const sorted = [...c.ratios].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return Math.min(1.8, Math.max(0.6, median));
}

/** Prompt lines about portion habits, so the AI's next estimate starts closer. */
export function portionsForPrompt(): string {
  const list = readPortions().slice(0, 10);
  if (list.length === 0) return '';
  return list.map((c) => `- "${c.food}": you estimated ${c.lastAi} g, the user corrected it to ${c.lastUser} g`).join('\n');
}
