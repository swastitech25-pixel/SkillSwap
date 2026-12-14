import type { DateFormatPreference, TimeFormatPreference, UserPreferences } from '../types/skillswap.ts';

export function formatUserDate(
  iso: string,
  prefs?: Pick<UserPreferences, 'date_format' | 'timezone' | 'language'> | null,
): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;

  const fmt: DateFormatPreference = prefs?.date_format ?? 'MMM d, yyyy';
  const timeZone = prefs?.timezone || undefined;

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(dt);

    const year = parts.find((p) => p.type === 'year')?.value ?? String(dt.getFullYear());
    const monthNum = parts.find((p) => p.type === 'month')?.value ?? String(dt.getMonth() + 1).padStart(2, '0');
    const day = parts.find((p) => p.type === 'day')?.value ?? String(dt.getDate()).padStart(2, '0');

    if (fmt === 'yyyy-MM-dd') {
      return `${year}-${monthNum}-${day}`;
    }
    if (fmt === 'dd/MM/yyyy') {
      return `${day}/${monthNum}/${year}`;
    }

    return dt.toLocaleDateString('en-US', {
      timeZone,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}

export function formatUserTime(
  iso: string,
  prefs?: Pick<UserPreferences, 'time_format' | 'timezone'> | null,
): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;

  const timeFmt: TimeFormatPreference = prefs?.time_format ?? '12h';
  const timeZone = prefs?.timezone || undefined;

  try {
    return dt.toLocaleTimeString('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: timeFmt === '12h',
    });
  } catch {
    return dt.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: timeFmt === '12h',
    });
  }
}

export function formatUserDateTime(
  iso: string,
  prefs?: Pick<UserPreferences, 'date_format' | 'time_format' | 'timezone' | 'language'> | null,
): string {
  return `${formatUserDate(iso, prefs)} · ${formatUserTime(iso, prefs)}`;
}
