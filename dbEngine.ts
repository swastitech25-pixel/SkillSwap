import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Achievement,
  AvailabilityWindow,
  Booking,
  CreditLedgerEntry,
  DateFormatPreference,
  DifficultyLevel,
  FontSizePreference,
  LeaderboardEntry,
  Member,
  MemberAnalytics,
  NotificationItem,
  ProfileVisibility,
  RecommendationItem,
  Review,
  SkillCategory,
  SkillOffer,
  ThemeMode,
  TimeFormatPreference,
  TimeSlot,
  UserPreferences,
  WorkspacePayload,
} from '../types/skillswap.ts';
import {
  buildSeedDataset,
  createDefaultPreferences,
  type SeedDataset,
  type StoredMember,
} from './seedData.ts';

export const VALID_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Web Development',
  'Design',
  'Mathematics',
  'Languages',
  'Music',
  'Communication',
  'Business',
];

export const VALID_DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_DB_PATH = path.join(DATA_DIR, 'skillswap-db.json');

export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function makeShortId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function makeUuidId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

// Mutex queue to guarantee atomic operations in local persistent mode
let mutexQueue: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutexQueue.then(fn, fn);
  mutexQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env['SUPABASE_URL']?.trim();
  const key = process.env['SUPABASE_SERVICE_ROLE_KEY']?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env['SUPABASE_URL']?.trim() && process.env['SUPABASE_SERVICE_ROLE_KEY']?.trim());
}

export function isRealtimeConfigured(): boolean {
  return Boolean(process.env['VITE_SUPABASE_URL']?.trim() && process.env['VITE_SUPABASE_ANON_KEY']?.trim());
}

export function isSupabaseAuthConfigured(): boolean {
  const clientConfigured = Boolean(
    process.env['VITE_SUPABASE_URL']?.trim() && process.env['VITE_SUPABASE_ANON_KEY']?.trim(),
  );
  return isSupabaseConfigured() && clientConfigured;
}

export interface AuthContext {
  authUserId: string;
  email: string;
  name?: string;
  studentId?: string;
}

export async function verifySupabaseAuthHeader(authHeader?: string): Promise<AuthContext | null> {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token) return null;

  const sb = getSupabaseAdmin();
  if (!sb) return null;

  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) {
    return null;
  }

  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    authUserId: data.user.id,
    email: data.user.email ?? '',
    name: typeof meta['name'] === 'string' ? meta['name'] : undefined,
    studentId: typeof meta['student_id'] === 'string' ? meta['student_id'] : undefined,
  };
}

export function isValidAvatarUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeUserPreferences(
  memberId: string,
  raw: Partial<UserPreferences> | ThemeMode | undefined | null,
): UserPreferences {
  if (!raw) return createDefaultPreferences(memberId);
  if (typeof raw === 'string') {
    return createDefaultPreferences(memberId, { theme: raw === 'dark' ? 'dark' : 'light' });
  }
  const defaults = createDefaultPreferences(memberId);
  const validCategories = new Set<string>(VALID_CATEGORIES);
  const validAvail = new Set<string>([
    'Weekday Mornings',
    'Weekday Afternoons',
    'Weekday Evenings',
    'Weekends',
  ]);
  const validDates = new Set<string>(['MMM d, yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd']);
  const validVis = new Set<string>(['campus', 'mentors', 'private']);
  const validFont = new Set<string>(['small', 'medium', 'large']);

  return {
    ...defaults,
    ...raw,
    member_id: memberId,
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    font_size: validFont.has(String(raw.font_size))
      ? (raw.font_size as FontSizePreference)
      : defaults.font_size,
    reduced_motion: Boolean(raw.reduced_motion),
    high_contrast: Boolean(raw.high_contrast),
    language: typeof raw.language === 'string' && raw.language.trim() ? raw.language.trim() : defaults.language,
    timezone: typeof raw.timezone === 'string' && raw.timezone.trim() ? raw.timezone.trim() : defaults.timezone,
    date_format: validDates.has(String(raw.date_format))
      ? (raw.date_format as DateFormatPreference)
      : defaults.date_format,
    time_format: raw.time_format === '24h' ? '24h' : '12h',
    notify_bookings: raw.notify_bookings !== undefined ? Boolean(raw.notify_bookings) : defaults.notify_bookings,
    notify_reminders: raw.notify_reminders !== undefined ? Boolean(raw.notify_reminders) : defaults.notify_reminders,
    notify_cancellations: raw.notify_cancellations !== undefined ? Boolean(raw.notify_cancellations) : defaults.notify_cancellations,
    notify_achievements: raw.notify_achievements !== undefined ? Boolean(raw.notify_achievements) : defaults.notify_achievements,
    notify_digest: raw.notify_digest !== undefined ? Boolean(raw.notify_digest) : defaults.notify_digest,
    profile_visibility: validVis.has(String(raw.profile_visibility))
      ? (raw.profile_visibility as ProfileVisibility)
      : defaults.profile_visibility,
    show_roll_number: raw.show_roll_number !== undefined ? Boolean(raw.show_roll_number) : defaults.show_roll_number,
    allow_mentor_messages: raw.allow_mentor_messages !== undefined ? Boolean(raw.allow_mentor_messages) : defaults.allow_mentor_messages,
    preferred_categories: Array.isArray(raw.preferred_categories)
      ? (raw.preferred_categories.filter((c) => validCategories.has(String(c))) as SkillCategory[])
      : defaults.preferred_categories,
    weekly_goal_sessions:
      typeof raw.weekly_goal_sessions === 'number' && Number.isFinite(raw.weekly_goal_sessions)
        ? Math.min(20, Math.max(1, Math.round(raw.weekly_goal_sessions)))
        : defaults.weekly_goal_sessions,
    preferred_availability: Array.isArray(raw.preferred_availability)
      ? (raw.preferred_availability.filter((a) => validAvail.has(String(a))) as AvailabilityWindow[])
      : defaults.preferred_availability,
    favorite_offer_ids: Array.isArray(raw.favorite_offer_ids)
      ? raw.favorite_offer_ids.map(String).filter(Boolean)
      : [],
    recently_viewed_ids: Array.isArray(raw.recently_viewed_ids)
      ? raw.recently_viewed_ids.map(String).filter(Boolean).slice(0, 6)
      : [],
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : defaults.updated_at,
  };
}

function assertMemberAccess(
  member: StoredMember | undefined,
  authContext: AuthContext | null,
): void {
  if (!member) {
    throw new AppError('Member profile not found.', 404);
  }
  const isDemo = member.is_demo !== false && !member.auth_user_id;
  if (!isDemo) {
    if (!authContext) {
      throw new AppError('Authentication required to access this account.', 401);
    }
    if (member.auth_user_id !== authContext.authUserId) {
      throw new AppError('You are not authorized to access or modify another member account.', 403);
    }
  }
}

async function assertSupabaseMemberAccess(
  sb: SupabaseClient,
  memberId: string,
  authContext: AuthContext | null,
): Promise<StoredMember> {
  const { data, error } = await sb.from('members').select('*').eq('id', memberId).maybeSingle();
  if (error) throw new AppError(`Member lookup failed: ${error.message}`, 500);
  const member = data as StoredMember | undefined;
  assertMemberAccess(member, authContext);
  return member!;
}

