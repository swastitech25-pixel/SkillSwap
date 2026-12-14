import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Compass,
  GraduationCap,
  ListTodo,
  PartyPopper,
  RotateCcw,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import type { Booking, Member } from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';

type CalendarMode = 'month' | 'week' | 'agenda';
type StatusFilter = 'All' | 'Upcoming' | 'Booked' | 'Completed' | 'Cancelled';

interface CalendarViewProps {
  currentMember: Member;
  bookings: Booking[];
  serverTime?: string;
  onNavigateModule: (tab: 'sessions' | 'mentor') => void;
  onCompleteSession?: (bookingId: string) => Promise<void>;
  onExploreMarketplace?: () => void;
}

interface SessionVisualTheme {
  label: string;
  cardClass: string;
  tileTintClass: string;
  dotClass: string;
  headerTintClass: string;
  icon: typeof BookOpen;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatHourLabel(hour24: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12} ${period}`;
}

function getSessionTheme(booking: Booking, currentMemberId: string): SessionVisualTheme {
  if (booking.status === 'Completed') {
    return {
      label: 'Completed',
      cardClass:
        'bg-[#EFEAF9] hover:bg-[#E5DCF6] text-[#493A73] border-[#D8CEEE] dark:bg-[#272233] dark:hover:bg-[#312A40] dark:text-[#D9CEF5] dark:border-[#3E3654]',
      tileTintClass: 'bg-[#F8F5FD] dark:bg-[#211E2A]',
      dotClass: 'bg-[#7E6BA8] dark:bg-[#A694CF]',
      headerTintClass:
        'bg-[#EFEAF9] text-[#493A73] border-[#D8CEEE] dark:bg-[#272233] dark:text-[#D9CEF5] dark:border-[#3E3654]',
      icon: CheckCircle2,
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      label: 'Cancelled',
      cardClass:
        'bg-[#FCEBEB] hover:bg-[#F8DFDF] text-[#8E3535] border-[#F0CACA] dark:bg-[#312022] dark:hover:bg-[#3C2729] dark:text-[#F2A7A7] dark:border-[#4F3134]',
      tileTintClass: 'bg-[#FDF6F6] dark:bg-[#261B1C]',
      dotClass: 'bg-[#C45555] dark:bg-[#E07A7A]',
      headerTintClass:
        'bg-[#FCEBEB] text-[#8E3535] border-[#F0CACA] dark:bg-[#312022] dark:text-[#F2A7A7] dark:border-[#4F3134]',
      icon: XCircle,
    };
  }

  const isMentor = booking.mentor_id === currentMemberId;
  if (isMentor) {
    return {
      label: 'Teaching',
      cardClass:
        'bg-[#FCECE5] hover:bg-[#F9E0D5] text-[#9A4021] border-[#F2CDBB] dark:bg-[#33221C] dark:hover:bg-[#402A22] dark:text-[#F2B59C] dark:border-[#52342A]',
      tileTintClass: 'bg-[#FEF7F4] dark:bg-[#261D19]',
      dotClass: 'bg-[#D96B43]',
      headerTintClass:
        'bg-[#FCECE5] text-[#9A4021] border-[#F2CDBB] dark:bg-[#33221C] dark:text-[#F2B59C] dark:border-[#52342A]',
      icon: GraduationCap,
    };
  }

  return {
    label: 'Learning',
    cardClass:
      'bg-[#E6F2EC] hover:bg-[#D9ECE2] text-[#1E3F35] border-[#C5DFD1] dark:bg-[#1D2D27] dark:hover:bg-[#253A32] dark:text-[#A9DEC5] dark:border-[#2E483E]',
    tileTintClass: 'bg-[#F3F9F6] dark:bg-[#1A2521]',
    dotClass: 'bg-[#1E3F35] dark:bg-[#5FA88E]',
    headerTintClass:
      'bg-[#E6F2EC] text-[#1E3F35] border-[#C5DFD1] dark:bg-[#1D2D27] dark:text-[#A9DEC5] dark:border-[#2E483E]',
    icon: BookOpen,
  };
}

interface PositionedWeekBooking {
  booking: Booking;
  startMinutes: number;
  endMinutes: number;
  lane: number;
  laneCount: number;
}

function layoutDayTimeline(dayBookings: Booking[]): PositionedWeekBooking[] {
  const items = dayBookings
    .map((booking) => {
      const start = new Date(booking.start_time);
      const startMinutes = start.getHours() * 60 + start.getMinutes();
      const duration = Math.max(booking.duration_minutes || 60, 30);
      return {
        booking,
        startMinutes,
        endMinutes: startMinutes + duration,
      };
    })
    .sort((a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes);

  const laneEnds: number[] = [];
  const placed: Array<{ booking: Booking; startMinutes: number; endMinutes: number; lane: number }> = [];

  for (const item of items) {
    let assignedLane = laneEnds.findIndex((end) => end <= item.startMinutes);
    if (assignedLane === -1) {
      assignedLane = laneEnds.length;
      laneEnds.push(item.endMinutes);
    } else {
      laneEnds[assignedLane] = item.endMinutes;
    }
    placed.push({ ...item, lane: assignedLane });
  }

  return placed.map((item) => {
    const overlapping = placed.filter(
      (other) => other.startMinutes < item.endMinutes && other.endMinutes > item.startMinutes,
    );
    const maxLane = overlapping.reduce((m, o) => Math.max(m, o.lane), 0);
    return {
      ...item,
      laneCount: maxLane + 1,
    };
  });
}

function PlannerDeskIllustration() {
  return (
    <svg viewBox="0 0 180 124" className="w-40 h-28 shrink-0 select-none" aria-hidden="true">
      <rect
        x="14"
        y="16"
        width="106"
        height="88"
        rx="16"
        className="fill-[#F2EFE9] dark:fill-[#242927] stroke-[#E6E2D8] dark:stroke-[#38403C]"
        strokeWidth="1.5"
      />
      <rect
        x="26"
        y="10"
        width="124"
        height="96"
        rx="16"
        className="fill-white dark:fill-[#1C201E] stroke-[#E6E2D8] dark:stroke-[#343B38]"
        strokeWidth="1.5"
      />
      <path
        d="M26 26 C26 17.163 33.163 10 42 10 L134 10 C142.837 10 150 17.163 150 26 L150 32 L26 32 Z"
        className="fill-[#1E3F35] dark:fill-[#2A584A]"
      />
      <circle cx="52" cy="14" r="3" className="fill-[#FAF8F5] dark:fill-[#141716]" />
      <circle cx="88" cy="14" r="3" className="fill-[#FAF8F5] dark:fill-[#141716]" />
      <circle cx="124" cy="14" r="3" className="fill-[#FAF8F5] dark:fill-[#141716]" />
      <rect x="38" y="42" width="44" height="16" rx="6" className="fill-[#E6F2EC] dark:fill-[#223930]" />
      <rect x="42" y="47" width="22" height="3" rx="1.5" className="fill-[#1E3F35] dark:fill-[#5FA88E]" />
      <rect x="88" y="42" width="50" height="16" rx="6" className="fill-[#FCECE5] dark:fill-[#3B261E]" />
      <rect x="93" y="47" width="26" height="3" rx="1.5" className="fill-[#D96B43]" />
      <rect x="38" y="64" width="60" height="16" rx="6" className="fill-[#EFEAF9] dark:fill-[#2E273D]" />
      <rect x="43" y="69" width="32" height="3" rx="1.5" className="fill-[#7E6BA8] dark:fill-[#A694CF]" />
      <rect x="104" y="64" width="34" height="16" rx="6" className="fill-[#F2EFE9] dark:fill-[#242927]" />
      <circle cx="121" cy="72" r="4.5" className="fill-[#1E3F35] dark:fill-[#5FA88E]" />
      <g transform="translate(132 76)">
        <rect x="0" y="0" width="36" height="36" rx="11" className="fill-[#D96B43]" />
        <path
          d="M11 18.5 L15.5 23 L25 13.5"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

function EmptyDayIllustration() {
  return (
    <svg viewBox="0 0 180 120" className="w-36 h-24 mx-auto select-none" aria-hidden="true">
      <circle cx="90" cy="60" r="46" className="fill-[#F2EFE9] dark:fill-[#242927]" />
      <rect
        x="48"
        y="24"
        width="84"
        height="72"
        rx="14"
        className="fill-white dark:fill-[#1C201E] stroke-[#E6E2D8] dark:stroke-[#38403C]"
        strokeWidth="1.5"
      />
      <path
        d="M48 38 C48 30.268 54.268 24 62 24 L118 24 C125.732 24 132 30.268 132 38 L132 42 L48 42 Z"
        className="fill-[#E6F2EC] dark:fill-[#223930]"
      />
      <circle cx="66" cy="33" r="3" className="fill-[#1E3F35] dark:fill-[#5FA88E]" />
      <circle cx="90" cy="33" r="3" className="fill-[#D96B43]" />
      <circle cx="114" cy="33" r="3" className="fill-[#7E6BA8]" />
      <rect x="60" y="54" width="60" height="8" rx="4" className="fill-[#F2EFE9] dark:fill-[#2A302D]" />
      <rect x="60" y="68" width="42" height="8" rx="4" className="fill-[#FCECE5] dark:fill-[#3B261E]" />
      <circle cx="126" cy="86" r="14" className="fill-[#1E3F35] dark:fill-[#2A584A]" />
      <path d="M120 86 H132 M126 80 V92" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const CONFETTI_PIECES = [
  { x: -64, y: -42, rotate: -28, color: '#1E3F35', size: 8, shape: 'circle' },
  { x: -42, y: -62, rotate: 24, color: '#D96B43', size: 9, shape: 'square' },
  { x: -16, y: -72, rotate: -14, color: '#7E6BA8', size: 7, shape: 'circle' },
  { x: 18, y: -70, rotate: 35, color: '#D96B43', size: 8, shape: 'square' },
  { x: 48, y: -56, rotate: -32, color: '#5FA88E', size: 9, shape: 'circle' },
  { x: 70, y: -34, rotate: 18, color: '#7E6BA8', size: 7, shape: 'square' },
  { x: -54, y: -12, rotate: 45, color: '#E47E58', size: 7, shape: 'square' },
  { x: 58, y: -8, rotate: -40, color: '#1E3F35', size: 8, shape: 'circle' },
];

function CelebrationBurst() {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-6 flex justify-center overflow-visible z-20"
      aria-hidden="true"
    >
      <div className="relative">
        {CONFETTI_PIECES.map((piece, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
            animate={{
              opacity: [1, 1, 0],
              x: piece.x,
              y: piece.y,
              scale: [0.4, 1.15, 0.9],
              rotate: piece.rotate,
            }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              width: piece.size,
              height: piece.size,
              backgroundColor: piece.color,
              borderRadius: piece.shape === 'circle' ? '9999px' : '2px',
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function CalendarView({
  currentMember,
  bookings,
  serverTime,
  onNavigateModule,
  onCompleteSession,
  onExploreMarketplace,
}: CalendarViewProps) {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [celebratingBookingId, setCelebratingBookingId] = useState<string | null>(null);
  const [celebrationBannerTitle, setCelebrationBannerTitle] = useState<string | null>(null);

  const prevStatusMapRef = useRef<Map<string, Booking['status']>>(new Map());

  const nowMs = useMemo(() => {
    const serverMs = serverTime ? new Date(serverTime).getTime() : 0;
    return Math.max(Date.now(), Number.isFinite(serverMs) ? serverMs : 0);
  }, [serverTime]);

  useEffect(() => {
    const prevMap = prevStatusMapRef.current;
    if (prevMap.size > 0) {
      for (const b of bookings) {
        if (prevMap.get(b.id) === 'Booked' && b.status === 'Completed') {
          setCelebratingBookingId(b.id);
          setCelebrationBannerTitle(b.skill_title);
        }
      }
    }
    const nextMap = new Map<string, Booking['status']>();
    for (const b of bookings) {
      nextMap.set(b.id, b.status);
    }
    prevStatusMapRef.current = nextMap;
  }, [bookings]);

  useEffect(() => {
    if (!celebratingBookingId) return;
    const t = window.setTimeout(() => {
      setCelebratingBookingId(null);
      setCelebrationBannerTitle(null);
    }, 3600);
    return () => window.clearTimeout(t);
  }, [celebratingBookingId]);

  const liveSelectedBooking = useMemo(() => {
    if (!selectedBooking) return null;
    return bookings.find((b) => b.id === selectedBooking.id) ?? selectedBooking;
  }, [bookings, selectedBooking]);

  const summaryCounts = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    let teaching = 0;
    let completedMinutes = 0;
    let nextUpcoming: Booking | null = null;

    for (const b of bookings) {
      const startMs = new Date(b.start_time).getTime();
      if (b.status === 'Booked' && startMs > nowMs) {
        upcoming += 1;
        if (!nextUpcoming || startMs < new Date(nextUpcoming.start_time).getTime()) {
          nextUpcoming = b;
        }
      }
      if (b.status === 'Completed') {
        completed += 1;
        completedMinutes += b.duration_minutes || 60;
      }
      if (b.mentor_id === currentMember.id && b.status !== 'Cancelled') {
        teaching += 1;
      }
    }

    return {
      upcoming,
      completed,
      teaching,
      completedHours: Math.round((completedMinutes / 60) * 10) / 10,
      nextUpcoming,
    };
  }, [bookings, currentMember.id, nowMs]);

  const filterCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      All: bookings.length,
      Upcoming: 0,
      Booked: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const b of bookings) {
      if (b.status === 'Booked') {
        counts.Booked += 1;
        if (new Date(b.start_time).getTime() > nowMs) {
          counts.Upcoming += 1;
        }
      } else if (b.status === 'Completed') {
        counts.Completed += 1;
      } else if (b.status === 'Cancelled') {
        counts.Cancelled += 1;
      }
    }
    return counts;
  }, [bookings, nowMs]);

  const filteredBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        if (statusFilter === 'All') return true;
        if (statusFilter === 'Upcoming') {
          return b.status === 'Booked' && new Date(b.start_time).getTime() > nowMs;
        }
        return b.status === statusFilter;
      })
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  }, [bookings, statusFilter, nowMs]);

  const bookingsByDayKey = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of filteredBookings) {
      const key = startOfDayKey(new Date(b.start_time));
      const existing = map.get(key) ?? [];
      existing.push(b);
      map.set(key, existing);
    }
    return map;
  }, [filteredBookings]);

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);
    const cells: Date[] = [];
    for (let i = 0; i < 42; i++) {
      cells.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const d = new Date(cursorDate);
    const day = d.getDay();
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [cursorDate]);

  const weekHourBounds = useMemo(() => {
    let minHour = 8;
    let maxHour = 21;
    for (const dayDate of weekDays) {
      const dayItems = bookingsByDayKey.get(startOfDayKey(dayDate)) ?? [];
      for (const b of dayItems) {
        const start = new Date(b.start_time);
        const startH = start.getHours();
        const endMinutes = startH * 60 + start.getMinutes() + (b.duration_minutes || 60);
        const endH = Math.ceil(endMinutes / 60);
        if (startH < minHour) minHour = Math.max(0, startH - 1);
        if (endH > maxHour) maxHour = Math.min(24, endH + 1);
      }
    }
    const hours: number[] = [];
    for (let h = minHour; h < maxHour; h++) {
      hours.push(h);
    }
    return { minHour, maxHour, hours };
  }, [weekDays, bookingsByDayKey]);

  const selectedDayBookings = useMemo(() => {
    return bookingsByDayKey.get(startOfDayKey(selectedDate)) ?? [];
  }, [bookingsByDayKey, selectedDate]);

  // Agenda chronological grouping (Today, Tomorrow, Upcoming Dates, plus Earlier Sessions if viewing past records)
  const agendaSections = useMemo(() => {
    const todayDate = new Date();
    const tomorrowDate = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      todayDate.getDate() + 1,
    );
    const todayStart = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      todayDate.getDate(),
    ).getTime();

    const todayItems: Booking[] = [];
    const tomorrowItems: Booking[] = [];
    const upcomingByDay = new Map<string, { date: Date; items: Booking[] }>();
    const earlierItems: Booking[] = [];

    for (const b of filteredBookings) {
      const d = new Date(b.start_time);
      if (sameDay(d, todayDate)) {
        todayItems.push(b);
      } else if (sameDay(d, tomorrowDate)) {
        tomorrowItems.push(b);
      } else if (d.getTime() >= todayStart) {
        const key = startOfDayKey(d);
        const group = upcomingByDay.get(key) ?? {
          date: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
          items: [],
        };
        group.items.push(b);
        upcomingByDay.set(key, group);
      } else {
        earlierItems.push(b);
      }
    }

    return {
      todayItems,
      tomorrowItems,
      upcomingGroups: Array.from(upcomingByDay.values()).sort(
        (a, b) => a.date.getTime() - b.date.getTime(),
      ),
      earlierItems: earlierItems.sort(
        (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime(),
      ),
    };
  }, [filteredBookings]);

  const stepCalendar = (dir: -1 | 1) => {
    setCursorDate((prev) => {
      const next =
        mode === 'month'
          ? new Date(prev.getFullYear(), prev.getMonth() + dir, 1)
          : new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + dir * 7);
      setSelectedDate(next);
      return next;
    });
  };

  const jumpToToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDate(now);
  };

  const handleSelectDate = (dayDate: Date) => {
    setSelectedDate(dayDate);
    if (dayDate.getMonth() !== cursorDate.getMonth() || dayDate.getFullYear() !== cursorDate.getFullYear()) {
      setCursorDate(new Date(dayDate.getFullYear(), dayDate.getMonth(), 1));
    }
  };

  const handleMarkCompletedInModal = async (booking: Booking) => {
    if (!onCompleteSession) return;
    setCompletingId(booking.id);
    try {
      await onCompleteSession(booking.id);
      setCelebratingBookingId(booking.id);
      setCelebrationBannerTitle(booking.skill_title);
    } finally {
      setCompletingId(null);
    }
  };

  const today = new Date();
  const HOUR_HEIGHT = 64;

  return (
    <div className="space-y-6">
      {/* Celebratory Toast Banner inside Planner when a session completes */}
      <AnimatePresence>
        {celebrationBannerTitle && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden rounded-2xl border border-[#D8CEEE] dark:border-[#3E3654] bg-[#EFEAF9] dark:bg-[#272233] px-5 py-3.5 flex items-center justify-between gap-4 shadow-editorial"
          >
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-[#7E6BA8] text-white flex items-center justify-center shrink-0">
                <PartyPopper className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#493A73] dark:text-[#E5DCF8]">
                  Milestone unlocked — session completed!
                </p>
                <p className="text-xs text-[#64558E] dark:text-[#BFB2DE]">
                  “{celebrationBannerTitle}” is now marked completed in your learning journey.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCelebrationBannerTitle(null)}
              aria-label="Dismiss celebration"
              className="p-1.5 rounded-lg text-[#64558E] dark:text-[#BFB2DE] hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Planner Hero Header + Summary Cards */}
      <section className="rounded-3xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 sm:p-7 shadow-editorial">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#D96B43]">
              Student Learning Planner · A little learning goes a long way!
            </p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC] text-balance">
              Your Learning Journey
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
              Make time for skills, growth and new connections.
            </p>
          </div>

          <div className="hidden sm:flex items-center justify-end">
            <PlannerDeskIllustration />
          </div>
        </div>

        {/* 3 Summary KPI Cards */}
        <div className="mt-6 pt-6 border-t border-[#E6E2D8] dark:border-[#2E3431] grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter('Upcoming')}
            className="text-left rounded-2xl bg-[#F3F9F6] dark:bg-[#1A2521] border border-[#CFE1D7]/70 dark:border-[#2E483E] p-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#1E3F35] dark:text-[#A9DEC5]">
                Upcoming Sessions
              </span>
              <span className="h-8 w-8 rounded-xl bg-white/80 dark:bg-[#243931] text-[#1E3F35] dark:text-[#A9DEC5] inline-flex items-center justify-center">
                <CalendarDays className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 font-mono-tabular text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              {summaryCounts.upcoming}
            </p>
            <p className="mt-1 text-xs text-[#4C645C] dark:text-[#8FB5A4] truncate">
              {summaryCounts.nextUpcoming
                ? `Next: ${new Date(summaryCounts.nextUpcoming.start_time).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })} · ${new Date(summaryCounts.nextUpcoming.start_time).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}`
                : 'Ready to plan your next workshop'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Completed')}
            className="text-left rounded-2xl bg-[#F6F3FC] dark:bg-[#221E2D] border border-[#DCD3EE]/80 dark:border-[#3E3654] p-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#493A73] dark:text-[#D9CEF5]">
                Completed Sessions
              </span>
              <span className="h-8 w-8 rounded-xl bg-white/80 dark:bg-[#302A40] text-[#493A73] dark:text-[#D9CEF5] inline-flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 font-mono-tabular text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              {summaryCounts.completed}
            </p>
            <p className="mt-1 text-xs text-[#64558E] dark:text-[#BFB2DE] font-mono-tabular">
              {summaryCounts.completedHours}h of peer learning logged
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className="text-left rounded-2xl bg-[#FEF5F1] dark:bg-[#2B1E1A] border border-[#F3D3C5]/80 dark:border-[#52342A] p-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9A4021] dark:text-[#F2B59C]">
                Teaching Sessions
              </span>
              <span className="h-8 w-8 rounded-xl bg-white/80 dark:bg-[#3C2821] text-[#D96B43] inline-flex items-center justify-center">
                <GraduationCap className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 font-mono-tabular text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              {summaryCounts.teaching}
            </p>
            <p className="mt-1 text-xs text-[#9A4021]/85 dark:text-[#E5B09B]">
              Workshops shared as a peer mentor
            </p>
          </button>
        </div>
      </section>

      {/* 2. Filters, Colour Legend & 3-Way View Switcher (Monthly / Weekly / Agenda) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#F2EFE9] dark:bg-[#1C201E] p-1 rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431]">
          {(['All', 'Upcoming', 'Booked', 'Completed', 'Cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                statusFilter === st
                  ? 'bg-white dark:bg-[#2A584A] text-[#1C1C1A] dark:text-white shadow-sm'
                  : 'text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC]'
              }`}
            >
              <span>{st}</span>
              <span className="font-mono-tabular opacity-70">{filterCounts[st]}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1E3F35] dark:bg-[#5FA88E]" />
              Learning
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D96B43]" />
              Teaching
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7E6BA8] dark:bg-[#A694CF]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C45555] dark:bg-[#E07A7A]" />
              Cancelled
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#F2EFE9] dark:bg-[#1C201E] p-1 rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431]">
            <button
              type="button"
              onClick={() => setMode('month')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                mode === 'month'
                  ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A] shadow-sm'
                  : 'text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC]'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setMode('week')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                mode === 'week'
                  ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A] shadow-sm'
                  : 'text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setMode('agenda')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                mode === 'agenda'
                  ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A] shadow-sm'
                  : 'text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC]'
              }`}
            >
              <ListTodo className="h-3.5 w-3.5" />
              Agenda
            </button>
          </div>
        </div>
      </div>

      {/* 3. Main Planner Canvas (Distinct Monthly Tiles + Day Panel | Weekly Columns | Agenda Stream) */}
      <AnimatePresence mode="wait">
        {mode === 'month' && (
          <motion.div
            key={`month-view-${cursorDate.getFullYear()}-${cursorDate.getMonth()}`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            {/* LEFT 8 COLS: Warm Rounded Floating Tile Calendar */}
            <div className="lg:col-span-8 rounded-3xl bg-[#F3EFE6] dark:bg-[#181C1A] p-4 sm:p-5 border border-[#E6E2D8] dark:border-[#2E3431]">
              {/* Month Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 px-1">
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    {cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </h2>
                  <button
                    type="button"
                    onClick={jumpToToday}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-[#242927] text-[#1E3F35] dark:text-[#A9DEC5] border border-[#E6E2D8] dark:border-[#343B38] hover:bg-[#E6F2EC] dark:hover:bg-[#2D3B35] transition-colors shadow-xs whitespace-nowrap"
                  >
                    Today
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepCalendar(-1)}
                    aria-label="Previous month"
                    className="p-2 rounded-xl bg-white dark:bg-[#242927] border border-[#E6E2D8] dark:border-[#343B38] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#FAF8F5] dark:hover:bg-[#2E3431] transition-colors shadow-xs"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepCalendar(1)}
                    aria-label="Next month"
                    className="p-2 rounded-xl bg-white dark:bg-[#242927] border border-[#E6E2D8] dark:border-[#343B38] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#FAF8F5] dark:hover:bg-[#2E3431] transition-colors shadow-xs"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-2 sm:gap-2.5 mb-2 text-center text-xs font-semibold text-[#66645E] dark:text-[#A6A39B]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    <span className="hidden sm:inline">{d}</span>
                    <span className="sm:hidden">{d.slice(0, 1)}</span>
                  </div>
                ))}
              </div>

              {/* Desktop & Tablet Separated Soft-Tinted Date Tiles */}
              <div className="hidden md:grid grid-cols-7 gap-2.5">
                {monthDays.map((dayDate) => {
                  const isCurrentMonth = dayDate.getMonth() === cursorDate.getMonth();
                  const isToday = sameDay(dayDate, today);
                  const isSelected = sameDay(dayDate, selectedDate);
                  const dayBookings = bookingsByDayKey.get(startOfDayKey(dayDate)) ?? [];
                  const primaryTheme =
                    dayBookings.length > 0
                      ? getSessionTheme(dayBookings[0], currentMember.id)
                      : null;

                  const tileBg = !isCurrentMonth
                    ? 'bg-[#EAE6DC]/55 dark:bg-[#141716]/65 opacity-55'
                    : isSelected
                      ? 'bg-[#FFFDF9] dark:bg-[#232825] ring-2 ring-[#D96B43] shadow-md -translate-y-0.5'
                      : primaryTheme
                        ? `${primaryTheme.tileTintClass} hover:shadow-md hover:-translate-y-0.5`
                        : 'bg-[#FFFDF9] dark:bg-[#1E2321] hover:bg-[#FAF6EE] dark:hover:bg-[#252B28] hover:-translate-y-0.5 hover:shadow-sm';

                  return (
                    <div
                      key={dayDate.toISOString()}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectDate(dayDate)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectDate(dayDate);
                        }
                      }}
                      aria-label={`${dayDate.toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                      })}, ${dayBookings.length} sessions`}
                      className={`min-h-[126px] rounded-2xl p-2.5 flex flex-col cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3F35] ${tileBg}`}
                    >
                      {/* Date Badge + Activity Dots */}
                      <div className="flex items-center justify-between gap-1 mb-2">
                        <span
                          className={`font-mono-tabular text-xs font-semibold w-7 h-7 inline-flex items-center justify-center rounded-full transition-colors ${
                            isToday
                              ? 'bg-[#1E3F35] text-white dark:bg-[#2F6B57] ring-4 ring-[#1E3F35]/15'
                              : isSelected
                                ? 'bg-[#D96B43] text-white'
                                : 'text-[#1C1C1A] dark:text-[#F3F1EC]'
                          }`}
                        >
                          {dayDate.getDate()}
                        </span>

                        {dayBookings.length > 0 && (
                          <span className="flex items-center gap-1">
                            {dayBookings.slice(0, 3).map((b) => (
                              <span
                                key={b.id}
                                className={`h-2 w-2 rounded-full ${
                                  getSessionTheme(b, currentMember.id).dotClass
                                }`}
                              />
                            ))}
                          </span>
                        )}
                      </div>

                      {/* Colourful Rounded Event Cards Inside Date Tile */}
                      <div className="space-y-1.5 flex-1">
                        {dayBookings.slice(0, 2).map((b) => {
                          const theme = getSessionTheme(b, currentMember.id);
                          const Icon = theme.icon;
                          const timeLabel = new Date(b.start_time).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          });
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectDate(dayDate);
                                setSelectedBooking(b);
                              }}
                              className={`w-full text-left px-2 py-1.5 rounded-xl border transition-all duration-150 hover:scale-[1.02] ${theme.cardClass}`}
                            >
                              <div className="flex items-center gap-1 text-[10px] font-mono-tabular font-semibold">
                                <Icon className="h-3 w-3 shrink-0" />
                                <span className="truncate">{timeLabel}</span>
                              </div>
                              <p className="mt-0.5 text-[11px] font-semibold leading-tight truncate">
                                {b.skill_title}
                              </p>
                            </button>
                          );
                        })}

                        {dayBookings.length > 2 && (
                          <p className="px-1.5 text-[10px] font-semibold text-[#D96B43]">
                            +{dayBookings.length - 2} more in panel
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Soft-Tile Date Picker */}
              <div className="md:hidden grid grid-cols-7 gap-1.5">
                {monthDays.map((dayDate) => {
                  const isCurrentMonth = dayDate.getMonth() === cursorDate.getMonth();
                  const isToday = sameDay(dayDate, today);
                  const isSelected = sameDay(dayDate, selectedDate);
                  const dayItems = bookingsByDayKey.get(startOfDayKey(dayDate)) ?? [];

                  return (
                    <button
                      key={dayDate.toISOString()}
                      type="button"
                      onClick={() => handleSelectDate(dayDate)}
                      className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-all ${
                        isSelected
                          ? 'bg-[#D96B43] text-white shadow-sm'
                          : isToday
                            ? 'bg-[#1E3F35] text-white dark:bg-[#2F6B57]'
                            : !isCurrentMonth
                              ? 'bg-[#EAE6DC]/50 dark:bg-[#141716]/50 text-[#66645E]/40'
                              : dayItems.length > 0
                                ? 'bg-[#FFFDF9] dark:bg-[#1E2321] text-[#1C1C1A] dark:text-[#F3F1EC] ring-1 ring-[#CFE1D7] dark:ring-[#2E483E]'
                                : 'bg-[#FFFDF9]/85 dark:bg-[#1E2321]/85 text-[#1C1C1A] dark:text-[#F3F1EC]'
                      }`}
                    >
                      <span className="font-mono-tabular text-xs font-semibold">
                        {dayDate.getDate()}
                      </span>
                      <span className="flex items-center gap-0.5 h-1.5">
                        {dayItems.slice(0, 3).map((b) => (
                          <span
                            key={b.id}
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected || isToday
                                ? 'bg-white'
                                : getSessionTheme(b, currentMember.id).dotClass
                            }`}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT 4 COLS: Selected-Day Side Panel */}
            <aside className="lg:col-span-4 rounded-3xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 sm:p-6 shadow-editorial lg:sticky lg:top-24 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E6E2D8] dark:border-[#2E3431]">
                <div>
                  <p className="text-xs font-medium text-[#D96B43]">
                    {sameDay(selectedDate, today)
                      ? 'Today · Day Spotlight'
                      : 'Selected Day · Planner'}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    {selectedDate.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </h3>
                  <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                    {selectedDayBookings.length === 0
                      ? '0 scheduled sessions'
                      : `${selectedDayBookings.length} scheduled session${
                          selectedDayBookings.length === 1 ? '' : 's'
                        }`}
                  </p>
                </div>

                <span
                  className={`h-10 w-10 rounded-2xl font-mono-tabular text-sm font-semibold inline-flex items-center justify-center shrink-0 ${
                    sameDay(selectedDate, today)
                      ? 'bg-[#1E3F35] text-white dark:bg-[#2F6B57]'
                      : 'bg-[#F2EFE9] dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC]'
                  }`}
                >
                  {selectedDate.getDate()}
                </span>
              </div>

              {selectedDayBookings.length === 0 ? (
                <div className="py-5 text-center space-y-3">
                  <EmptyDayIllustration />
                  <div>
                    <p className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Open study day
                    </p>
                    <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
                      No sessions on this date. A little learning goes a long way — pick a workshop or check your full schedule!
                    </p>
                  </div>
                  <div className="pt-2 flex flex-col gap-2">
                    {onExploreMarketplace && (
                      <button
                        type="button"
                        onClick={onExploreMarketplace}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white transition-colors"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Explore Skills
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigateModule('sessions')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors"
                    >
                      <span>Go to My Sessions</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-0.5">
                    {selectedDayBookings.map((b) => {
                      const theme = getSessionTheme(b, currentMember.id);
                      const Icon = theme.icon;
                      const isMentor = b.mentor_id === currentMember.id;
                      const mentorName = b.mentor_name ?? 'Mentor';
                      const partnerName = isMentor
                        ? (b.learner_name ?? 'Learner')
                        : mentorName;
                      const partnerAvatar = isMentor ? b.learner_avatar : b.mentor_avatar;

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className={`w-full text-left p-3.5 rounded-2xl border transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm ${theme.cardClass}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                            <span className="inline-flex items-center gap-1.5">
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              {theme.label} · {b.status}
                            </span>
                            <span className="font-mono-tabular opacity-85">{b.id}</span>
                          </div>

                          <p className="mt-1.5 text-sm font-semibold leading-snug">
                            {b.skill_title}
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar src={partnerAvatar} name={partnerName} size="sm" />
                              <span className="truncate opacity-90">
                                {isMentor ? `Learner: ${partnerName}` : `Mentor: ${mentorName}`}
                              </span>
                            </div>
                            <span className="font-mono-tabular font-medium shrink-0">
                              {new Date(b.start_time).toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-[#E6E2D8] dark:border-[#2E3431] flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateModule('sessions')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white transition-colors"
                    >
                      <span>Open My Sessions</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    {selectedDayBookings.some((b) => b.mentor_id === currentMember.id) && (
                      <button
                        type="button"
                        onClick={() => onNavigateModule('mentor')}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors"
                      >
                        <span>Open Mentor Desk</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </motion.div>
        )}

        {/* 3B. WEEKLY INTERACTIVE COLUMN PLANNER */}
        {mode === 'week' && (
          <motion.div
            key={`week-view-${startOfDayKey(weekDays[0])}`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl bg-[#F3EFE6] dark:bg-[#181C1A] p-4 sm:p-5 border border-[#E6E2D8] dark:border-[#2E3431] space-y-4"
          >
            {/* Week Navigation Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} –{' '}
                  {weekDays[6].toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h2>
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-[#242927] text-[#1E3F35] dark:text-[#A9DEC5] border border-[#E6E2D8] dark:border-[#343B38] hover:bg-[#E6F2EC] dark:hover:bg-[#2D3B35] transition-colors shadow-xs"
                >
                  Today
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepCalendar(-1)}
                  aria-label="Previous week"
                  className="p-2 rounded-xl bg-white dark:bg-[#242927] border border-[#E6E2D8] dark:border-[#343B38] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#FAF8F5] dark:hover:bg-[#2E3431] transition-colors shadow-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepCalendar(1)}
                  aria-label="Next week"
                  className="p-2 rounded-xl bg-white dark:bg-[#242927] border border-[#E6E2D8] dark:border-[#343B38] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#FAF8F5] dark:hover:bg-[#2E3431] transition-colors shadow-xs"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Desktop & Tablet Separated Vertical Day Columns */}
            <div className="hidden md:block overflow-x-auto pb-1">
              <div className="min-w-[840px] space-y-2.5">
                {/* Floating Day Column Headers */}
                <div className="grid grid-cols-[60px_repeat(7,minmax(0,1fr))] gap-2.5">
                  <div className="flex items-end justify-end pb-2 pr-1 text-[11px] font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                    Time
                  </div>
                  {weekDays.map((dayDate) => {
                    const isToday = sameDay(dayDate, today);
                    const count = (bookingsByDayKey.get(startOfDayKey(dayDate)) ?? []).length;
                    return (
                      <div
                        key={dayDate.toISOString()}
                        className={`rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1 transition-colors ${
                          isToday
                            ? 'bg-[#E6F2EC] dark:bg-[#1D2D27] ring-1 ring-[#1E3F35]/25 dark:ring-[#5FA88E]/30'
                            : 'bg-[#FFFDF9] dark:bg-[#1E2321]'
                        }`}
                      >
                        <span className="text-[11px] font-medium text-[#66645E] dark:text-[#A6A39B]">
                          {dayDate.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span
                          className={`font-mono-tabular text-xs font-semibold w-7 h-7 inline-flex items-center justify-center rounded-full ${
                            isToday
                              ? 'bg-[#1E3F35] text-white dark:bg-[#2F6B57]'
                              : 'text-[#1C1C1A] dark:text-[#F3F1EC]'
                          }`}
                        >
                          {dayDate.getDate()}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                          {count > 0 ? `${count} slot${count === 1 ? '' : 's'}` : 'Open'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Vertical Time Slots & Floating Day Columns */}
                <div className="grid grid-cols-[60px_repeat(7,minmax(0,1fr))] gap-2.5">
                  {/* Left Time Gutter */}
                  <div>
                    {weekHourBounds.hours.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_HEIGHT }}
                        className="pr-2 pt-1 text-right font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B]"
                      >
                        {formatHourLabel(hour)}
                      </div>
                    ))}
                  </div>

                  {/* 7 Independent Rounded Day Column Cards */}
                  {weekDays.map((dayDate) => {
                    const isToday = sameDay(dayDate, today);
                    const dayItems = bookingsByDayKey.get(startOfDayKey(dayDate)) ?? [];
                    const positioned = layoutDayTimeline(dayItems);
                    const timelineStartMinutes = weekHourBounds.minHour * 60;
                    const nowMinutes = today.getHours() * 60 + today.getMinutes();
                    const showNowLine =
                      isToday &&
                      nowMinutes >= timelineStartMinutes &&
                      nowMinutes <= weekHourBounds.maxHour * 60;
                    const nowTopPx = ((nowMinutes - timelineStartMinutes) / 60) * HOUR_HEIGHT;

                    return (
                      <div
                        key={dayDate.toISOString()}
                        style={{ height: weekHourBounds.hours.length * HOUR_HEIGHT }}
                        className={`relative rounded-2xl overflow-hidden border ${
                          isToday
                            ? 'bg-[#FCFDFC] dark:bg-[#1B2320] border-[#CFE1D7] dark:border-[#2E483E]'
                            : 'bg-[#FFFDF9] dark:bg-[#1E2321] border-[#E6E2D8]/80 dark:border-[#2E3431]'
                        }`}
                      >
                        {weekHourBounds.hours.map((hour) => (
                          <div
                            key={hour}
                            style={{ height: HOUR_HEIGHT }}
                            className="border-b border-dashed border-[#E6E2D8]/65 dark:border-[#2E3431]/65"
                          />
                        ))}

                        {showNowLine && (
                          <div
                            style={{ top: nowTopPx }}
                            className="absolute inset-x-0 z-10 pointer-events-none flex items-center"
                          >
                            <span className="h-2.5 w-2.5 -ml-1 rounded-full bg-[#D96B43] shadow-xs" />
                            <span className="flex-1 h-[2px] bg-[#D96B43]/85" />
                          </div>
                        )}

                        {positioned.map(({ booking, startMinutes, endMinutes, lane, laneCount }) => {
                          const topPx = Math.max(
                            3,
                            ((startMinutes - timelineStartMinutes) / 60) * HOUR_HEIGHT,
                          );
                          const rawHeight = ((endMinutes - startMinutes) / 60) * HOUR_HEIGHT;
                          const heightPx = Math.max(rawHeight - 6, 58);
                          const widthPct = 100 / laneCount;
                          const leftPct = lane * widthPct;

                          const theme = getSessionTheme(booking, currentMember.id);
                          const Icon = theme.icon;
                          const isMentor = booking.mentor_id === currentMember.id;
                          const partnerName = isMentor
                            ? (booking.learner_name ?? 'Learner')
                            : (booking.mentor_name ?? 'Mentor');
                          const timeLabel = new Date(booking.start_time).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          });

                          return (
                            <button
                              key={booking.id}
                              type="button"
                              onClick={() => setSelectedBooking(booking)}
                              style={{
                                top: topPx,
                                height: heightPx,
                                left: `calc(${leftPct}% + 4px)`,
                                width: `calc(${widthPct}% - 8px)`,
                              }}
                              className={`absolute z-10 text-left px-2.5 py-2 rounded-2xl border shadow-xs flex flex-col justify-between overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3F35] ${theme.cardClass}`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1 text-[10px] font-medium">
                                  <span className="inline-flex items-center gap-1 font-mono-tabular truncate">
                                    <Icon className="h-3 w-3 shrink-0" />
                                    {timeLabel}
                                  </span>
                                  <span className="shrink-0 opacity-85">{booking.status}</span>
                                </div>
                                <p className="mt-0.5 text-[11px] font-semibold leading-tight truncate">
                                  {booking.skill_title}
                                </p>
                              </div>
                              <p className="text-[10px] opacity-80 truncate">
                                {isMentor ? `With ${partnerName}` : `Mentor: ${partnerName}`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Mobile Weekly Cards */}
            <div className="md:hidden space-y-2.5">
              {weekDays.map((dayDate) => {
                const isToday = sameDay(dayDate, today);
                const dayItems = bookingsByDayKey.get(startOfDayKey(dayDate)) ?? [];
                return (
                  <div
                    key={dayDate.toISOString()}
                    className={`rounded-2xl p-3.5 border space-y-2.5 ${
                      isToday
                        ? 'bg-[#FCFDFC] dark:bg-[#1B2320] border-[#CFE1D7] dark:border-[#2E483E]'
                        : 'bg-[#FFFDF9] dark:bg-[#1E2321] border-[#E6E2D8] dark:border-[#2E3431]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-mono-tabular text-xs font-semibold w-7 h-7 inline-flex items-center justify-center rounded-full ${
                            isToday
                              ? 'bg-[#1E3F35] text-white dark:bg-[#2F6B57]'
                              : 'bg-[#F2EFE9] dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC]'
                          }`}
                        >
                          {dayDate.getDate()}
                        </span>
                        <span className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                          {dayDate.toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                        {dayItems.length} session{dayItems.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {dayItems.length > 0 ? (
                      <div className="space-y-2">
                        {dayItems.map((b) => {
                          const theme = getSessionTheme(b, currentMember.id);
                          const Icon = theme.icon;
                          const isMentor = b.mentor_id === currentMember.id;
                          const partnerName = isMentor
                            ? (b.learner_name ?? 'Learner')
                            : (b.mentor_name ?? 'Mentor');
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              className={`w-full text-left p-3 rounded-xl border transition-all ${theme.cardClass}`}
                            >
                              <div className="flex items-center justify-between text-xs font-medium">
                                <span className="inline-flex items-center gap-1.5">
                                  <Icon className="h-3.5 w-3.5" />
                                  {theme.label} · {b.status}
                                </span>
                                <span className="font-mono-tabular">
                                  {new Date(b.start_time).toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="mt-1 text-sm font-semibold">{b.skill_title}</p>
                              <p className="mt-0.5 text-xs opacity-85">
                                {isMentor ? `Learner: ${partnerName}` : `Mentor: ${partnerName}`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                        Open study day — no sessions scheduled.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* 3C. CHRONOLOGICAL AGENDA VIEW (Today / Tomorrow / Upcoming Dates + Earlier) */}
        {mode === 'agenda' && (
          <motion.div
            key={`agenda-view-${statusFilter}`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl bg-[#F3EFE6] dark:bg-[#181C1A] p-5 sm:p-6 border border-[#E6E2D8] dark:border-[#2E3431] space-y-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Chronological Learning Agenda
                </h2>
                <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Grouped by Today, Tomorrow, and Upcoming Dates from your live session bookings.
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                {filteredBookings.length} matching session{filteredBookings.length === 1 ? '' : 's'}
              </span>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1C201E] border border-[#E6E2D8] dark:border-[#2E3431] p-8 text-center space-y-3">
                <EmptyDayIllustration />
                <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  No {statusFilter === 'All' ? '' : `${statusFilter.toLowerCase()} `}sessions in your agenda
                </h3>
                <p className="text-sm text-[#66645E] dark:text-[#A6A39B] max-w-md mx-auto">
                  A little learning goes a long way! Explore workshops in the Marketplace or switch filters.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  {statusFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter('All')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Show All Sessions
                    </button>
                  )}
                  {onExploreMarketplace && (
                    <button
                      type="button"
                      onClick={onExploreMarketplace}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Explore Skills
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Today Group */}
                {agendaSections.todayItems.length > 0 && (
                  <AgendaGroupSection
                    title="Today"
                    subtitle={today.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                    accentIcon="today"
                    items={agendaSections.todayItems}
                    currentMemberId={currentMember.id}
                    onSelectBooking={setSelectedBooking}
                  />
                )}

                {/* Tomorrow Group */}
                {agendaSections.tomorrowItems.length > 0 && (
                  <AgendaGroupSection
                    title="Tomorrow"
                    subtitle={new Date(
                      today.getFullYear(),
                      today.getMonth(),
                      today.getDate() + 1,
                    ).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                    accentIcon="tomorrow"
                    items={agendaSections.tomorrowItems}
                    currentMemberId={currentMember.id}
                    onSelectBooking={setSelectedBooking}
                  />
                )}

                {/* Upcoming Dates Groups */}
                {agendaSections.upcomingGroups.map((group) => (
                  <AgendaGroupSection
                    key={startOfDayKey(group.date)}
                    title={group.date.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                    subtitle="Upcoming"
                    accentIcon="upcoming"
                    items={group.items}
                    currentMemberId={currentMember.id}
                    onSelectBooking={setSelectedBooking}
                  />
                ))}

                {/* Historical / Earlier Sessions if matching active filter */}
                {agendaSections.earlierItems.length > 0 && (
                  <AgendaGroupSection
                    title="Earlier Sessions"
                    subtitle="Recent history"
                    accentIcon="earlier"
                    items={agendaSections.earlierItems}
                    currentMemberId={currentMember.id}
                    onSelectBooking={setSelectedBooking}
                  />
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected Session Detail Popover / Modal */}
      <AnimatePresence>
        {liveSelectedBooking && (() => {
          const theme = getSessionTheme(liveSelectedBooking, currentMember.id);
          const Icon = theme.icon;
          const isMentor = liveSelectedBooking.mentor_id === currentMember.id;
          const canCompleteNow =
            Boolean(onCompleteSession) &&
            isMentor &&
            liveSelectedBooking.status === 'Booked' &&
            new Date(liveSelectedBooking.start_time).getTime() <= nowMs;
          const isCelebrating = celebratingBookingId === liveSelectedBooking.id;

          return (
            <motion.div
              key={liveSelectedBooking.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
              role="dialog"
              aria-modal="true"
              onClick={() => setSelectedBooking(null)}
            >
              <motion.div
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md rounded-3xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] overflow-hidden shadow-2xl"
              >
                {isCelebrating && <CelebrationBurst />}

                <div className={`px-6 py-5 border-b ${theme.headerTintClass}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <Icon className="h-3.5 w-3.5" />
                        <span>{theme.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{liveSelectedBooking.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{liveSelectedBooking.status}</span>
                      </div>
                      <h3 className="mt-1.5 font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {liveSelectedBooking.skill_title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(null)}
                      aria-label="Close session detail"
                      className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {isCelebrating && (
                    <div className="rounded-xl border border-[#D8CEEE] dark:border-[#3E3654] bg-[#EFEAF9] dark:bg-[#272233] px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-[#493A73] dark:text-[#E5DCF8]">
                      <PartyPopper className="h-4 w-4 shrink-0" />
                      <span>Great session! Teaching credits have been added to your wallet.</span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] dark:bg-[#242927] p-3.5 border border-[#E6E2D8] dark:border-[#2E3431]">
                    <Avatar
                      src={
                        isMentor
                          ? liveSelectedBooking.learner_avatar
                          : liveSelectedBooking.mentor_avatar
                      }
                      name={
                        isMentor
                          ? (liveSelectedBooking.learner_name ?? 'Learner')
                          : (liveSelectedBooking.mentor_name ?? 'Mentor')
                      }
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                        {isMentor ? 'You are Mentoring' : 'You are Learning from'}
                      </p>
                      <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                        {isMentor
                          ? liveSelectedBooking.learner_name
                          : liveSelectedBooking.mentor_name}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs text-[#1C1C1A] dark:text-[#E5E2DC]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#66645E] dark:text-[#A6A39B]">
                        <CalendarIcon className="h-3.5 w-3.5" /> Date
                      </span>
                      <span className="font-mono-tabular font-medium">
                        {new Date(liveSelectedBooking.start_time).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#66645E] dark:text-[#A6A39B]">
                        <Clock className="h-3.5 w-3.5" /> Window
                      </span>
                      <span className="font-mono-tabular font-medium">
                        {new Date(liveSelectedBooking.start_time).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}{' '}
                        –{' '}
                        {new Date(liveSelectedBooking.end_time).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}{' '}
                        ({liveSelectedBooking.duration_minutes}m)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#66645E] dark:text-[#A6A39B]">
                        <Coins className="h-3.5 w-3.5 text-[#D96B43]" /> Credits
                      </span>
                      <span className="font-mono-tabular font-semibold">
                        {liveSelectedBooking.credit_cost} credits
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(null)}
                      className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors"
                    >
                      Close
                    </button>

                    {canCompleteNow && (
                      <button
                        type="button"
                        disabled={completingId === liveSelectedBooking.id}
                        onClick={() => void handleMarkCompletedInModal(liveSelectedBooking)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#D96B43] hover:bg-[#C25C36] disabled:opacity-60 text-white transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {completingId === liveSelectedBooking.id
                          ? 'Completing...'
                          : 'Mark Completed'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const target = isMentor ? 'mentor' : 'sessions';
                        setSelectedBooking(null);
                        onNavigateModule(target);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white transition-colors"
                    >
                      <span>{isMentor ? 'Open Mentor Desk' : 'Open My Sessions'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

interface AgendaGroupSectionProps {
  title: string;
  subtitle: string;
  accentIcon: 'today' | 'tomorrow' | 'upcoming' | 'earlier';
  items: Booking[];
  currentMemberId: string;
  onSelectBooking: (booking: Booking) => void;
}

function AgendaGroupSection({
  title,
  subtitle,
  accentIcon,
  items,
  currentMemberId,
  onSelectBooking,
}: AgendaGroupSectionProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-7 w-7 rounded-xl inline-flex items-center justify-center ${
              accentIcon === 'today'
                ? 'bg-[#1E3F35] text-white dark:bg-[#2F6B57]'
                : accentIcon === 'tomorrow'
                  ? 'bg-[#D96B43] text-white'
                  : 'bg-white dark:bg-[#242927] text-[#66645E] dark:text-[#A6A39B] border border-[#E6E2D8] dark:border-[#343B38]'
            }`}
          >
            {accentIcon === 'today' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <CalendarDays className="h-3.5 w-3.5" />
            )}
          </span>
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] leading-none">
              {title}
            </h3>
            <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">{subtitle}</p>
          </div>
        </div>
        <span className="text-xs font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
          {items.length} session{items.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((b) => {
          const theme = getSessionTheme(b, currentMemberId);
          const Icon = theme.icon;
          const isMentor = b.mentor_id === currentMemberId;
          const mentorName = b.mentor_name ?? 'Mentor';
          const partnerName = isMentor ? (b.learner_name ?? 'Learner') : mentorName;
          const partnerAvatar = isMentor ? b.learner_avatar : b.mentor_avatar;
          const start = new Date(b.start_time);
          const end = new Date(b.end_time);

          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBooking(b)}
              className={`text-left rounded-2xl border p-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md flex items-start gap-3.5 ${theme.cardClass}`}
            >
              <Avatar src={partnerAvatar} name={partnerName} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {theme.label} · {b.status}
                  </span>
                  <span className="font-mono-tabular opacity-85">{b.id}</span>
                </div>

                <h4 className="mt-1 text-sm font-semibold leading-snug truncate">
                  {b.skill_title}
                </h4>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-90">
                  <span className="font-mono-tabular font-medium">
                    {start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ·{' '}
                    {start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} –{' '}
                    {end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                  <span>·</span>
                  <span className="truncate">
                    {isMentor ? `Learner: ${partnerName}` : `Mentor: ${mentorName}`}
                  </span>
                  <span>·</span>
                  <span className="font-mono-tabular">{b.credit_cost} cr</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
