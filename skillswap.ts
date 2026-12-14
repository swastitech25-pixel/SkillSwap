export type SkillCategory =
  | 'Programming'
  | 'Web Development'
  | 'Design'
  | 'Mathematics'
  | 'Languages'
  | 'Music'
  | 'Communication'
  | 'Business';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerTransactionType =
  | 'Booking deduction'
  | 'Cancellation refund'
  | 'Teaching reward';

export type ThemeMode = 'light' | 'dark';
export type FontSizePreference = 'small' | 'medium' | 'large';
export type TimeFormatPreference = '12h' | '24h';
export type DateFormatPreference = 'MMM d, yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
export type ProfileVisibility = 'campus' | 'mentors' | 'private';
export type AvailabilityWindow =
  | 'Weekday Mornings'
  | 'Weekday Afternoons'
  | 'Weekday Evenings'
  | 'Weekends';

export interface UserPreferences {
  member_id: string;
  theme: ThemeMode;
  font_size: FontSizePreference;
  reduced_motion: boolean;
  high_contrast: boolean;
  language: string;
  timezone: string;
  date_format: DateFormatPreference;
  time_format: TimeFormatPreference;
  notify_bookings: boolean;
  notify_reminders: boolean;
  notify_cancellations: boolean;
  notify_achievements: boolean;
  notify_digest: boolean;
  profile_visibility: ProfileVisibility;
  show_roll_number: boolean;
  allow_mentor_messages: boolean;
  preferred_categories: SkillCategory[];
  weekly_goal_sessions: number;
  preferred_availability: AvailabilityWindow[];
  favorite_offer_ids: string[];
  recently_viewed_ids: string[];
  updated_at: string;
}

export interface Member {
  id: string;
  name: string;
  email?: string | null;
  is_demo?: boolean;
  department?: string;
  year_of_study?: string;
  bio: string;
  avatar_url: string;
  teaching_skills: string[];
  learning_interests: string[];
  roll_number: string;
  balance: number;
  created_at: string;
}

export interface TimeSlot {
  id: string;
  offer_id: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface SkillOffer {
  id: string;
  mentor_id: string;
  mentor_name?: string;
  mentor_avatar?: string;
  mentor_bio?: string;
  title: string;
  description: string;
  category: SkillCategory;
  difficulty: DifficultyLevel;
  duration_minutes: 30 | 60;
  credit_cost: number;
  avg_rating: number;
  review_count: number;
  created_at: string;
  slots: TimeSlot[];
  available_slots_count: number;
}

export interface Booking {
  id: string;
  offer_id: string;
  slot_id: string;
  learner_id: string;
  learner_name?: string;
  learner_avatar?: string;
  mentor_id: string;
  mentor_name?: string;
  mentor_avatar?: string;
  skill_title: string;
  category?: SkillCategory;
  credit_cost: number;
  duration_minutes: 30 | 60;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  created_at: string;
  cancelled_at: string | null;
  completed_at: string | null;
  refund_amount: number | null;
  rating_score?: number | null;
  review_comment?: string | null;
}

export interface CreditLedgerEntry {
  id: string;
  member_id: string;
  booking_id: string | null;
  type: LedgerTransactionType;
  amount: number;
  description: string;
  created_at: string;
}

export interface Review {
  id: string;
  rating_id: string;
  booking_id: string;
  offer_id: string;
  mentor_id: string;
  learner_id: string;
  learner_name: string;
  learner_avatar?: string;
  score: number;
  comment: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  member_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Achievement {
  id: string;
  member_id: string;
  badge_key: string;
  title: string;
  description: string;
  unlocked_at: string;
}

export interface LeaderboardEntry {
  member_id: string;
  name: string;
  avatar_url: string;
  bio: string;
  completed_sessions: number;
  avg_rating: number;
  review_count: number;
  teaching_hours: number;
  rank: number;
}

export interface MemberAnalytics {
  total_completed_sessions: number;
  teaching_sessions: number;
  learning_sessions: number;
  teaching_hours: number;
  learning_hours: number;
  credits_earned: number;
  credits_spent: number;
  credits_refunded: number;
  monthly_activity: Array<{
    month: string;
    teaching: number;
    learning: number;
    credits_earned: number;
    credits_spent: number;
  }>;
  category_breakdown: Array<{
    category: string;
    sessions: number;
  }>;
}

export interface RecommendationItem {
  offer: SkillOffer;
  reason: string;
  score: number;
}

export interface WorkspacePayload {
  backendMode: 'supabase' | 'local-persistent';
  realtimeEnabled: boolean;
  supabaseAuthConfigured: boolean;
  serverTime: string;
  members: Member[];
  currentMember: Member;
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: CreditLedgerEntry[];
  reviews: Review[];
  notifications: NotificationItem[];
  achievements: Achievement[];
  leaderboard: LeaderboardEntry[];
  analytics: MemberAnalytics;
  recommendations: RecommendationItem[];
  theme: ThemeMode;
  preferences: UserPreferences;
}
