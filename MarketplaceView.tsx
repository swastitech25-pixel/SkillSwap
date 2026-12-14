import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Star,
  Clock,
  Coins,
  Calendar,
  ArrowUpRight,
  RotateCcw,
  Heart,
  History,
} from 'lucide-react';
import type {
  DifficultyLevel,
  Member,
  RecommendationItem,
  SkillCategory,
  SkillOffer,
} from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';

const CATEGORIES: Array<'All' | SkillCategory> = [
  'All',
  'Programming',
  'Web Development',
  'Design',
  'Mathematics',
  'Languages',
  'Music',
  'Communication',
  'Business',
];

const DIFFICULTIES: Array<'All' | DifficultyLevel> = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

type SortOption =
  | 'featured'
  | 'cost_asc'
  | 'cost_desc'
  | 'rating_desc'
  | 'rating_asc';

const CATEGORY_ACCENT: Record<SkillCategory, { bg: string; dot: string }> = {
  Programming: { bg: 'bg-[#1E3F35]/6 dark:bg-[#2A584A]/20', dot: 'text-[#1E3F35] dark:text-[#5FA88E]' },
  'Web Development': { bg: 'bg-[#2C4F43]/7 dark:bg-[#2A584A]/25', dot: 'text-[#1E3F35] dark:text-[#5FA88E]' },
  Design: { bg: 'bg-[#D96B43]/8 dark:bg-[#D96B43]/15', dot: 'text-[#D96B43]' },
  Mathematics: { bg: 'bg-[#1E3F35]/5 dark:bg-[#2A584A]/15', dot: 'text-[#1E3F35] dark:text-[#5FA88E]' },
  Languages: { bg: 'bg-[#D96B43]/7 dark:bg-[#D96B43]/15', dot: 'text-[#D96B43]' },
  Music: { bg: 'bg-[#D96B43]/9 dark:bg-[#D96B43]/20', dot: 'text-[#D96B43]' },
  Communication: { bg: 'bg-[#1E3F35]/6 dark:bg-[#2A584A]/20', dot: 'text-[#1E3F35] dark:text-[#5FA88E]' },
  Business: { bg: 'bg-[#D96B43]/6 dark:bg-[#D96B43]/15', dot: 'text-[#D96B43]' },
};

interface MarketplaceViewProps {
  offers: SkillOffer[];
  recommendations: RecommendationItem[];
  currentMember: Member;
  favoriteOfferIds: string[];
  recentlyViewedIds: string[];
  initialCategory?: 'All' | SkillCategory;
  onViewDetails: (offer: SkillOffer) => void;
  onBookSession: (offer: SkillOffer) => void;
  onToggleFavorite: (offerId: string) => void;
}

