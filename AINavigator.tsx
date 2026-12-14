import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X, Compass, ArrowRight } from 'lucide-react';
import type {
  Achievement,
  Booking,
  Member,
  RecommendationItem,
  SkillOffer,
} from '../types/skillswap.ts';

export type NavTab =
  | 'dashboard'
  | 'marketplace'
  | 'wallet'
  | 'sessions'
  | 'mentor'
  | 'calendar'
  | 'leaderboard'
  | 'analytics'
  | 'profile'
  | 'settings';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  action?: { label: string; onClick: () => void };
  confirmOffer?: SkillOffer;
}

interface AINavigatorProps {
  currentMember: Member;
  offers: SkillOffer[];
  bookings: Booking[];
  recommendations: RecommendationItem[];
  achievements: Achievement[];
  lastError: string | null;
  onNavigate: (tab: NavTab) => void;
  onSelectOfferToBook: (offer: SkillOffer) => void;
}

const WELCOME_MESSAGE =
  "Hi! I'm your SkillSwap AI Navigator. I can help you find skills, book sessions, understand your credits and navigate the platform.";

const SUGGESTED_QUESTIONS = [
  'What is my credit balance?',
  'Find affordable skills for me',
  'Show my upcoming bookings',
  'How do cancellation refunds work?',
  'Why might a booking fail?',
];

