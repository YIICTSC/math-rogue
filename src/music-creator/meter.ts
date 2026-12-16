/** One grid step is always a sixteenth note; a quarter note is four steps. */
export const STEPS_PER_QUARTER = 4;
export const MAX_METER_BARS = 24;
export const METER_DENOMINATORS = [2, 4, 8, 16] as const;
export const MAX_METER_NUMERATOR = 32;
export type MeterDenominator = typeof METER_DENOMINATORS[number];
export type Meter = Readonly<{numerator:number; denominator:MeterDenominator}>;
/** Keys are zero-based bar indices. Values override the song meter at that bar. */
export type BarMeters = Readonly<Record<number, Meter>>;
export const DEFAULT_METER: Meter = Object.freeze({numerator:4, denominator:4});
export const METER_PRESETS: readonly Meter[] = Object.freeze([
  DEFAULT_METER, {numerator:3, denominator:4}, {numerator:5, denominator:4},
  {numerator:7, denominator:8}, {numerator:6, denominator:8},
]);

export interface MeterProject {
  bars: number;
  meter?: Meter;
  barMeters?: BarMeters;
}
export interface MeterBar {
  readonly index: number;
  readonly meter: Meter;
  readonly startStep: number;
  /** Exclusive. */
  readonly endStep: number;
  /** Step length of the note value indicated by the denominator. */
  readonly beatSteps: number;
}
export interface MeterTimeline {
  readonly bars: readonly MeterBar[];
  readonly totalSteps: number;
}
export interface MeterStepLocation {
  readonly bar: number;
  readonly beat: number;
  readonly stepInBar: number;
  readonly stepInBeat: number;
}

function readMeter(value: unknown): Meter | undefined {
  if (!value || typeof value!=='object') return;
  const {numerator,denominator}=value as Partial<Meter>;
  if (typeof numerator!=='number' || !Number.isInteger(numerator) || numerator<1 || numerator>MAX_METER_NUMERATOR) return;
  if (denominator!==2 && denominator!==4 && denominator!==8 && denominator!==16) return;
  return {numerator,denominator};
}

/** Invalid and older saves both fall back to common time. */
export function normalizeMeter(value: unknown): Meter {
  return readMeter(value) ?? DEFAULT_METER;
}

/** Keep valid overrides in the supported range even when temporarily reducing the song's bar count. */
export function normalizeBarMeters(value: unknown): BarMeters {
  if (!value || typeof value!=='object' || Array.isArray(value)) return {};
  const result: Record<number,Meter>={};
  for (const [key,candidate] of Object.entries(value)) {
    if (!/^(?:0|[1-9][0-9]?)$/.test(key)) continue;
    const index=Number(key), meter=readMeter(candidate);
    if (index<MAX_METER_BARS && meter) result[index]=meter;
  }
  return result;
}

export const meterBeatSteps = (meter: Meter): number => STEPS_PER_QUARTER * 4 / meter.denominator;
export const meterSteps = (meter: Meter): number => meter.numerator * meterBeatSteps(meter);

/** Meter edits change beat/bar labels and active song length, not recorded note or clip positions. */
export function buildMeterTimeline(project: MeterProject): MeterTimeline {
  const barCount=Number.isSafeInteger(project.bars) ? Math.min(MAX_METER_BARS, Math.max(0, project.bars)) : 0;
  const fallback=normalizeMeter(project.meter), overrides=normalizeBarMeters(project.barMeters);
  const bars: MeterBar[]=[];
  let step=0;
  for (let index=0; index<barCount; index++) {
    const meter=overrides[index] ?? fallback;
    const endStep=step+meterSteps(meter);
    bars.push({index,meter,startStep:step,endStep,beatSteps:meterBeatSteps(meter)});
    step=endStep;
  }
  return {bars,totalSteps:step};
}

/** Zero-based bar and denominator-beat indices. The exclusive song end is not a playable step. */
export function locateMeterStep(timeline: MeterTimeline, step: number): MeterStepLocation | null {
  if (!Number.isFinite(step) || step<0 || step>=timeline.totalSteps) return null;
  const segment=timeline.bars.find(bar=>step>=bar.startStep && step<bar.endStep);
  if (!segment) return null;
  const stepInBar=step-segment.startStep, beat=Math.floor(stepInBar/segment.beatSteps);
  return {bar:segment.index,beat,stepInBar,stepInBeat:stepInBar-beat*segment.beatSteps};
}