function readLocalDb(): SeedDataset {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initial = buildSeedDataset();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as SeedDataset;
    if (!parsed || !Array.isArray(parsed.members) || parsed.members.length === 0) {
      const initial = buildSeedDataset();
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    return parsed;
  } catch {
    const initial = buildSeedDataset();
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeLocalDb(data: SeedDataset): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${LOCAL_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, LOCAL_DB_PATH);
}

function computeBalanceFromLedger(memberId: string, ledger: CreditLedgerEntry[]): number {
  const delta = ledger
    .filter((tx) => tx.member_id === memberId)
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  return 10 + delta;
}

function syncAchievementsInMemory(db: SeedDataset, memberId: string, nowIso: string): void {
  const taughtBookings = db.bookings.filter((b) => b.mentor_id === memberId && b.status === 'Completed');
  const learnedBookings = db.bookings.filter((b) => b.learner_id === memberId && b.status === 'Completed');
  const total = taughtBookings.length + learnedBookings.length;

  const completedCategories = new Set<string>();
  for (const b of [...taughtBookings, ...learnedBookings]) {
    const offer = db.offers.find((o) => o.id === b.offer_id);
    if (offer) completedCategories.add(offer.category);
  }

  const mentorRatings = db.ratings.filter((r) => r.mentor_id === memberId);
  const mentorAvg =
    mentorRatings.length > 0
      ? mentorRatings.reduce((sum, r) => sum + r.score, 0) / mentorRatings.length
      : 0;

  const candidates: Array<{ key: string; title: string; description: string; met: boolean }> = [
    {
      key: 'first_taught',
      title: 'First Lesson Taught',
      description: 'Completed your first peer mentoring session.',
      met: taughtBookings.length >= 1,
    },
    {
      key: 'first_learned',
      title: 'First Lesson Learned',
      description: 'Completed your first learning session with a peer mentor.',
      met: learnedBookings.length >= 1,
    },
    {
      key: 'five_sessions',
      title: '5 Sessions Completed',
      description: 'Reached 5 total completed learning and mentoring sessions.',
      met: total >= 5,
    },
    {
      key: 'ten_sessions',
      title: '10 Sessions Completed',
      description: 'Completed 10 peer-to-peer knowledge exchange sessions.',
      met: total >= 10,
    },
    {
      key: 'top_mentor',
      title: 'Top Mentor',
      description: 'Maintained a 4.5+ average rating across multiple completed lessons.',
      met: taughtBookings.length >= 2 && mentorAvg >= 4.5,
    },
    {
      key: 'skill_explorer',
      title: 'Skill Explorer',
      description: 'Completed sessions across 3 or more distinct skill categories.',
      met: completedCategories.size >= 3,
    },
  ];

  for (const item of candidates) {
    if (!item.met) continue;
    const exists = db.achievements.some((a) => a.member_id === memberId && a.badge_key === item.key);
    if (!exists) {
      db.achievements.push({
        id: makeUuidId('ach'),
        member_id: memberId,
        badge_key: item.key,
        title: item.title,
        description: item.description,
        unlocked_at: nowIso,
      });
      const pref = normalizeUserPreferences(memberId, db.preferences[memberId]);
      if (pref.notify_achievements) {
        db.notifications.unshift({
          id: makeUuidId('ntf'),
          member_id: memberId,
          type: 'achievement',
          title: 'Achievement Unlocked',
          message: `You unlocked the "${item.title}" badge!`,
          is_read: false,
          created_at: nowIso,
        });
      }
    }
  }
}

function shouldNotifyMember(
  db: SeedDataset,
  memberId: string,
  kind: 'booking' | 'cancellation' | 'reward' | 'rating',
): boolean {
  const pref = normalizeUserPreferences(memberId, db.preferences[memberId]);
  if (kind === 'booking') return pref.notify_bookings;
  if (kind === 'cancellation') return pref.notify_cancellations;
  if (kind === 'reward' || kind === 'rating') return pref.notify_bookings;
  return true;
}

function buildAnalytics(
  memberId: string,
  bookings: Booking[],
  ledger: CreditLedgerEntry[],
  offers: Array<{ id: string; category: SkillCategory }>,
): MemberAnalytics {
  const completedTaught = bookings.filter((b) => b.mentor_id === memberId && b.status === 'Completed');
  const completedLearned = bookings.filter((b) => b.learner_id === memberId && b.status === 'Completed');

  const teachingMinutes = completedTaught.reduce((sum, b) => sum + b.duration_minutes, 0);
  const learningMinutes = completedLearned.reduce((sum, b) => sum + b.duration_minutes, 0);

  const memberLedger = ledger.filter((t) => t.member_id === memberId);
  const creditsEarned = memberLedger
    .filter((t) => t.type === 'Teaching reward')
    .reduce((sum, t) => sum + t.amount, 0);
  const creditsSpent = memberLedger
    .filter((t) => t.type === 'Booking deduction')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const creditsRefunded = memberLedger
    .filter((t) => t.type === 'Cancellation refund')
    .reduce((sum, t) => sum + t.amount, 0);

  // Build last 4 months activity buckets
  const now = new Date();
  const monthlyMap = new Map<string, { month: string; teaching: number; learning: number; credits_earned: number; credits_spent: number }>();
  for (let i = 3; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    monthlyMap.set(key, { month: label, teaching: 0, learning: 0, credits_earned: 0, credits_spent: 0 });
  }

  for (const b of completedTaught) {
    const d = new Date(b.start_time);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = monthlyMap.get(key);
    if (bucket) {
      bucket.teaching += 1;
      bucket.credits_earned += b.credit_cost;
    }
  }

  for (const b of completedLearned) {
    const d = new Date(b.start_time);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = monthlyMap.get(key);
    if (bucket) {
      bucket.learning += 1;
      bucket.credits_spent += b.credit_cost;
    }
  }

  const catCounts = new Map<string, number>();
  for (const b of [...completedTaught, ...completedLearned]) {
    const off = offers.find((o) => o.id === b.offer_id);
    const cat = off?.category ?? 'Other';
    catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
  }

  return {
    total_completed_sessions: completedTaught.length + completedLearned.length,
    teaching_sessions: completedTaught.length,
    learning_sessions: completedLearned.length,
    teaching_hours: Number((teachingMinutes / 60).toFixed(1)),
    learning_hours: Number((learningMinutes / 60).toFixed(1)),
    credits_earned: creditsEarned,
    credits_spent: creditsSpent,
    credits_refunded: creditsRefunded,
    monthly_activity: Array.from(monthlyMap.values()),
    category_breakdown: Array.from(catCounts.entries()).map(([category, sessions]) => ({
      category,
      sessions,
    })),
  };
}

function buildLeaderboard(
  members: Member[],
  bookings: Booking[],
  ratings: Array<{ mentor_id: string; score: number }>,
): LeaderboardEntry[] {
  const entries = members.map((m) => {
    const completed = bookings.filter((b) => b.mentor_id === m.id && b.status === 'Completed');
    const mentorRatings = ratings.filter((r) => r.mentor_id === m.id);
    const avg =
      mentorRatings.length > 0
        ? Number((mentorRatings.reduce((s, r) => s + r.score, 0) / mentorRatings.length).toFixed(2))
        : 0;
    const hours = Number(
      (completed.reduce((s, b) => s + b.duration_minutes, 0) / 60).toFixed(1),
    );
    return {
      member_id: m.id,
      name: m.name,
      avatar_url: m.avatar_url,
      bio: m.bio,
      completed_sessions: completed.length,
      avg_rating: avg,
      review_count: mentorRatings.length,
      teaching_hours: hours,
      rank: 0,
    };
  });

  entries.sort((a, b) => {
    if (b.completed_sessions !== a.completed_sessions) {
      return b.completed_sessions - a.completed_sessions;
    }
    if (b.avg_rating !== a.avg_rating) {
      return b.avg_rating - a.avg_rating;
    }
    return b.teaching_hours - a.teaching_hours;
  });

  return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
}

function matchesAvailabilitySlot(startIso: string, preferred: AvailabilityWindow[]): boolean {
  if (preferred.length === 0) return false;
  const d = new Date(startIso);
  const day = d.getDay();
  const hour = d.getHours();
  const isWeekend = day === 0 || day === 6;
  if (isWeekend) return preferred.includes('Weekends');
  if (hour < 12) return preferred.includes('Weekday Mornings');
  if (hour < 17) return preferred.includes('Weekday Afternoons');
  return preferred.includes('Weekday Evenings');
}

function buildRecommendations(
  currentMember: Member,
  enrichedOffers: SkillOffer[],
  bookings: Booking[],
  leaderboard: LeaderboardEntry[],
  preferences?: UserPreferences,
): RecommendationItem[] {
  const pastBookedCategories = new Set<string>();
  for (const b of bookings) {
    if (b.learner_id === currentMember.id) {
      const offer = enrichedOffers.find((o) => o.id === b.offer_id);
      if (offer) pastBookedCategories.add(offer.category);
    }
  }

  const interestsLower = new Set(currentMember.learning_interests.map((i) => i.toLowerCase()));
  const prefCategories = new Set(preferences?.preferred_categories ?? []);
  const prefAvail = preferences?.preferred_availability ?? [];
  const favSet = new Set(preferences?.favorite_offer_ids ?? []);
  const mentorRatingMap = new Map(leaderboard.map((l) => [l.member_id, l.avg_rating]));

  const candidates = enrichedOffers
    .filter((o) => o.mentor_id !== currentMember.id && o.available_slots_count > 0)
    .map((offer) => {
      let score = 0;
      const reasons: string[] = [];

      if (prefCategories.has(offer.category)) {
        score += 45;
        reasons.push(`Matches your ${offer.category} learning preference`);
      } else if (interestsLower.has(offer.category.toLowerCase())) {
        score += 35;
        reasons.push(`Matches your interest in ${offer.category}`);
      }
      if (pastBookedCategories.has(offer.category)) {
        score += 35;
        reasons.push(`Follows your ${offer.category} bookings`);
      }
      if (favSet.has(offer.id)) {
        score += 18;
        reasons.push('Saved in your favourites');
      }
      if (
        prefAvail.length > 0 &&
        offer.slots.some((s) => s.is_available && matchesAvailabilitySlot(s.start_time, prefAvail))
      ) {
        score += 15;
        reasons.push('Fits your preferred schedule');
      }
      if (offer.credit_cost <= currentMember.balance) {
        score += 20;
      } else {
        score -= 50;
      }
      const mRating = offer.avg_rating > 0 ? offer.avg_rating : (mentorRatingMap.get(offer.mentor_id) ?? 0);
      score += mRating * 6;
      if (mRating >= 4.5) {
        reasons.push(`Top rated (${mRating.toFixed(1)}★)`);
      }
      if (reasons.length === 0) {
        reasons.push(
          offer.credit_cost <= currentMember.balance
            ? `Fits your ${currentMember.balance}-credit balance`
            : 'Popular peer workshop',
        );
      }
      return {
        offer,
        reason: reasons.slice(0, 2).join(' · '),
        score,
      };
    });

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 4);
}

