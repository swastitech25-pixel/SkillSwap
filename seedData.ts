import type {
  Achievement,
  Booking,
  CreditLedgerEntry,
  Member,
  NotificationItem,
  Review,
  SkillCategory,
  SkillOffer,
  ThemeMode,
  TimeSlot,
  UserPreferences,
} from '../types/skillswap.ts';
import { STUDENT_ROLL_NUMBER } from '../config/appConfig.ts';

export type StoredMember = Omit<Member, 'balance'> & {
  auth_user_id?: string | null;
};

export interface SeedDataset {
  members: StoredMember[];
  offers: Omit<SkillOffer, 'slots' | 'available_slots_count' | 'mentor_name' | 'mentor_avatar' | 'mentor_bio'>[];
  slots: TimeSlot[];
  bookings: Booking[];
  ledger: CreditLedgerEntry[];
  ratings: Array<{
    id: string;
    booking_id: string;
    offer_id: string;
    mentor_id: string;
    learner_id: string;
    score: number;
    created_at: string;
  }>;
  reviews: Review[];
  notifications: NotificationItem[];
  achievements: Achievement[];
  preferences: Record<string, UserPreferences | ThemeMode>;
}

export function createDefaultPreferences(
  memberId: string,
  overrides: Partial<UserPreferences> = {},
): UserPreferences {
  return {
    member_id: memberId,
    theme: 'light',
    font_size: 'medium',
    reduced_motion: false,
    high_contrast: false,
    language: 'en-US',
    timezone: 'UTC',
    date_format: 'MMM d, yyyy',
    time_format: '12h',
    notify_bookings: true,
    notify_reminders: true,
    notify_cancellations: true,
    notify_achievements: true,
    notify_digest: false,
    profile_visibility: 'campus',
    show_roll_number: true,
    allow_mentor_messages: true,
    preferred_categories: [],
    weekly_goal_sessions: 3,
    preferred_availability: ['Weekday Evenings', 'Weekends'],
    favorite_offer_ids: [],
    recently_viewed_ids: [],
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

function addHours(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 3600 * 1000).toISOString();
}

function addMinutes(base: Date, minutes: number): string {
  return new Date(base.getTime() + minutes * 60 * 1000).toISOString();
}

export function buildSeedDataset(nowInput?: Date): SeedDataset {
  const now = nowInput ? new Date(nowInput.getTime()) : new Date();
  // Round base hour nicely for clean future slots
  const futureAnchor = new Date(now.getTime());
  futureAnchor.setMinutes(0, 0, 0);

  const members: StoredMember[] = [
    {
      id: 'mem-rahul',
      auth_user_id: null,
      email: null,
      is_demo: true,
      name: 'Rahul Sharma',
      department: 'Computer Science & Engineering',
      year_of_study: 'Senior (Year 4)',
      bio: 'Final-year Computer Science undergraduate focusing on full-stack TypeScript, algorithms, and distributed systems.',
      avatar_url: '/src/assets/images/avatar_rahul_sharma_1797238239566.jpg',
      teaching_skills: ['TypeScript & React Architecture', 'Data Structures & Algorithms', 'Node.js API Design'],
      learning_interests: ['Design', 'Business', 'Communication'],
      roll_number: STUDENT_ROLL_NUMBER,
      created_at: addHours(now, -240),
    },
    {
      id: 'mem-priya',
      auth_user_id: null,
      email: null,
      is_demo: true,
      name: 'Priya Verma',
      department: 'Interaction & Product Design',
      year_of_study: 'Junior (Year 3)',
      bio: 'Product Design lead in the campus design studio. Obsessed with typography, accessible Figma systems, and brand craft.',
      avatar_url: '/src/assets/images/avatar_priya_verma_1797238240874.jpg',
      teaching_skills: ['Figma Design Systems', 'Editorial Typography & Layout', 'User Research Interviews'],
      learning_interests: ['Music', 'Web Development', 'Languages'],
      roll_number: STUDENT_ROLL_NUMBER,
      created_at: addHours(now, -230),
    },
    {
      id: 'mem-aman',
      auth_user_id: null,
      email: null,
      is_demo: true,
      name: 'Aman Singh',
      department: 'Applied Mathematics',
      year_of_study: 'Sophomore (Year 2)',
      bio: 'Applied Mathematics & Acoustics double minor. Enjoys breaking down linear algebra visually and teaching fingerstyle guitar.',
      avatar_url: '/src/assets/images/avatar_aman_singh_1797238242447.jpg',
      teaching_skills: ['Linear Algebra Intuition', 'Acoustic Guitar Fingerpicking', 'Rust Memory Safety'],
      learning_interests: ['Programming', 'Web Development', 'Design'],
      roll_number: STUDENT_ROLL_NUMBER,
      created_at: addHours(now, -220),
    },
    {
      id: 'mem-sneha',
      auth_user_id: null,
      email: null,
      is_demo: true,
      name: 'Sneha Gupta',
      department: 'Business & Economics',
      year_of_study: 'Junior (Year 3)',
      bio: 'Debate society president and entrepreneurship fellow helping peers sharpen pitch decks, executive speaking, and Spanish.',
      avatar_url: '/src/assets/images/avatar_sneha_gupta_1797238240564.jpg',
      teaching_skills: ['Product Pitching & Storytelling', 'Public Speaking & Debate', 'Conversational Spanish'],
      learning_interests: ['Design', 'Mathematics', 'Business'],
      roll_number: STUDENT_ROLL_NUMBER,
      created_at: addHours(now, -210),
    },
    {
      id: 'mem-arjun',
      auth_user_id: null,
      email: null,
      is_demo: true,
      name: 'Arjun Mehta',
      department: 'Computer Systems Engineering',
      year_of_study: 'Senior (Year 4)',
      bio: 'Systems engineer and robotics club mentor. Builds reproducible cloud workflows, PostgreSQL schemas, and competitive math models.',
      avatar_url: '/src/assets/images/avatar_arjun_mehta_1797238240265.jpg',
      teaching_skills: ['Docker & CI/CD Pipelines', 'PostgreSQL Query Tuning', 'Probability & Combinatorics'],
      learning_interests: ['Programming', 'Communication', 'Music'],
      roll_number: STUDENT_ROLL_NUMBER,
      created_at: addHours(now, -200),
    },
  ];

  const offers: SeedDataset['offers'] = [
    {
      id: 'off-01',
      mentor_id: 'mem-rahul',
      title: 'TypeScript & React Architecture',
      description: 'Learn scalable component boundaries, strict discriminated unions, and state modeling in modern React + TypeScript.',
      category: 'Web Development',
      difficulty: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 2,
      avg_rating: 5.0,
      review_count: 1,
      created_at: addHours(now, -190),
    },
    {
      id: 'off-02',
      mentor_id: 'mem-rahul',
      title: 'Data Structures & Graph Algorithms',
      description: 'Master BFS, DFS, Dijkstra, and topological sorting with clean whiteboard walkthroughs and interview patterns.',
      category: 'Programming',
      difficulty: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 2,
      avg_rating: 4.8,
      review_count: 0,
      created_at: addHours(now, -185),
    },
    {
      id: 'off-03',
      mentor_id: 'mem-priya',
      title: 'Figma Design Systems & Tokens',
      description: 'Build reusable auto-layout component libraries, semantic color tokens, and accessible contrast scales from scratch.',
      category: 'Design',
      difficulty: 'Beginner',
      duration_minutes: 60,
      credit_cost: 2,
      avg_rating: 5.0,
      review_count: 1,
      created_at: addHours(now, -180),
    },
    {
      id: 'off-04',
      mentor_id: 'mem-priya',
      title: 'Editorial Layout & Typography Critique',
      description: 'Bring your portfolio or app UI for a focused 30-minute critique on typographic hierarchy, grids, and whitespace.',
      category: 'Design',
      difficulty: 'Intermediate',
      duration_minutes: 30,
      credit_cost: 1,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -175),
    },
    {
      id: 'off-05',
      mentor_id: 'mem-aman',
      title: 'Acoustic Guitar Fingerpicking Essentials',
      description: 'Learn Travis picking patterns, chord voicings, and rhythmic thumb independence in an encouraging one-on-one session.',
      category: 'Music',
      difficulty: 'Beginner',
      duration_minutes: 60,
      credit_cost: 2,
      avg_rating: 5.0,
      review_count: 1,
      created_at: addHours(now, -170),
    },
    {
      id: 'off-06',
      mentor_id: 'mem-aman',
      title: 'Linear Algebra Visual Intuition',
      description: 'Understand eigenvalues, SVD, and matrix transformations geometrically so machine learning papers finally click.',
      category: 'Mathematics',
      difficulty: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 3,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -165),
    },
    {
      id: 'off-07',
      mentor_id: 'mem-sneha',
      title: 'Product Pitching & Storytelling',
      description: 'Structure a crisp 3-minute hackathon or startup pitch deck with clear narrative tension and quantified impact.',
      category: 'Business',
      difficulty: 'Beginner',
      duration_minutes: 60,
      credit_cost: 2,
      avg_rating: 5.0,
      review_count: 1,
      created_at: addHours(now, -160),
    },
    {
      id: 'off-08',
      mentor_id: 'mem-sneha',
      title: 'Conversational Spanish for Campus Travel',
      description: 'Practice practical everyday dialogues, pronunciation, and natural idioms in an interactive 30-minute speaking drill.',
      category: 'Languages',
      difficulty: 'Beginner',
      duration_minutes: 30,
      credit_cost: 1,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -155),
    },
    {
      id: 'off-09',
      mentor_id: 'mem-sneha',
      title: 'Executive Communication & Debate',
      description: 'Sharpen structured argumentation, active listening, and confident delivery for technical presentations and interviews.',
      category: 'Communication',
      difficulty: 'Intermediate',
      duration_minutes: 30,
      credit_cost: 2,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -150),
    },
    {
      id: 'off-10',
      mentor_id: 'mem-arjun',
      title: 'Docker & CI/CD Pipelines',
      description: 'Containerize Node.js and PostgreSQL stacks cleanly with multi-stage Dockerfiles and automated GitHub Actions tests.',
      category: 'Web Development',
      difficulty: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 2,
      avg_rating: 4.0,
      review_count: 1,
      created_at: addHours(now, -145),
    },
    {
      id: 'off-11',
      mentor_id: 'mem-arjun',
      title: 'PostgreSQL Indexing & Query Tuning',
      description: 'Read EXPLAIN ANALYZE plans, design composite indexes, and prevent race conditions with row-level locks.',
      category: 'Programming',
      difficulty: 'Advanced',
      duration_minutes: 60,
      credit_cost: 4,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -140),
    },
    {
      id: 'off-12',
      mentor_id: 'mem-arjun',
      title: 'Probability & Combinatorics Lab',
      description: 'Solve Bayes theorem, expected value, and recurrence problems for quantitative interviews and coursework.',
      category: 'Mathematics',
      difficulty: 'Advanced',
      duration_minutes: 60,
      credit_cost: 3,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -135),
    },
    {
      id: 'off-13',
      mentor_id: 'mem-rahul',
      title: 'Financial Modeling for Student Founders',
      description: 'Build a clean unit-economics spreadsheet covering CAC, LTV, burn rate, and break-even sensitivity.',
      category: 'Business',
      difficulty: 'Intermediate',
      duration_minutes: 60,
      credit_cost: 5,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -130),
    },
    {
      id: 'off-14',
      mentor_id: 'mem-aman',
      title: 'Rust Ownership & Borrowing Workshop',
      description: 'Intensive deep-dive into lifetimes, smart pointers, and fearless concurrency in Rust. Currently fully booked.',
      category: 'Programming',
      difficulty: 'Advanced',
      duration_minutes: 60,
      credit_cost: 3,
      avg_rating: 0,
      review_count: 0,
      created_at: addHours(now, -125),
    },
  ];

  const slots: TimeSlot[] = [];

  // Historical completed slots (unavailable)
  const histTimes = [-96, -72, -52, -30, -18];
  const histOfferIds = ['off-07', 'off-03', 'off-05', 'off-10', 'off-01'];
  histOfferIds.forEach((offerId, idx) => {
    const start = addHours(now, histTimes[idx]);
    const end = addMinutes(new Date(start), 60);
    slots.push({
      id: `slot-hist-${idx + 1}`,
      offer_id: offerId,
      start_time: start,
      end_time: end,
      is_available: false,
    });
  });

  // Past-start-time Booked slot for Mentor Desk immediate Mark as Completed test!
  // Start time = 2 hours ago, duration 60 mins -> start time already passed
  const pastBookedStart = addMinutes(now, -120);
  const pastBookedEnd = addMinutes(new Date(pastBookedStart), 60);
  slots.push({
    id: 'slot-past-booked',
    offer_id: 'off-02',
    start_time: pastBookedStart,
    end_time: pastBookedEnd,
    is_available: false,
  });

  // Future slots over next 7 days for offers 01..13 (leave off-14 with 0 open slots -> Fully Booked!)
  const dayOffsets = [4, 18, 28, 46, 72, 98, 122, 148];
  offers.forEach((offer, offerIdx) => {
    if (offer.id === 'off-14') {
      return; // Intentionally 0 open slots so "Fully Booked" state is immediately demonstrable
    }
    const slotIndices = [
      dayOffsets[offerIdx % dayOffsets.length],
      dayOffsets[(offerIdx + 2) % dayOffsets.length] + 3,
      dayOffsets[(offerIdx + 4) % dayOffsets.length] + 6,
      dayOffsets[(offerIdx + 6) % dayOffsets.length] + 2,
    ];
    slotIndices.forEach((hrOffset, sIdx) => {
      const start = addHours(futureAnchor, hrOffset + (offerIdx % 3) + 2);
      const end = addMinutes(new Date(start), offer.duration_minutes);
      slots.push({
        id: `slot-${offer.id}-${sIdx + 1}`,
        offer_id: offer.id,
        start_time: start,
        end_time: end,
        is_available: true,
      });
    });
  });

  const bookings: Booking[] = [
    {
      id: 'BK-1001',
      offer_id: 'off-07',
      slot_id: 'slot-hist-1',
      learner_id: 'mem-rahul',
      mentor_id: 'mem-sneha',
      skill_title: 'Product Pitching & Storytelling',
      credit_cost: 2,
      duration_minutes: 60,
      start_time: slots[0].start_time,
      end_time: slots[0].end_time,
      status: 'Completed',
      created_at: addHours(now, -110),
      cancelled_at: null,
      completed_at: addHours(now, -94),
      refund_amount: null,
    },
    {
      id: 'BK-1002',
      offer_id: 'off-03',
      slot_id: 'slot-hist-2',
      learner_id: 'mem-sneha',
      mentor_id: 'mem-priya',
      skill_title: 'Figma Design Systems & Tokens',
      credit_cost: 2,
      duration_minutes: 60,
      start_time: slots[1].start_time,
      end_time: slots[1].end_time,
      status: 'Completed',
      created_at: addHours(now, -85),
      cancelled_at: null,
      completed_at: addHours(now, -70),
      refund_amount: null,
    },
    {
      id: 'BK-1003',
      offer_id: 'off-05',
      slot_id: 'slot-hist-3',
      learner_id: 'mem-priya',
      mentor_id: 'mem-aman',
      skill_title: 'Acoustic Guitar Fingerpicking Essentials',
      credit_cost: 2,
      duration_minutes: 60,
      start_time: slots[2].start_time,
      end_time: slots[2].end_time,
      status: 'Completed',
      created_at: addHours(now, -65),
      cancelled_at: null,
      completed_at: addHours(now, -50),
      refund_amount: null,
    },
    {
      id: 'BK-1004',
      offer_id: 'off-10',
      slot_id: 'slot-hist-4',
      learner_id: 'mem-aman',
      mentor_id: 'mem-arjun',
      skill_title: 'Docker & CI/CD Pipelines',
      credit_cost: 2,
      duration_minutes: 60,
      start_time: slots[3].start_time,
      end_time: slots[3].end_time,
      status: 'Completed',
      created_at: addHours(now, -45),
      cancelled_at: null,
      completed_at: addHours(now, -28),
      refund_amount: null,
    },
    {
      id: 'BK-1005',
      offer_id: 'off-01',
      slot_id: 'slot-hist-5',
      learner_id: 'mem-arjun',
      mentor_id: 'mem-rahul',
      skill_title: 'TypeScript & React Architecture',
      credit_cost: 2,
      duration_minutes: 60,
      start_time: slots[4].start_time,
      end_time: slots[4].end_time,
      status: 'Completed',
      created_at: addHours(now, -30),
      cancelled_at: null,
      completed_at: addHours(now, -16),
      refund_amount: null,
    },
    // Mandatory past-start-time Booked session for Mentor Desk testing (Rahul = Mentor, Aman = Learner)
    {
      id: 'BK-1006',
      offer_id: 'off-02',
      slot_id: 'slot-past-booked',
      learner_id: 'mem-aman',
      mentor_id: 'mem-rahul',
      skill_title: 'Data Structures & Graph Algorithms',
      credit_cost: 2,
      duration_minutes: 60,
      start_time: pastBookedStart,
      end_time: pastBookedEnd,
      status: 'Booked',
      created_at: addHours(now, -10),
      cancelled_at: null,
      completed_at: null,
      refund_amount: null,
    },
  ];

  // Signed credit ledger: every member balance === 10 + SUM(amount)
  const ledger: CreditLedgerEntry[] = [
    {
      id: 'TX-9001',
      member_id: 'mem-rahul',
      booking_id: 'BK-1001',
      type: 'Booking deduction',
      amount: -2,
      description: 'Booked session: Product Pitching & Storytelling',
      created_at: addHours(now, -110),
    },
    {
      id: 'TX-9002',
      member_id: 'mem-sneha',
      booking_id: 'BK-1001',
      type: 'Teaching reward',
      amount: 2,
      description: 'Teaching reward: Product Pitching & Storytelling',
      created_at: addHours(now, -94),
    },
    {
      id: 'TX-9003',
      member_id: 'mem-sneha',
      booking_id: 'BK-1002',
      type: 'Booking deduction',
      amount: -2,
      description: 'Booked session: Figma Design Systems & Tokens',
      created_at: addHours(now, -85),
    },
    {
      id: 'TX-9004',
      member_id: 'mem-priya',
      booking_id: 'BK-1002',
      type: 'Teaching reward',
      amount: 2,
      description: 'Teaching reward: Figma Design Systems & Tokens',
      created_at: addHours(now, -70),
    },
    {
      id: 'TX-9005',
      member_id: 'mem-priya',
      booking_id: 'BK-1003',
      type: 'Booking deduction',
      amount: -2,
      description: 'Booked session: Acoustic Guitar Fingerpicking Essentials',
      created_at: addHours(now, -65),
    },
    {
      id: 'TX-9006',
      member_id: 'mem-aman',
      booking_id: 'BK-1003',
      type: 'Teaching reward',
      amount: 2,
      description: 'Teaching reward: Acoustic Guitar Fingerpicking Essentials',
      created_at: addHours(now, -50),
    },
    {
      id: 'TX-9007',
      member_id: 'mem-aman',
      booking_id: 'BK-1004',
      type: 'Booking deduction',
      amount: -2,
      description: 'Booked session: Docker & CI/CD Pipelines',
      created_at: addHours(now, -45),
    },
    {
      id: 'TX-9008',
      member_id: 'mem-arjun',
      booking_id: 'BK-1004',
      type: 'Teaching reward',
      amount: 2,
      description: 'Teaching reward: Docker & CI/CD Pipelines',
      created_at: addHours(now, -28),
    },
    {
      id: 'TX-9009',
      member_id: 'mem-arjun',
      booking_id: 'BK-1005',
      type: 'Booking deduction',
      amount: -2,
      description: 'Booked session: TypeScript & React Architecture',
      created_at: addHours(now, -30),
    },
    {
      id: 'TX-9010',
      member_id: 'mem-rahul',
      booking_id: 'BK-1005',
      type: 'Teaching reward',
      amount: 2,
      description: 'Teaching reward: TypeScript & React Architecture',
      created_at: addHours(now, -16),
    },
    {
      id: 'TX-9011',
      member_id: 'mem-aman',
      booking_id: 'BK-1006',
      type: 'Booking deduction',
      amount: -2,
      description: 'Booked session: Data Structures & Graph Algorithms',
      created_at: addHours(now, -10),
    },
  ];

  const ratings: SeedDataset['ratings'] = [
    { id: 'rat-1', booking_id: 'BK-1001', offer_id: 'off-07', mentor_id: 'mem-sneha', learner_id: 'mem-rahul', score: 5, created_at: addHours(now, -93) },
    { id: 'rat-2', booking_id: 'BK-1002', offer_id: 'off-03', mentor_id: 'mem-priya', learner_id: 'mem-sneha', score: 5, created_at: addHours(now, -69) },
    { id: 'rat-3', booking_id: 'BK-1003', offer_id: 'off-05', mentor_id: 'mem-aman', learner_id: 'mem-priya', score: 5, created_at: addHours(now, -49) },
    { id: 'rat-4', booking_id: 'BK-1004', offer_id: 'off-10', mentor_id: 'mem-arjun', learner_id: 'mem-aman', score: 4, created_at: addHours(now, -27) },
    { id: 'rat-5', booking_id: 'BK-1005', offer_id: 'off-01', mentor_id: 'mem-rahul', learner_id: 'mem-arjun', score: 5, created_at: addHours(now, -15) },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      rating_id: 'rat-1',
      booking_id: 'BK-1001',
      offer_id: 'off-07',
      mentor_id: 'mem-sneha',
      learner_id: 'mem-rahul',
      learner_name: 'Rahul Sharma',
      comment: 'Sneha helped cut our 8-slide deck down to a sharp 3-minute story with clear metrics.',
      score: 5,
      created_at: addHours(now, -93),
    },
    {
      id: 'rev-2',
      rating_id: 'rat-2',
      booking_id: 'BK-1002',
      offer_id: 'off-03',
      mentor_id: 'mem-priya',
      learner_id: 'mem-sneha',
      learner_name: 'Sneha Gupta',
      comment: 'Super clear explanation of semantic color tokens and responsive spacing scales.',
      score: 5,
      created_at: addHours(now, -69),
    },
    {
      id: 'rev-3',
      rating_id: 'rat-3',
      booking_id: 'BK-1003',
      offer_id: 'off-05',
      mentor_id: 'mem-aman',
      learner_id: 'mem-priya',
      learner_name: 'Priya Verma',
      comment: 'Patient pacing and great right-hand fingerstyle drills I could practice right away.',
      score: 5,
      created_at: addHours(now, -49),
    },
    {
      id: 'rev-4',
      rating_id: 'rat-4',
      booking_id: 'BK-1004',
      offer_id: 'off-10',
      mentor_id: 'mem-arjun',
      learner_id: 'mem-aman',
      learner_name: 'Aman Singh',
      comment: 'Practical multi-stage Dockerfile walkthrough; saved me hours of debugging.',
      score: 4,
      created_at: addHours(now, -27),
    },
    {
      id: 'rev-5',
      rating_id: 'rat-5',
      booking_id: 'BK-1005',
      offer_id: 'off-01',
      mentor_id: 'mem-rahul',
      learner_id: 'mem-arjun',
      learner_name: 'Arjun Mehta',
      comment: 'Crystal clear TypeScript discriminated unions and clean state management patterns.',
      score: 5,
      created_at: addHours(now, -15),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'ntf-seed-1',
      member_id: 'mem-rahul',
      type: 'booking',
      title: 'Session Ready for Completion',
      message: 'Aman Singh attended "Data Structures & Graph Algorithms" (BK-1006). Open Mentor Desk to mark it completed and claim +2 credits.',
      is_read: false,
      created_at: addHours(now, -1),
    },
    {
      id: 'ntf-seed-2',
      member_id: 'mem-rahul',
      type: 'rating',
      title: 'New 5-Star Rating',
      message: 'Arjun Mehta rated "TypeScript & React Architecture" 5/5 stars.',
      is_read: true,
      created_at: addHours(now, -15),
    },
    {
      id: 'ntf-seed-3',
      member_id: 'mem-aman',
      type: 'booking',
      title: 'Session Booked',
      message: 'Confirmed "Data Structures & Graph Algorithms" (BK-1006) with Rahul Sharma for 2 credits.',
      is_read: false,
      created_at: addHours(now, -10),
    },
  ];

  const achievements: Achievement[] = [
    {
      id: 'ach-r-1',
      member_id: 'mem-rahul',
      badge_key: 'first_taught',
      title: 'First Lesson Taught',
      description: 'Completed your first peer mentoring session.',
      unlocked_at: addHours(now, -16),
    },
    {
      id: 'ach-r-2',
      member_id: 'mem-rahul',
      badge_key: 'first_learned',
      title: 'First Lesson Learned',
      description: 'Completed your first learning session with a peer mentor.',
      unlocked_at: addHours(now, -94),
    },
    {
      id: 'ach-p-1',
      member_id: 'mem-priya',
      badge_key: 'first_taught',
      title: 'First Lesson Taught',
      description: 'Completed your first peer mentoring session.',
      unlocked_at: addHours(now, -70),
    },
    {
      id: 'ach-p-2',
      member_id: 'mem-priya',
      badge_key: 'first_learned',
      title: 'First Lesson Learned',
      description: 'Completed your first learning session with a peer mentor.',
      unlocked_at: addHours(now, -50),
    },
    {
      id: 'ach-a-1',
      member_id: 'mem-aman',
      badge_key: 'first_taught',
      title: 'First Lesson Taught',
      description: 'Completed your first peer mentoring session.',
      unlocked_at: addHours(now, -50),
    },
    {
      id: 'ach-a-2',
      member_id: 'mem-aman',
      badge_key: 'first_learned',
      title: 'First Lesson Learned',
      description: 'Completed your first learning session with a peer mentor.',
      unlocked_at: addHours(now, -28),
    },
    {
      id: 'ach-s-1',
      member_id: 'mem-sneha',
      badge_key: 'first_taught',
      title: 'First Lesson Taught',
      description: 'Completed your first peer mentoring session.',
      unlocked_at: addHours(now, -94),
    },
    {
      id: 'ach-s-2',
      member_id: 'mem-sneha',
      badge_key: 'first_learned',
      title: 'First Lesson Learned',
      description: 'Completed your first learning session with a peer mentor.',
      unlocked_at: addHours(now, -70),
    },
    {
      id: 'ach-ar-1',
      member_id: 'mem-arjun',
      badge_key: 'first_taught',
      title: 'First Lesson Taught',
      description: 'Completed your first peer mentoring session.',
      unlocked_at: addHours(now, -28),
    },
    {
      id: 'ach-ar-2',
      member_id: 'mem-arjun',
      badge_key: 'first_learned',
      title: 'First Lesson Learned',
      description: 'Completed your first learning session with a peer mentor.',
      unlocked_at: addHours(now, -16),
    },
  ];

  const preferences: Record<string, UserPreferences> = {
    'mem-rahul': createDefaultPreferences('mem-rahul', {
      preferred_categories: ['Design', 'Business', 'Communication'] as SkillCategory[],
      weekly_goal_sessions: 3,
      favorite_offer_ids: ['off-03'],
    }),
    'mem-priya': createDefaultPreferences('mem-priya', {
      preferred_categories: ['Music', 'Web Development', 'Languages'] as SkillCategory[],
      weekly_goal_sessions: 3,
      favorite_offer_ids: ['off-01'],
    }),
    'mem-aman': createDefaultPreferences('mem-aman', {
      preferred_categories: ['Programming', 'Web Development', 'Design'] as SkillCategory[],
      weekly_goal_sessions: 4,
    }),
    'mem-sneha': createDefaultPreferences('mem-sneha', {
      preferred_categories: ['Design', 'Mathematics', 'Business'] as SkillCategory[],
      weekly_goal_sessions: 3,
    }),
    'mem-arjun': createDefaultPreferences('mem-arjun', {
      preferred_categories: ['Programming', 'Communication', 'Music'] as SkillCategory[],
      weekly_goal_sessions: 2,
    }),
  };

  return {
    members,
    offers,
    slots,
    bookings,
    ledger,
    ratings,
    reviews,
    notifications,
    achievements,
    preferences,
  };
}