export function AINavigator({
  currentMember,
  offers,
  bookings,
  recommendations,
  achievements,
  lastError,
  onNavigate,
  onSelectOfferToBook,
}: AINavigatorProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: WELCOME_MESSAGE,
    },
  ]);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, typing, open]);

  // Reset contextual greeting note when switching demo members
  useEffect(() => {
    setMessages([
      {
        id: `welcome-${currentMember.id}`,
        sender: 'assistant',
        text: `${WELCOME_MESSAGE} Currently viewing as ${currentMember.name} (${currentMember.balance} credits).`,
      },
    ]);
  }, [currentMember.id, currentMember.name, currentMember.balance]);

  const generateReply = (rawQuery: string): Omit<ChatMessage, 'id' | 'sender'> => {
    const q = rawQuery.toLowerCase().trim();

    // A. Navigation intents
    if (q.includes('marketplace') || q.includes('explore skills') || q.includes('browse')) {
      return {
        text: 'Opening the Skill Marketplace where you can search, filter by category or difficulty, and browse 14+ peer workshops.',
        action: { label: 'Open Marketplace', onClick: () => onNavigate('marketplace') },
      };
    }
    if (q.includes('wallet') || q.includes('ledger') || q.includes('csv')) {
      return {
        text: `Your Credit Wallet currently holds ${currentMember.balance} credits. You can inspect every signed transaction or export your ledger to CSV.`,
        action: { label: 'Go to Credit Wallet', onClick: () => onNavigate('wallet') },
      };
    }
    if (q.includes('mentor desk') || q.includes('become a mentor') || q.includes('teach') || q.includes('publish')) {
      return {
        text: 'In Mentor Desk, you can publish a new skill offer (1–5 credits, 30 or 60 min) and mark started sessions completed to earn teaching rewards.',
        action: { label: 'Open Mentor Desk', onClick: () => onNavigate('mentor') },
      };
    }
    if (q.includes('calendar') || q.includes('schedule')) {
      return {
        text: 'Your interactive Calendar displays all learning and mentoring sessions in Monthly and Weekly views.',
        action: { label: 'Show Calendar', onClick: () => onNavigate('calendar') },
      };
    }
    if (q.includes('leaderboard') || q.includes('top mentor')) {
      return {
        text: 'The Top Mentors Leaderboard ranks peers by completed teaching sessions, verified ratings, and teaching hours.',
        action: { label: 'Show Leaderboard', onClick: () => onNavigate('leaderboard') },
      };
    }
    if (q.includes('analytic') || q.includes('stats') || q.includes('chart')) {
      return {
        text: 'Analytics tracks your teaching hours, learning hours, credit flow, and monthly activity charts.',
        action: { label: 'Open Analytics', onClick: () => onNavigate('analytics') },
      };
    }
    if (q.includes('profile') || q.includes('achievement') || q.includes('badge')) {
      return {
        text: `You have unlocked ${achievements.length} of 6 SkillSwap achievement badges. View your profile to edit skills or inspect badge milestones.`,
        action: { label: 'View Profile & Achievements', onClick: () => onNavigate('profile') },
      };
    }
    if (
      q.includes('setting') ||
      q.includes('preference') ||
      q.includes('password') ||
      q.includes('accessibility') ||
      q.includes('goal') ||
      q.includes('privacy')
    ) {
      return {
        text: 'Open Settings to customize appearance, notifications, accessibility, weekly learning goals, preferred categories, and account security.',
        action: { label: 'Open Settings', onClick: () => onNavigate('settings') },
      };
    }

    // D. Smart error assistance
    if (q.includes('fail') || q.includes('error') || q.includes('why') || q.includes('cannot book')) {
      const activeCount = bookings.filter(
        (b) => b.learner_id === currentMember.id && b.status === 'Booked',
      ).length;
      if (lastError) {
        return {
          text: `Your most recent error was: "${lastError}". Check that you have enough credits (${currentMember.balance} cr available), fewer than 3 active bookings (${activeCount}/3 used), no overlapping session time, and aren't booking your own offer.`,
          action: { label: 'Review My Sessions', onClick: () => onNavigate('sessions') },
        };
      }
      return {
        text: `Bookings can fail due to 5 server rules: (1) insufficient credits (you have ${currentMember.balance} cr), (2) slot already taken or past, (3) max 3 active Booked sessions (${activeCount}/3 currently), (4) time overlap with another active session, or (5) self-booking your own offer.`,
      };
    }

    // B. Platform Rules & Information
    if (q.includes('refund') || q.includes('cancel')) {
      return {
        text: 'Cancellation refunds are calculated using server time: cancelling 2+ hours before the session start grants a 100% refund; under 2 hours grants 50% rounded down (e.g., 3 cr → 1 cr, 5 cr → 2 cr). Completed or already cancelled sessions cannot be cancelled.',
        action: { label: 'Open My Sessions', onClick: () => onNavigate('sessions') },
      };
    }
    if (q.includes('earn') || q.includes('mentor completion') || q.includes('complete')) {
      return {
        text: 'To earn credits, publish an offer in Mentor Desk. Once a booked session passes its scheduled start time, click "Mark as Completed" in Mentor Desk to atomically transfer the session credits to your wallet.',
        action: { label: 'Go to Mentor Desk', onClick: () => onNavigate('mentor') },
      };
    }
    if (q.includes('rating') || q.includes('review')) {
      return {
        text: 'After a mentor marks your session Completed, you can submit one 1–5 star rating and optional written feedback from My Sessions. That updates both the offer and mentor average ratings.',
      };
    }
    if (q.includes('rule') || q.includes('how credits work')) {
      return {
        text: 'Every member starts with 10 time credits. Your balance is always 10 + SUM(ledger entries). Booking deducts credits immediately; completing a teaching session rewards credits; cancelling refunds 100% (2h+ notice) or 50% floored (<2h notice).',
      };
    }

    // C. Personalized Assistance
    if (q.includes('balance') || q.includes('how many credit')) {
      return {
        text: `${currentMember.name}, your live credit balance is ${currentMember.balance} credits.`,
        action: { label: 'Check Wallet Ledger', onClick: () => onNavigate('wallet') },
      };
    }
    if (q.includes('affordable') || q.includes('cheap') || q.includes('recommend') || q.includes('find')) {
      const affordable = offers.filter(
        (o) =>
          o.mentor_id !== currentMember.id &&
          o.available_slots_count > 0 &&
          o.credit_cost <= currentMember.balance,
      );
      if (affordable.length === 0) {
        return {
          text: `You have ${currentMember.balance} credits right now and no open peer offers fit that balance. Teach a workshop in Mentor Desk to earn more credits!`,
          action: { label: 'Open Mentor Desk', onClick: () => onNavigate('mentor') },
        };
      }
      const topPick = recommendations[0]?.offer ?? affordable[0];
      return {
        text: `You can afford ${affordable.length} open workshop${affordable.length === 1 ? '' : 's'} with your ${currentMember.balance} credits. Top pick for you: "${topPick.title}" by ${topPick.mentor_name} (${topPick.credit_cost} cr, ${topPick.duration_minutes}m). Would you like to open the booking modal?`,
        confirmOffer: topPick,
      };
    }
    if (q.includes('upcoming') || q.includes('my session')) {
      const upcoming = bookings.filter(
        (b) =>
          b.learner_id === currentMember.id &&
          b.status === 'Booked' &&
          new Date(b.start_time).getTime() > Date.now(),
      );
      if (upcoming.length === 0) {
        return {
          text: `${currentMember.name}, you have no upcoming Booked learning sessions right now.`,
          action: { label: 'Explore Skills', onClick: () => onNavigate('marketplace') },
        };
      }
      const next = upcoming[0];
      return {
        text: `You have ${upcoming.length} upcoming Booked session${upcoming.length === 1 ? '' : 's'}. Next up: "${next.skill_title}" (${next.id}) on ${new Date(next.start_time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`,
        action: { label: 'View My Sessions', onClick: () => onNavigate('sessions') },
      };
    }
    if (q.includes('completed')) {
      const done = bookings.filter(
        (b) =>
          (b.learner_id === currentMember.id || b.mentor_id === currentMember.id) &&
          b.status === 'Completed',
      );
      return {
        text: `You have ${done.length} completed session${done.length === 1 ? '' : 's'} recorded in your history.`,
        action: { label: 'View Analytics', onClick: () => onNavigate('analytics') },
      };
    }

    // Book intent with confirmation
    if (q.includes('book')) {
      const match = offers.find(
        (o) =>
          o.mentor_id !== currentMember.id &&
          o.available_slots_count > 0 &&
          q.includes(o.title.toLowerCase().split(' ')[0]),
      );
      const target = match ?? recommendations[0]?.offer;
      if (target) {
        return {
          text: `Before initiating a booking transaction (${target.credit_cost} credits will be deducted upon confirmation), please confirm you want to open the booking slot selector for "${target.title}".`,
          confirmOffer: target,
        };
      }
    }

    return {
      text: `I can help ${currentMember.name} (${currentMember.balance} credits) explore affordable skills, check upcoming bookings, explain refund/booking rules, or jump to any module. Try one of the quick actions below.`,
    };
  };

  const sendMessage = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    window.setTimeout(() => {
      const reply = generateReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          ...reply,
        },
      ]);
      setTyping(false);
    }, 220);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div
          role="dialog"
          aria-label="SkillSwap AI Navigator"
          className="mb-3 w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#1E3F35] dark:bg-[#2A584A] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Compass className="h-4 w-4 shrink-0" />
              <div>
                <p className="text-sm font-semibold leading-tight">SkillSwap AI Navigator</p>
                <p className="text-[11px] text-white/80">
                  {currentMember.name} · {currentMember.balance} cr
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Navigator"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Action Shortcuts */}
          <div className="px-3 py-2 border-b border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] flex items-center gap-1.5 overflow-x-auto">
            {[
              { label: 'Explore Skills', tab: 'marketplace' as const },
              { label: 'Check Wallet', tab: 'wallet' as const },
              { label: 'View Sessions', tab: 'sessions' as const },
              { label: 'Become a Mentor', tab: 'mentor' as const },
              { label: 'Settings', tab: 'settings' as const },
            ].map((sc) => (
              <button
                key={sc.label}
                type="button"
                onClick={() => {
                  onNavigate(sc.tab);
                  setOpen(false);
                }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:border-[#1E3F35] whitespace-nowrap shrink-0"
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A]'
                      : 'bg-[#F2EFE9] text-[#1C1C1A] dark:bg-[#242927] dark:text-[#F3F1EC]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.action && (
                  <button
                    type="button"
                    onClick={() => {
                      msg.action?.onClick();
                      setOpen(false);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#D96B43] hover:underline"
                  >
                    {msg.action.label}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}

                {msg.confirmOffer && (
                  <button
                    type="button"
                    onClick={() => {
                      if (msg.confirmOffer) {
                        onSelectOfferToBook(msg.confirmOffer);
                        setOpen(false);
                      }
                    }}
                    className="mt-2 px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#D96B43] hover:bg-[#C35B35] text-white transition-colors"
                  >
                    Confirm: Open Booking for {msg.confirmOffer.title}
                  </button>
                )}
              </div>
            ))}

            {typing && (
              <div className="inline-flex items-center gap-1 rounded-2xl bg-[#F2EFE9] dark:bg-[#242927] px-3.5 py-2.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
                <span>Thinking...</span>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Suggested Questions */}
          <div className="px-3 py-2 border-t border-[#E6E2D8] dark:border-[#2E3431] flex items-center gap-1.5 overflow-x-auto">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1 text-[11px] rounded-lg bg-[#FAF8F5] dark:bg-[#141716] border border-[#E6E2D8] dark:border-[#2E3431] text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC] whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-[#E6E2D8] dark:border-[#2E3431] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about skills, credits, or rules..."
              aria-label="Ask SkillSwap AI Navigator"
              className="flex-1 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3 py-2 text-xs text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35]"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send message"
              className="p-2 rounded-xl bg-[#1E3F35] text-white hover:bg-[#17322A] dark:bg-[#2A584A] disabled:opacity-45 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle SkillSwap AI Navigator"
        className="ml-auto flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white shadow-xl border border-white/10 transition-transform active:scale-95"
      >
        <MessageSquare className="h-4 w-4" />
        <span className="text-xs font-semibold whitespace-nowrap">AI Navigator</span>
      </button>
    </div>
  );
}