// ============================================================================
// Unified Data Store Operations (Supabase PostgreSQL OR Local Atomic Store)
// ============================================================================

async function ensureSupabaseSeeded(sb: SupabaseClient): Promise<void> {
  const { count, error } = await sb
    .from('members')
    .select('id', { count: 'exact', head: true });
  if (error) {
    throw new AppError(`Supabase connection failed: ${error.message}`, 500);
  }
  if ((count ?? 0) === 0) {
    await seedSupabaseTables(sb);
  }
}

async function seedSupabaseTables(sb: SupabaseClient): Promise<void> {
  const seed = buildSeedDataset();

  // Clear existing data in FK-safe order
  await sb.from('reviews').delete().neq('id', '');
  await sb.from('ratings').delete().neq('id', '');
  await sb.from('credit_ledger').delete().neq('id', '');
  await sb.from('notifications').delete().neq('id', '');
  await sb.from('achievements').delete().neq('id', '');
  await sb.from('user_preferences').delete().neq('member_id', '');
  await sb.from('bookings').delete().neq('id', '');
  await sb.from('time_slots').delete().neq('id', '');
  await sb.from('skill_offers').delete().neq('id', '');
  await sb.from('members').delete().neq('id', '');

  const { error: mErr } = await sb.from('members').insert(seed.members);
  if (mErr) throw new AppError(`Failed seeding members: ${mErr.message}`, 500);

  const { error: oErr } = await sb.from('skill_offers').insert(seed.offers);
  if (oErr) throw new AppError(`Failed seeding offers: ${oErr.message}`, 500);

  const { error: sErr } = await sb.from('time_slots').insert(seed.slots);
  if (sErr) throw new AppError(`Failed seeding slots: ${sErr.message}`, 500);

  const { error: bErr } = await sb.from('bookings').insert(seed.bookings);
  if (bErr) throw new AppError(`Failed seeding bookings: ${bErr.message}`, 500);

  const { error: lErr } = await sb.from('credit_ledger').insert(seed.ledger);
  if (lErr) throw new AppError(`Failed seeding ledger: ${lErr.message}`, 500);

  const { error: rErr } = await sb.from('ratings').insert(seed.ratings);
  if (rErr) throw new AppError(`Failed seeding ratings: ${rErr.message}`, 500);

  const { error: revErr } = await sb.from('reviews').insert(seed.reviews);
  if (revErr) throw new AppError(`Failed seeding reviews: ${revErr.message}`, 500);

  const { error: nErr } = await sb.from('notifications').insert(seed.notifications);
  if (nErr) throw new AppError(`Failed seeding notifications: ${nErr.message}`, 500);

  const { error: aErr } = await sb.from('achievements').insert(seed.achievements);
  if (aErr) throw new AppError(`Failed seeding achievements: ${aErr.message}`, 500);

  const prefsRows = Object.entries(seed.preferences).map(([member_id, pref]) =>
    normalizeUserPreferences(member_id, pref),
  );
  const { error: pErr } = await sb.from('user_preferences').insert(prefsRows);
  if (pErr) throw new AppError(`Failed seeding preferences: ${pErr.message}`, 500);
}