export function MarketplaceView({
  offers,
  recommendations,
  currentMember,
  favoriteOfferIds,
  recentlyViewedIds,
  initialCategory = 'All',
  onViewDetails,
  onBookSession,
  onToggleFavorite,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>(initialCategory);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | DifficultyLevel>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const favoriteSet = useMemo(() => new Set(favoriteOfferIds), [favoriteOfferIds]);

  const recentlyViewedOffers = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => offers.find((o) => o.id === id))
        .filter((o): o is SkillOffer => Boolean(o)),
    [recentlyViewedIds, offers],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    map.set('All', offers.length);
    for (const o of offers) {
      map.set(o.category, (map.get(o.category) ?? 0) + 1);
    }
    return map;
  }, [offers]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedDifficulty !== 'All' ||
    favoritesOnly ||
    sortBy !== 'featured';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedDifficulty('All');
    setFavoritesOnly(false);
    setSortBy('featured');
  };

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = offers.filter((offer) => {
      if (favoritesOnly && !favoriteSet.has(offer.id)) return false;
      if (selectedCategory !== 'All' && offer.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'All' && offer.difficulty !== selectedDifficulty) return false;
      if (q) {
        const titleMatch = offer.title.toLowerCase().includes(q);
        const mentorMatch = (offer.mentor_name ?? '').toLowerCase().includes(q);
        const catMatch = offer.category.toLowerCase().includes(q);
        if (!titleMatch && !mentorMatch && !catMatch) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'cost_asc') {
      sorted.sort((a, b) => a.credit_cost - b.credit_cost);
    } else if (sortBy === 'cost_desc') {
      sorted.sort((a, b) => b.credit_cost - a.credit_cost);
    } else if (sortBy === 'rating_desc') {
      sorted.sort((a, b) => b.avg_rating - a.avg_rating || b.review_count - a.review_count);
    } else if (sortBy === 'rating_asc') {
      sorted.sort((a, b) => a.avg_rating - b.avg_rating);
    }
    return sorted;
  }, [offers, searchQuery, selectedCategory, selectedDifficulty, favoritesOnly, favoriteSet, sortBy]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <div>
          <p className="text-xs font-medium text-[#D96B43]">
            Module 01 · Peer Skill Catalog
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
            Skill Marketplace
          </h1>
          <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Discover live 1-on-1 workshops hosted by fellow students across {CATEGORIES.length - 1} disciplines.
          </p>
        </div>
        <div className="text-sm text-[#66645E] dark:text-[#A6A39B] tabular-nums shrink-0">
          Showing <span className="font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">{filteredOffers.length}</span> of{' '}
          <span className="font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">{offers.length}</span> workshops
        </div>
      </div>

      {/* Personalized Recommendations Strip */}
      {recommendations.length > 0 && (
        <section
          aria-labelledby="recommended-heading"
          className="rounded-3xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#F2EFE9]/70 dark:bg-[#1C201E] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="recommended-heading"
                className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]"
              >
                Recommended for You
              </h2>
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                Curated for {currentMember.name} ({currentMember.balance} credits available)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {recommendations.map(({ offer, reason }) => (
              <div
                key={offer.id}
                className="group rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#141716] p-4 shadow-sm hover:border-[#1E3F35] dark:hover:border-[#5FA88E] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#D96B43] font-semibold">
                    <span className="truncate">{reason}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70 group-hover:opacity-100" />
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] line-clamp-2 leading-snug">
                    {offer.title}
                  </h3>
                </div>

                <div className="space-y-3 pt-2 border-t border-[#E6E2D8] dark:border-[#2E3431]">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar
                        src={offer.mentor_avatar}
                        name={offer.mentor_name ?? 'Mentor'}
                        size="xs"
                      />
                      <span className="text-[#66645E] dark:text-[#A6A39B] truncate">
                        {offer.mentor_name}
                      </span>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#1E3F35] dark:text-[#5FA88E] shrink-0">
                      {offer.credit_cost} cr
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewDetails(offer)}
                      className="flex-1 py-1.5 text-[11px] font-semibold rounded-lg border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookSession(offer)}
                      className="flex-1 py-1.5 text-[11px] font-semibold rounded-lg bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Strip (per-member history) */}
      {recentlyViewedOffers.length > 0 && (
        <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-4 sm:p-5 shadow-editorial space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              <History className="h-4 w-4 text-[#D96B43]" />
              Recently Viewed by {currentMember.name}
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B]">
              {recentlyViewedOffers.length} recent
            </span>
          </div>
          <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
            {recentlyViewedOffers.map((offer) => (
              <button
                key={offer.id}
                type="button"
                onClick={() => onViewDetails(offer)}
                className="min-w-[220px] max-w-[240px] shrink-0 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] p-3 text-left hover:border-[#1E3F35] transition-colors"
              >
                <p className="text-[11px] font-medium text-[#D96B43] truncate">{offer.category}</p>
                <p className="mt-0.5 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                  {offer.title}
                </p>
                <p className="mt-1.5 font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B] flex justify-between">
                  <span className="truncate">{offer.mentor_name}</span>
                  <span className="font-semibold text-[#1E3F35] dark:text-[#5FA88E] shrink-0">
                    {offer.credit_cost} cr
                  </span>
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search, Filter & Sort Controls */}
      <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-4 sm:p-5 shadow-editorial space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-[#66645E] dark:text-[#A6A39B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by skill title or mentor name..."
              aria-label="Search skills or mentors"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC] placeholder:text-[#66645E]/70 focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value as 'All' | DifficultyLevel)}
              aria-label="Filter by difficulty"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
            >
              {DIFFICULTIES.map((diff) => (
                <option key={diff} value={diff}>
                  {diff === 'All' ? 'All Difficulty Levels' : diff}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <div className="relative flex-1">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#66645E] dark:text-[#A6A39B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort offers"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="cost_asc">Credit Cost: Low to High</option>
                <option value="cost_desc">Credit Cost: High to Low</option>
                <option value="rating_desc">Average Rating: Highest</option>
                <option value="rating_asc">Average Rating: Lowest</option>
              </select>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Bar with Live Counts + Saved Favourites Filter */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              favoritesOnly
                ? 'border-[#D96B43] bg-[#D96B43] text-white'
                : 'border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC] hover:border-[#D96B43]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-white' : 'text-[#D96B43]'}`} />
            Saved Favourites{' '}
            <span className={`font-mono-tabular ${favoritesOnly ? 'text-white/90' : 'opacity-70'}`}>
              ({favoriteOfferIds.length})
            </span>
          </button>

          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const cnt = categoryCounts.get(category) ?? 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A]'
                    : 'bg-[#FAF8F5] dark:bg-[#242927] text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9]'
                }`}
              >
                {category}{' '}
                <span className={`font-mono-tabular ${active ? 'text-white/80' : 'opacity-70'}`}>
                  ({cnt})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Skill Cards Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            No matching workshops found
          </p>
          <p className="mt-2 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Try clearing your search or selecting a different skill category.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#1E3F35] text-white hover:bg-[#17322A] dark:bg-[#2A584A] transition-colors"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredOffers.map((offer) => {
            const isOwnOffer = offer.mentor_id === currentMember.id;
            const isFullyBooked = offer.available_slots_count === 0;
            const accent = CATEGORY_ACCENT[offer.category];

            return (
              <article
                key={offer.id}
                className="group rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial hover:-translate-y-0.5 hover:border-[#1E3F35]/45 dark:hover:border-[#5FA88E]/50 transition-all overflow-hidden flex flex-col justify-between"
              >
                {/* Top Editorial Category Band */}
                <div>
                  <div className={`px-5 py-3.5 border-b border-[#E6E2D8] dark:border-[#2E3431] ${accent.bg} flex items-center justify-between gap-2`}>
                    <span className={`text-xs font-semibold ${accent.dot} truncate`}>
                      {offer.category} · {offer.difficulty}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                        {offer.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(offer.id)}
                        aria-pressed={favoriteSet.has(offer.id)}
                        aria-label={favoriteSet.has(offer.id) ? 'Remove from favourites' : 'Save to favourites'}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          favoriteSet.has(offer.id)
                            ? 'border-[#D96B43]/40 bg-[#D96B43]/10 text-[#D96B43]'
                            : 'border-transparent text-[#66645E] hover:text-[#D96B43] hover:bg-white/70 dark:text-[#A6A39B] dark:hover:bg-[#1C201E]'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${favoriteSet.has(offer.id) ? 'fill-[#D96B43]' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 pb-4">
                    <h3 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] leading-snug group-hover:text-[#1E3F35] dark:group-hover:text-[#5FA88E] transition-colors">
                      {offer.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed line-clamp-2">
                      {offer.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 space-y-4">
                  {/* Mentor Profile Strip */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        src={offer.mentor_avatar}
                        name={offer.mentor_name ?? 'Mentor'}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                          {offer.mentor_name}
                        </p>
                        <p className="text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                          Peer Mentor
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-xs font-mono-tabular text-[#1C1C1A] dark:text-[#F3F1EC] shrink-0">
                      <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
                      <span className="font-semibold">
                        {offer.review_count > 0 ? offer.avg_rating.toFixed(1) : 'New'}
                      </span>
                      <span className="text-[#66645E] dark:text-[#A6A39B]">
                        ({offer.review_count})
                      </span>
                    </div>
                  </div>

                  {/* Specs */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E6E2D8] dark:border-[#2E3431] text-xs">
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                      <Clock className="h-3.5 w-3.5" />
                      {offer.duration_minutes}m
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                      <Coins className="h-3.5 w-3.5 text-[#D96B43]" />
                      {offer.credit_cost} {offer.credit_cost === 1 ? 'credit' : 'credits'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono-tabular font-medium ${
                        isFullyBooked
                          ? 'text-[#B43C3C] dark:text-[#F28B82]'
                          : 'text-[#66645E] dark:text-[#A6A39B]'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {isFullyBooked
                        ? 'Fully Booked'
                        : `${offer.available_slots_count} slot${offer.available_slots_count === 1 ? '' : 's'}`}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails(offer)}
                      className="flex-1 px-3 py-2.5 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      disabled={isOwnOffer || isFullyBooked}
                      onClick={() => onBookSession(offer)}
                      className="flex-1 px-3 py-2.5 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      {isOwnOffer
                        ? 'Your Offer'
                        : isFullyBooked
                          ? 'Fully Booked'
                          : 'Book Session'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
