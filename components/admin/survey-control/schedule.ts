import { formatAbsoluteTime } from '@/lib/admin/relativeTime';
import {
  defaultResidentMessage,
  effectiveSurveyStatus,
  residentSurveyMessage,
  type SurveyConfig,
  type SurveyWindowStatus,
} from '@/survey/instrument';

export const MESSAGE_MAX = 500;

/** What the person sees: the saved status plus what the schedule is doing to it. */
export type SurveyState = 'open' | 'scheduled' | 'paused' | 'closed' | 'ended';

export function surveyState(config: SurveyConfig, now: number): SurveyState {
  const effective = effectiveSurveyStatus(config, now);
  if (config.status !== 'open') return effective === 'paused' ? 'paused' : 'closed';
  if (effective === 'paused') return 'scheduled';
  return effective === 'closed' ? 'ended' : 'open';
}

/**
 * The fields to write for the Open / Pause / Close buttons.
 * Opening drops a future opening time and a past closing time, which would otherwise keep it shut.
 * Pausing or closing drops a future opening time, so residents are not promised a date.
 */
export function statusChange(
  config: SurveyConfig,
  status: SurveyWindowStatus,
  now: number,
): Partial<SurveyConfig> {
  const opensAt = config.opensAt != null && config.opensAt > now ? null : config.opensAt;
  if (status !== 'open') return { status, opensAt };
  const closesAt = config.closesAt != null && config.closesAt <= now ? null : config.closesAt;
  return { status, opensAt, closesAt };
}

/** The message a resident would get for these settings, were the survey not open. */
export function residentViewMessage(config: SurveyConfig, now: number): string {
  const status = effectiveSurveyStatus(config, now);
  if (status === 'open') return config.residentMessage.trim() || defaultResidentMessage('paused');
  return residentSurveyMessage({ ...config, status }, now);
}

export function toLocalInput(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): number | null {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function countdown(target: number, now: number): string {
  const abs = Math.abs(target - now);
  const [size, unit] =
    abs >= 86_400_000
      ? ([86_400_000, 'day'] as const)
      : abs >= 3_600_000
        ? ([3_600_000, 'hour'] as const)
        : ([60_000, 'minute'] as const);
  const n = Math.max(1, Math.round(abs / size));
  const span = `${n} ${unit}${n === 1 ? '' : 's'}`;
  return target >= now ? `in ${span}` : `${span} ago`;
}

export const when = formatAbsoluteTime;