function assembleWorkspacePayload(
  raw: {
    members: StoredMember[];
    offers: SeedDataset['offers'];
    slots: TimeSlot[];
    bookings: Booking[];
    ledger: CreditLedgerEntry[];
    ratings: SeedDataset['ratings'];
    reviews: Review[];
    notifications: NotificationItem[];
    achievements: Achievement[];
    preferences: Record<string, UserPreferences | ThemeMode>;
  },
  requestedMemberId: string,
  backendMode: 'supabase' | 'local-persistent',
  authContext: AuthContext | null = null,
): WorkspacePayload {
  const now = new Date();

  const rawRequestedMember =
    raw.members.find((m) => m.id === requestedMemberId) ??
    raw.members.find((m) => m.is_demo !== false) ??
    raw.members[0];

  assertMemberAccess(rawRequestedMember, authContext);

  const normalizedPrefMap = new Map<string, UserPreferences>();
  for (const m of raw.members) {
    normalizedPrefMap.set(m.id, normalizeUserPreferences(m.id, raw.preferences[m.id]));
  }

  // Expose only public demo members + the authenticated viewer's own profile (never leak private accounts or emails)
  const visibleMembers: Member[] = raw.members
    .filter((m) => m.is_demo !== false || m.id === rawRequestedMember.id)
    .map((m) => {
      const isSelf = m.id === rawRequestedMember.id;
      const pref = normalizedPrefMap.get(m.id);
      const hideRoll = !isSelf && pref && (!pref.show_roll_number || pref.profile_visibility === 'private');
      return {
        id: m.id,
        name: m.name,
        email: isSelf ? (m.email ?? null) : null,
        is_demo: m.is_demo !== false && !m.auth_user_id,
        department: m.department ?? 'Computer Science',
        year_of_study: m.year_of_study ?? 'Undergraduate',
        bio: m.bio,
        avatar_url: m.avatar_url,
        teaching_skills: m.teaching_skills,
        learning_interests: m.learning_interests,
        roll_number: hideRoll ? 'Hidden' : m.roll_number,
        balance: computeBalanceFromLedger(m.id, raw.ledger),
        created_at: m.created_at,
      };
    });

  const currentMember = visibleMembers.find((m) => m.id === rawRequestedMember.id) ?? visibleMembers[0];
  const currentPreferences = normalizedPrefMap.get(currentMember.id) ?? createDefaultPreferences(currentMember.id);

  // Use full raw member map for offer/review display metadata
  const allMembersWithBalance: Member[] = raw.members.map((m) => ({
    id: m.id,
    name: m.name,
    is_demo: m.is_demo !== false && !m.auth_user_id,
    department: m.department ?? 'Computer Science',
    year_of_study: m.year_of_study ?? 'Undergraduate',
    bio: m.bio,
    avatar_url: m.avatar_url,
    teaching_skills: m.teaching_skills,
    learning_interests: m.learning_interests,
    roll_number: m.roll_number,
    balance: computeBalanceFromLedger(m.id, raw.ledger),
    created_at: m.created_at,
  }));

  const memberMap = new Map(allMembersWithBalance.map((m) => [m.id, m]));
  const ratingMap = new Map(raw.ratings.map((r) => [r.booking_id, r.score]));
  const reviewCommentMap = new Map(raw.reviews.map((r) => [r.booking_id, r.comment]));

  const enrichedOffers: SkillOffer[] = raw.offers.map((o) => {
    const mentor = memberMap.get(o.mentor_id);
    const offerSlots = raw.slots
      .filter((s) => s.offer_id === o.id)
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    const availableCount = offerSlots.filter(
      (s) => s.is_available && new Date(s.start_time).getTime() > now.getTime(),
    ).length;

    return {
      ...o,
      avg_rating: Number(o.avg_rating),
      mentor_name: mentor?.name ?? 'Peer Mentor',
      mentor_avatar: mentor?.avatar_url ?? '',
      mentor_bio: mentor?.bio ?? '',
      slots: offerSlots,
      available_slots_count: availableCount,
    };
  });

  const offerMap = new Map(enrichedOffers.map((o) => [o.id, o]));

  const enrichedBookings: Booking[] = raw.bookings
    .filter((b) => b.learner_id === currentMember.id || b.mentor_id === currentMember.id)
    .map((b) => {
      const learner = memberMap.get(b.learner_id);
      const mentor = memberMap.get(b.mentor_id);
      const offer = offerMap.get(b.offer_id);
      return {
        ...b,
        learner_name: learner?.name ?? 'Student',
        learner_avatar: learner?.avatar_url ?? '',
        mentor_name: mentor?.name ?? 'Mentor',
        mentor_avatar: mentor?.avatar_url ?? '',
        category: offer?.category,
        rating_score: ratingMap.get(b.id) ?? null,
        review_comment: reviewCommentMap.get(b.id) ?? null,
      };
    })
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  const memberLedger = raw.ledger
    .filter((tx) => tx.member_id === currentMember.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const enrichedReviews: Review[] = raw.reviews
    .map((r) => ({
      ...r,
      learner_avatar: memberMap.get(r.learner_id)?.avatar_url ?? '',
    }))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const memberNotifications = raw.notifications
    .filter((n) => n.member_id === currentMember.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const memberAchievements = raw.achievements
    .filter((a) => a.member_id === currentMember.id)
    .sort((a, b) => new Date(a.unlocked_at).getTime() - new Date(b.unlocked_at).getTime());

  const leaderboard = buildLeaderboard(allMembersWithBalance, raw.bookings, raw.ratings);
  const analytics = buildAnalytics(currentMember.id, raw.bookings, raw.ledger, raw.offers);
  const recommendations = buildRecommendations(
    currentMember,
    enrichedOffers,
    raw.bookings,
    leaderboard,
    currentPreferences,
  );

  return {
    backendMode,
    realtimeEnabled: isRealtimeConfigured(),
    supabaseAuthConfigured: isSupabaseAuthConfigured(),
    serverTime: now.toISOString(),
    members: visibleMembers,
    currentMember,
    offers: enrichedOffers,
    bookings: enrichedBookings,
    ledger: memberLedger,
    reviews: enrichedReviews,
    notifications: memberNotifications,
    achievements: memberAchievements,
    leaderboard,
    analytics,
    recommendations,
    theme: currentPreferences.theme,
    preferences: currentPreferences,
  };
}

export async function getWorkspace(
  memberId: string,
  authContext: AuthContext | null = null,
): Promise<WorkspacePayload> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await ensureSupabaseSeeded(sb);
    const [
      membersRes,
      offersRes,
      slotsRes,
      bookingsRes,
      ledgerRes,
      ratingsRes,
      reviewsRes,
      notifRes,
      achRes,
      prefsRes,
    ] = await Promise.all([
      sb.from('members').select('*').order('created_at', { ascending: true }),
      sb.from('skill_offers').select('*').order('created_at', { ascending: false }),
      sb.from('time_slots').select('*').order('start_time', { ascending: true }),
      sb.from('bookings').select('*').order('start_time', { ascending: true }),
      sb.from('credit_ledger').select('*').order('created_at', { ascending: false }),
      sb.from('ratings').select('*'),
      sb.from('reviews').select('*').order('created_at', { ascending: false }),
      sb.from('notifications').select('*').order('created_at', { ascending: false }),
      sb.from('achievements').select('*'),
      sb.from('user_preferences').select('*'),
    ]);

    const firstError = [
      membersRes.error,
      offersRes.error,
      slotsRes.error,
      bookingsRes.error,
      ledgerRes.error,
      ratingsRes.error,
      reviewsRes.error,
      notifRes.error,
      achRes.error,
      prefsRes.error,
    ].find(Boolean);

    if (firstError) {
      throw new AppError(`Database query failed: ${firstError.message}`, 500);
    }

    const prefMap: Record<string, UserPreferences> = {};
    for (const p of prefsRes.data ?? []) {
      prefMap[p.member_id] = normalizeUserPreferences(p.member_id, p as Partial<UserPreferences>);
    }

    return assembleWorkspacePayload(
      {
        members: membersRes.data ?? [],
        offers: offersRes.data ?? [],
        slots: slotsRes.data ?? [],
        bookings: bookingsRes.data ?? [],
        ledger: ledgerRes.data ?? [],
        ratings: ratingsRes.data ?? [],
        reviews: reviewsRes.data ?? [],
        notifications: notifRes.data ?? [],
        achievements: achRes.data ?? [],
        preferences: prefMap,
      },
      memberId,
      'supabase',
      authContext,
    );
  }

  return withLock(async () => {
    const db = readLocalDb();
    return assembleWorkspacePayload(db, memberId, 'local-persistent', authContext);
  });
}

export async function bookSession(
  learnerId: string,
  offerId: string,
  slotId: string,
  authContext: AuthContext | null = null,
): Promise<{ bookingId: string; balance: number }> {
  if (!learnerId || !offerId || !slotId) {
    throw new AppError('Missing learner, offer, or time slot identifier.', 400);
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, learnerId, authContext);
    const { data, error } = await sb.rpc('ss_book_session', {
      p_learner_id: learnerId,
      p_offer_id: offerId,
      p_slot_id: slotId,
    });
    if (error) {
      throw new AppError(error.message, 400);
    }
    return {
      bookingId: data.booking_id,
      balance: data.balance,
    };
  }

  return withLock(async () => {
    const db = readLocalDb();
    const now = new Date();
    const nowIso = now.toISOString();

    const learner = db.members.find((m) => m.id === learnerId);
    assertMemberAccess(learner, authContext);
    if (!learner) throw new AppError('Learner profile not found.', 404);

    const offer = db.offers.find((o) => o.id === offerId);
    if (!offer) throw new AppError('Skill offer not found.', 404);

    // Validation 5: Self-booking
    if (offer.mentor_id === learnerId) {
      throw new AppError('You cannot book your own skill offer.', 400);
    }

    const slot = db.slots.find((s) => s.id === slotId && s.offer_id === offerId);
    if (!slot) throw new AppError('Selected time slot was not found for this skill.', 404);

    // Validation 2: Slot unavailable or in the past
    if (!slot.is_available || new Date(slot.start_time).getTime() <= now.getTime()) {
      throw new AppError('This time slot is no longer available or has already passed.', 400);
    }

    // Validation 3: Maximum 3 active Booked sessions
    const activeBooked = db.bookings.filter(
      (b) => b.learner_id === learnerId && b.status === 'Booked',
    );
    if (activeBooked.length >= 3) {
      throw new AppError(
        'Maximum booking limit reached: you can have at most 3 active Booked sessions.',
        400,
      );
    }

    // Validation 4: Exact start/end time overlap check across learner's active bookings (both as learner or mentor)
    const slotStart = new Date(slot.start_time).getTime();
    const slotEnd = new Date(slot.end_time).getTime();
    const hasOverlap = db.bookings.some((b) => {
      if (b.status !== 'Booked') return false;
      if (b.learner_id !== learnerId && b.mentor_id !== learnerId) return false;
      const bStart = new Date(b.start_time).getTime();
      const bEnd = new Date(b.end_time).getTime();
      return bStart < slotEnd && bEnd > slotStart;
    });
    if (hasOverlap) {
      throw new AppError(
        'Time overlap detected: you already have another active session during this time window.',
        400,
      );
    }

    // Validation 1: Insufficient credits
    const balance = computeBalanceFromLedger(learnerId, db.ledger);
    if (balance < offer.credit_cost) {
      throw new AppError(
        `Insufficient credits: this session costs ${offer.credit_cost} credits, but your balance is ${balance}.`,
        400,
      );
    }

    // Clean up any old cancelled booking referencing the reopened slot
    db.bookings = db.bookings.filter((b) => !(b.slot_id === slot.id && b.status === 'Cancelled'));

    const bookingId = makeShortId('BK');
    const ledgerId = makeShortId('TX');

    db.bookings.push({
      id: bookingId,
      offer_id: offer.id,
      slot_id: slot.id,
      learner_id: learnerId,
      mentor_id: offer.mentor_id,
      skill_title: offer.title,
      credit_cost: offer.credit_cost,
      duration_minutes: offer.duration_minutes,
      start_time: slot.start_time,
      end_time: slot.end_time,
      status: 'Booked',
      created_at: nowIso,
      cancelled_at: null,
      completed_at: null,
      refund_amount: null,
    });

    slot.is_available = false;

    db.ledger.unshift({
      id: ledgerId,
      member_id: learnerId,
      booking_id: bookingId,
      type: 'Booking deduction',
      amount: -offer.credit_cost,
      description: `Booked session: ${offer.title}`,
      created_at: nowIso,
    });

    if (shouldNotifyMember(db, learnerId, 'booking')) {
      db.notifications.unshift({
        id: makeUuidId('ntf'),
        member_id: learnerId,
        type: 'booking',
        title: 'Session Booked',
        message: `Confirmed "${offer.title}" (${bookingId}) for ${offer.credit_cost} credits.`,
        is_read: false,
        created_at: nowIso,
      });
    }
    if (shouldNotifyMember(db, offer.mentor_id, 'booking')) {
      db.notifications.unshift({
        id: makeUuidId('ntf'),
        member_id: offer.mentor_id,
        type: 'booking',
        title: 'New Learner Booking',
        message: `${learner.name} booked your "${offer.title}" session (${bookingId}).`,
        is_read: false,
        created_at: nowIso,
      });
    }

    writeLocalDb(db);
    return {
      bookingId,
      balance: computeBalanceFromLedger(learnerId, db.ledger),
    };
  });
}

export async function cancelBooking(
  bookingId: string,
  memberId: string,
  authContext: AuthContext | null = null,
): Promise<{ bookingId: string; refundAmount: number; balance: number }> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, memberId, authContext);
    const { data, error } = await sb.rpc('ss_cancel_booking', {
      p_booking_id: bookingId,
      p_member_id: memberId,
    });
    if (error) {
      throw new AppError(error.message, 400);
    }
    return {
      bookingId: data.booking_id,
      refundAmount: data.refund_amount,
      balance: data.balance,
    };
  }

  return withLock(async () => {
    const db = readLocalDb();
    const now = new Date();
    const nowIso = now.toISOString();

    const member = db.members.find((m) => m.id === memberId);
    assertMemberAccess(member, authContext);

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new AppError('Booking not found.', 404);
    if (booking.learner_id !== memberId) {
      throw new AppError('Only the learner who booked this session can cancel it.', 403);
    }
    if (booking.status !== 'Booked') {
      throw new AppError('Only active Booked sessions can be cancelled.', 400);
    }

    const msBeforeStart = new Date(booking.start_time).getTime() - now.getTime();
    const twoHoursMs = 2 * 60 * 60 * 1000;
    const refund =
      msBeforeStart >= twoHoursMs
        ? booking.credit_cost
        : Math.floor(booking.credit_cost * 0.5);

    booking.status = 'Cancelled';
    booking.cancelled_at = nowIso;
    booking.refund_amount = refund;

    const slot = db.slots.find((s) => s.id === booking.slot_id);
    if (slot) {
      slot.is_available = true;
    }

    if (refund > 0) {
      db.ledger.unshift({
        id: makeShortId('TX'),
        member_id: memberId,
        booking_id: bookingId,
        type: 'Cancellation refund',
        amount: refund,
        description: `Refund for cancelled session: ${booking.skill_title}`,
        created_at: nowIso,
      });
    }

    if (shouldNotifyMember(db, memberId, 'cancellation')) {
      db.notifications.unshift({
        id: makeUuidId('ntf'),
        member_id: memberId,
        type: 'cancellation',
        title: 'Session Cancelled',
        message: `Cancelled "${booking.skill_title}" (${bookingId}). Refunded ${refund} credit${refund === 1 ? '' : 's'}.`,
        is_read: false,
        created_at: nowIso,
      });
    }
    if (shouldNotifyMember(db, booking.mentor_id, 'cancellation')) {
      db.notifications.unshift({
        id: makeUuidId('ntf'),
        member_id: booking.mentor_id,
        type: 'cancellation',
        title: 'Session Slot Reopened',
        message: `Booking ${bookingId} for "${booking.skill_title}" was cancelled; time slot reopened.`,
        is_read: false,
        created_at: nowIso,
      });
    }

    writeLocalDb(db);
    return {
      bookingId,
      refundAmount: refund,
      balance: computeBalanceFromLedger(memberId, db.ledger),
    };
  });
}

export async function completeSession(
  bookingId: string,
  mentorId: string,
  authContext: AuthContext | null = null,
): Promise<{ bookingId: string; creditsEarned: number; balance: number }> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, mentorId, authContext);
    const { data, error } = await sb.rpc('ss_complete_session', {
      p_booking_id: bookingId,
      p_mentor_id: mentorId,
    });
    if (error) {
      throw new AppError(error.message, 400);
    }
    return {
      bookingId: data.booking_id,
      creditsEarned: data.credits_earned,
      balance: data.balance,
    };
  }

  return withLock(async () => {
    const db = readLocalDb();
    const now = new Date();
    const nowIso = now.toISOString();

    const mentor = db.members.find((m) => m.id === mentorId);
    assertMemberAccess(mentor, authContext);

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new AppError('Booking not found.', 404);
    if (booking.mentor_id !== mentorId) {
      throw new AppError('Only the session mentor can mark this session as completed.', 403);
    }
    if (booking.status !== 'Booked') {
      throw new AppError('Only Booked sessions can be marked as completed.', 400);
    }
    if (new Date(booking.start_time).getTime() > now.getTime()) {
      throw new AppError('Cannot complete a session before its scheduled start time.', 400);
    }

    booking.status = 'Completed';
    booking.completed_at = nowIso;

    db.ledger.unshift({
      id: makeShortId('TX'),
      member_id: mentorId,
      booking_id: bookingId,
      type: 'Teaching reward',
      amount: booking.credit_cost,
      description: `Teaching reward: ${booking.skill_title}`,
      created_at: nowIso,
    });

    syncAchievementsInMemory(db, mentorId, nowIso);
    syncAchievementsInMemory(db, booking.learner_id, nowIso);

    db.notifications.unshift(
      {
        id: makeUuidId('ntf'),
        member_id: mentorId,
        type: 'reward',
        title: 'Credits Earned',
        message: `Completed "${booking.skill_title}" (${bookingId}). Earned +${booking.credit_cost} credits!`,
        is_read: false,
        created_at: nowIso,
      },
      {
        id: makeUuidId('ntf'),
        member_id: booking.learner_id,
        type: 'completed',
        title: 'Session Completed',
        message: `Your session "${booking.skill_title}" is marked completed. Leave a rating in My Sessions!`,
        is_read: false,
        created_at: nowIso,
      },
    );

    writeLocalDb(db);
    return {
      bookingId,
      creditsEarned: booking.credit_cost,
      balance: computeBalanceFromLedger(mentorId, db.ledger),
    };
  });
}

export async function submitRating(
  bookingId: string,
  learnerId: string,
  score: number,
  comment: string,
  authContext: AuthContext | null = null,
): Promise<{ avgRating: number; reviewCount: number }> {
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    throw new AppError('Rating score must be an integer between 1 and 5.', 400);
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, learnerId, authContext);
    const { data, error } = await sb.rpc('ss_submit_rating', {
      p_booking_id: bookingId,
      p_learner_id: learnerId,
      p_score: score,
      p_comment: comment ?? '',
    });
    if (error) {
      throw new AppError(error.message, 400);
    }
    return {
      avgRating: Number(data.avg_rating),
      reviewCount: Number(data.review_count),
    };
  }

  return withLock(async () => {
    const db = readLocalDb();
    const nowIso = new Date().toISOString();

    const learner = db.members.find((m) => m.id === learnerId);
    assertMemberAccess(learner, authContext);

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new AppError('Booking not found.', 404);
    if (booking.learner_id !== learnerId) {
      throw new AppError('Only the learner can rate this session.', 403);
    }
    if (booking.status !== 'Completed') {
      throw new AppError('Only completed sessions can be rated.', 400);
    }
    if (db.ratings.some((r) => r.booking_id === bookingId)) {
      throw new AppError('This session has already been rated.', 400);
    }

    const ratingId = makeUuidId('rat');
    const reviewId = makeUuidId('rev');

    db.ratings.push({
      id: ratingId,
      booking_id: bookingId,
      offer_id: booking.offer_id,
      mentor_id: booking.mentor_id,
      learner_id: learnerId,
      score,
      created_at: nowIso,
    });

    db.reviews.unshift({
      id: reviewId,
      rating_id: ratingId,
      booking_id: bookingId,
      offer_id: booking.offer_id,
      mentor_id: booking.mentor_id,
      learner_id: learnerId,
      learner_name: learner?.name ?? 'Student',
      comment: (comment ?? '').trim(),
      score,
      created_at: nowIso,
    });

    const offerRatings = db.ratings.filter((r) => r.offer_id === booking.offer_id);
    const avgRating = Number(
      (offerRatings.reduce((s, r) => s + r.score, 0) / offerRatings.length).toFixed(2),
    );
    const offer = db.offers.find((o) => o.id === booking.offer_id);
    if (offer) {
      offer.avg_rating = avgRating;
      offer.review_count = offerRatings.length;
    }

    syncAchievementsInMemory(db, booking.mentor_id, nowIso);

    db.notifications.unshift({
      id: makeUuidId('ntf'),
      member_id: booking.mentor_id,
      type: 'rating',
      title: 'New Session Rating',
      message: `${learner?.name ?? 'A peer'} rated "${booking.skill_title}" ${score}/5 stars.`,
      is_read: false,
      created_at: nowIso,
    });

    writeLocalDb(db);
    return { avgRating, reviewCount: offerRatings.length };
  });
}

export async function createSkillOffer(
  input: {
    mentorId: string;
    title: string;
    description: string;
    category: SkillCategory;
    difficulty: DifficultyLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: string[];
  },
  authContext: AuthContext | null = null,
): Promise<{ offerId: string }> {
  const title = (input.title ?? '').trim();
  const description = (input.description ?? '').trim();
  if (title.length < 3) {
    throw new AppError('Skill title must be at least 3 characters.', 400);
  }
  if (description.length < 10) {
    throw new AppError('Description must be at least 10 characters.', 400);
  }
  if (!VALID_CATEGORIES.includes(input.category)) {
    throw new AppError('Invalid skill category selected.', 400);
  }
  if (!VALID_DIFFICULTIES.includes(input.difficulty)) {
    throw new AppError('Invalid difficulty level selected.', 400);
  }
  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    throw new AppError('Duration must be 30 or 60 minutes.', 400);
  }
  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    throw new AppError('Credit cost must be an integer between 1 and 5.', 400);
  }
  if (!Array.isArray(input.slotStartTimes) || input.slotStartTimes.length === 0) {
    throw new AppError('Please provide at least one future time slot.', 400);
  }

  const now = new Date();
  const parsedSlots = input.slotStartTimes.map((raw) => {
    const start = new Date(raw);
    if (Number.isNaN(start.getTime())) {
      throw new AppError('One of the provided slot dates is invalid.', 400);
    }
    if (start.getTime() <= now.getTime() + 60 * 1000) {
      throw new AppError('All offered time slots must be in the future.', 400);
    }
    const end = new Date(start.getTime() + input.durationMinutes * 60 * 1000);
    return {
      start_time: start.toISOString(),
      end_time: end.toISOString(),
    };
  });

  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, input.mentorId, authContext);

    const offerId = makeShortId('OFF');
    const { error: offErr } = await sb.from('skill_offers').insert({
      id: offerId,
      mentor_id: input.mentorId,
      title,
      description,
      category: input.category,
      difficulty: input.difficulty,
      duration_minutes: input.durationMinutes,
      credit_cost: input.creditCost,
      avg_rating: 0,
      review_count: 0,
    });
    if (offErr) throw new AppError(`Failed creating skill offer: ${offErr.message}`, 400);

    const slotRows = parsedSlots.map((s) => ({
      id: makeUuidId('slot'),
      offer_id: offerId,
      start_time: s.start_time,
      end_time: s.end_time,
      is_available: true,
    }));
    const { error: slotErr } = await sb.from('time_slots').insert(slotRows);
    if (slotErr) throw new AppError(`Failed creating time slots: ${slotErr.message}`, 400);

    return { offerId };
  }

  return withLock(async () => {
    const db = readLocalDb();
    const mentor = db.members.find((m) => m.id === input.mentorId);
    assertMemberAccess(mentor, authContext);
    if (!mentor) throw new AppError('Invalid mentor ID.', 400);

    const offerId = makeShortId('OFF');
    const nowIso = now.toISOString();
    db.offers.unshift({
      id: offerId,
      mentor_id: input.mentorId,
      title,
      description,
      category: input.category,
      difficulty: input.difficulty,
      duration_minutes: input.durationMinutes,
      credit_cost: input.creditCost,
      avg_rating: 0,
      review_count: 0,
      created_at: nowIso,
    });

    for (const s of parsedSlots) {
      db.slots.push({
        id: makeUuidId('slot'),
        offer_id: offerId,
        start_time: s.start_time,
        end_time: s.end_time,
        is_available: true,
      });
    }

    if (!mentor.teaching_skills.includes(title)) {
      mentor.teaching_skills.push(title);
    }

    db.notifications.unshift({
      id: makeUuidId('ntf'),
      member_id: input.mentorId,
      type: 'offer',
      title: 'Skill Offer Published',
      message: `Your "${title}" workshop is now live in the Skill Marketplace.`,
      is_read: false,
      created_at: nowIso,
    });

    writeLocalDb(db);
    return { offerId };
  });
}

export async function syncAuthenticatedMember(
  authContext: AuthContext,
  input?: {
    name?: string;
    studentId?: string;
    department?: string;
    yearOfStudy?: string;
  },
): Promise<{ memberId: string }> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    throw new AppError(
      'Supabase database credentials are not configured on the server. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable persistent user accounts.',
      503,
    );
  }

  await ensureSupabaseSeeded(sb);

  const { data: existing, error: lookupErr } = await sb
    .from('members')
    .select('*')
    .eq('auth_user_id', authContext.authUserId)
    .maybeSingle();

  if (lookupErr) {
    throw new AppError(`Account lookup failed: ${lookupErr.message}`, 500);
  }

  if (existing) {
    return { memberId: existing.id };
  }

  const displayName = (input?.name || authContext.name || authContext.email.split('@')[0] || 'Student').trim();
  const studentRoll = (input?.studentId || authContext.studentId || 'STU2026').trim();
  const department = (input?.department || 'Computer Science').trim();
  const yearOfStudy = (input?.yearOfStudy || 'Undergraduate').trim();
  const newMemberId = `mem-u-${crypto.randomBytes(4).toString('hex')}`;

  const { error: insertErr } = await sb.from('members').insert({
    id: newMemberId,
    auth_user_id: authContext.authUserId,
    email: authContext.email,
    is_demo: false,
    name: displayName.slice(0, 80),
    department: department.slice(0, 80),
    year_of_study: yearOfStudy.slice(0, 60),
    bio: 'Peer learner & mentor on SkillSwap.',
    avatar_url: '/src/assets/images/avatar_rahul_sharma_1797238239566.jpg',
    teaching_skills: [],
    learning_interests: ['Programming', 'Design'],
    roll_number: studentRoll.slice(0, 32),
  });

  if (insertErr) {
    throw new AppError(`Failed creating student member profile: ${insertErr.message}`, 400);
  }

  const defaultPrefs = normalizeUserPreferences(newMemberId, {
    preferred_categories: ['Programming', 'Design'],
  });
  await sb.from('user_preferences').upsert(defaultPrefs);

  await sb.from('notifications').insert({
    id: makeUuidId('ntf'),
    member_id: newMemberId,
    type: 'welcome',
    title: 'Welcome to SkillSwap',
    message: 'Your account is active with 10 starting time credits. Explore workshops or customize your learning preferences in Settings!',
    is_read: false,
  });

  return { memberId: newMemberId };
}

export async function updateMemberProfile(
  memberId: string,
  updates: {
    name?: string;
    bio?: string;
    avatar_url?: string;
    roll_number?: string;
    department?: string;
    year_of_study?: string;
    teaching_skills?: string[];
    learning_interests?: string[];
  },
  authContext: AuthContext | null = null,
): Promise<void> {
  const name = updates.name !== undefined ? updates.name.trim() : undefined;
  if (name !== undefined && name.length < 2) {
    throw new AppError('Display name must be at least 2 characters.', 400);
  }
  const bio = updates.bio !== undefined ? updates.bio.trim() : undefined;
  const avatarUrl = updates.avatar_url !== undefined ? updates.avatar_url.trim() : undefined;
  if (avatarUrl !== undefined && !isValidAvatarUrl(avatarUrl)) {
    throw new AppError('Avatar URL must use http(s) or a built-in portrait asset.', 400);
  }
  const rollNumber = updates.roll_number !== undefined ? updates.roll_number.trim() : undefined;
  if (rollNumber !== undefined && rollNumber.length < 2) {
    throw new AppError('Student ID / Roll Number cannot be empty.', 400);
  }
  const department = updates.department !== undefined ? updates.department.trim() : undefined;
  const yearOfStudy = updates.year_of_study !== undefined ? updates.year_of_study.trim() : undefined;
  const teaching = Array.isArray(updates.teaching_skills)
    ? updates.teaching_skills.map((s) => s.trim()).filter(Boolean).slice(0, 8)
    : undefined;
  const interests = Array.isArray(updates.learning_interests)
    ? updates.learning_interests.map((s) => s.trim()).filter(Boolean).slice(0, 8)
    : undefined;

  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, memberId, authContext);
    const payload: Record<string, unknown> = {};
    if (name !== undefined) payload.name = name.slice(0, 80);
    if (bio !== undefined) payload.bio = bio.slice(0, 500);
    if (avatarUrl !== undefined) payload.avatar_url = avatarUrl;
    if (rollNumber !== undefined) payload.roll_number = rollNumber.slice(0, 32);
    if (department !== undefined) payload.department = department.slice(0, 80);
    if (yearOfStudy !== undefined) payload.year_of_study = yearOfStudy.slice(0, 60);
    if (teaching !== undefined) payload.teaching_skills = teaching;
    if (interests !== undefined) payload.learning_interests = interests;

    const { error } = await sb.from('members').update(payload).eq('id', memberId);
    if (error) throw new AppError(`Failed updating profile: ${error.message}`, 400);
    return;
  }

  return withLock(async () => {
    const db = readLocalDb();
    const member = db.members.find((m) => m.id === memberId);
    assertMemberAccess(member, authContext);
    if (!member) throw new AppError('Member not found.', 404);
    if (name !== undefined) member.name = name.slice(0, 80);
    if (bio !== undefined) member.bio = bio.slice(0, 500);
    if (avatarUrl !== undefined) member.avatar_url = avatarUrl;
    if (rollNumber !== undefined) member.roll_number = rollNumber.slice(0, 32);
    if (department !== undefined) member.department = department.slice(0, 80);
    if (yearOfStudy !== undefined) member.year_of_study = yearOfStudy.slice(0, 60);
    if (teaching !== undefined) member.teaching_skills = teaching;
    if (interests !== undefined) member.learning_interests = interests;
    writeLocalDb(db);
  });
}

export async function updateNotifications(
  memberId: string,
  action: 'mark_read' | 'mark_all_read' | 'clear_all',
  notificationId?: string,
  authContext: AuthContext | null = null,
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, memberId, authContext);
    if (action === 'mark_read' && notificationId) {
      await sb
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('member_id', memberId);
    } else if (action === 'mark_all_read') {
      await sb.from('notifications').update({ is_read: true }).eq('member_id', memberId);
    } else if (action === 'clear_all') {
      await sb.from('notifications').delete().eq('member_id', memberId);
    }
    return;
  }

  return withLock(async () => {
    const db = readLocalDb();
    const member = db.members.find((m) => m.id === memberId);
    assertMemberAccess(member, authContext);
    if (action === 'mark_read' && notificationId) {
      const target = db.notifications.find((n) => n.id === notificationId && n.member_id === memberId);
      if (target) target.is_read = true;
    } else if (action === 'mark_all_read') {
      for (const n of db.notifications) {
        if (n.member_id === memberId) n.is_read = true;
      }
    } else if (action === 'clear_all') {
      db.notifications = db.notifications.filter((n) => n.member_id !== memberId);
    }
    writeLocalDb(db);
  });
}

export async function saveUserPreferences(
  memberId: string,
  updates: Partial<Omit<UserPreferences, 'member_id' | 'updated_at'>>,
  authContext: AuthContext | null = null,
): Promise<UserPreferences> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, memberId, authContext);
    const { data: currentRow } = await sb
      .from('user_preferences')
      .select('*')
      .eq('member_id', memberId)
      .maybeSingle();

    const merged = normalizeUserPreferences(memberId, {
      ...(currentRow ?? {}),
      ...updates,
      updated_at: new Date().toISOString(),
    });

    const { error } = await sb.from('user_preferences').upsert(merged);
    if (error) throw new AppError(`Failed saving preferences: ${error.message}`, 400);
    return merged;
  }

  return withLock(async () => {
    const db = readLocalDb();
    const member = db.members.find((m) => m.id === memberId);
    assertMemberAccess(member, authContext);

    const current = normalizeUserPreferences(memberId, db.preferences[memberId]);
    const merged = normalizeUserPreferences(memberId, {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    });
    db.preferences[memberId] = merged;
    writeLocalDb(db);
    return merged;
  });
}

export async function saveThemePreference(
  memberId: string,
  theme: ThemeMode,
  authContext: AuthContext | null = null,
): Promise<void> {
  const safeTheme: ThemeMode = theme === 'dark' ? 'dark' : 'light';
  await saveUserPreferences(memberId, { theme: safeTheme }, authContext);
}

export async function toggleFavoriteOffer(
  memberId: string,
  offerId: string,
  authContext: AuthContext | null = null,
): Promise<string[]> {
  if (!offerId) throw new AppError('Offer ID is required.', 400);

  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, memberId, authContext);
    const { data: offerExists } = await sb
      .from('skill_offers')
      .select('id')
      .eq('id', offerId)
      .maybeSingle();
    if (!offerExists) throw new AppError('Skill offer not found.', 404);

    const { data: currentRow } = await sb
      .from('user_preferences')
      .select('*')
      .eq('member_id', memberId)
      .maybeSingle();

    const current = normalizeUserPreferences(memberId, currentRow as Partial<UserPreferences>);
    const exists = current.favorite_offer_ids.includes(offerId);
    const nextFavs = exists
      ? current.favorite_offer_ids.filter((id) => id !== offerId)
      : [offerId, ...current.favorite_offer_ids];

    const updated = {
      ...current,
      favorite_offer_ids: nextFavs,
      updated_at: new Date().toISOString(),
    };
    const { error } = await sb.from('user_preferences').upsert(updated);
    if (error) throw new AppError(`Failed updating favorites: ${error.message}`, 400);
    return nextFavs;
  }

  return withLock(async () => {
    const db = readLocalDb();
    const member = db.members.find((m) => m.id === memberId);
    assertMemberAccess(member, authContext);
    const offerExists = db.offers.some((o) => o.id === offerId);
    if (!offerExists) throw new AppError('Skill offer not found.', 404);

    const current = normalizeUserPreferences(memberId, db.preferences[memberId]);
    const exists = current.favorite_offer_ids.includes(offerId);
    const nextFavs = exists
      ? current.favorite_offer_ids.filter((id) => id !== offerId)
      : [offerId, ...current.favorite_offer_ids];

    db.preferences[memberId] = {
      ...current,
      favorite_offer_ids: nextFavs,
      updated_at: new Date().toISOString(),
    };
    writeLocalDb(db);
    return nextFavs;
  });
}

export async function recordRecentlyViewedOffer(
  memberId: string,
  offerId: string,
  authContext: AuthContext | null = null,
): Promise<string[]> {
  if (!offerId) return [];

  const sb = getSupabaseAdmin();
  if (sb) {
    await assertSupabaseMemberAccess(sb, memberId, authContext);
    const { data: offerExists } = await sb
      .from('skill_offers')
      .select('id')
      .eq('id', offerId)
      .maybeSingle();
    if (!offerExists) return [];

    const { data: currentRow } = await sb
      .from('user_preferences')
      .select('*')
      .eq('member_id', memberId)
      .maybeSingle();

    const current = normalizeUserPreferences(memberId, currentRow as Partial<UserPreferences>);
    const nextViewed = [
      offerId,
      ...current.recently_viewed_ids.filter((id) => id !== offerId),
    ].slice(0, 6);

    const updated = {
      ...current,
      recently_viewed_ids: nextViewed,
      updated_at: new Date().toISOString(),
    };
    await sb.from('user_preferences').upsert(updated);
    return nextViewed;
  }

  return withLock(async () => {
    const db = readLocalDb();
    const member = db.members.find((m) => m.id === memberId);
    assertMemberAccess(member, authContext);
    if (!db.offers.some((o) => o.id === offerId)) return [];

    const current = normalizeUserPreferences(memberId, db.preferences[memberId]);
    const nextViewed = [
      offerId,
      ...current.recently_viewed_ids.filter((id) => id !== offerId),
    ].slice(0, 6);

    db.preferences[memberId] = {
      ...current,
      recently_viewed_ids: nextViewed,
      updated_at: new Date().toISOString(),
    };
    writeLocalDb(db);
    return nextViewed;
  });
}

export async function exportMemberLedgerCsv(
  memberId: string,
  authContext: AuthContext | null = null,
): Promise<string> {
  const workspace = await getWorkspace(memberId, authContext);
  const escapeCsv = (val: string | number | null, sanitizeFormula = false): string => {
    let str = val === null || val === undefined ? '' : String(val);
    if (sanitizeFormula && /^[=@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const formatDt = (iso: string): string => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return `${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  };

  const header = ['Transaction ID', 'Date & Time', 'Transaction Type', 'Booking ID', 'Description', 'Amount'];
  const rows = workspace.ledger.map((tx) => [
    escapeCsv(tx.id),
    escapeCsv(formatDt(tx.created_at)),
    escapeCsv(tx.type),
    escapeCsv(tx.booking_id ?? ''),
    escapeCsv(tx.description, true),
    escapeCsv(tx.amount > 0 ? `+${tx.amount}` : String(tx.amount)),
  ]);

  return [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export async function resetDemoData(): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await seedSupabaseTables(sb);
    return;
  }

  return withLock(async () => {
    const fresh = buildSeedDataset();
    writeLocalDb(fresh);
  });
}
