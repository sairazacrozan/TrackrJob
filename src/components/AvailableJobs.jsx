import React, { useState, useMemo } from 'react';
import { AVAILABLE_JOBS } from '../data/availableJobs';
import { 
  Search, 
  MapPin, 
  DollarSign, 
  ExternalLink, 
  Check, 
  Plus, 
  Loader2, 
  Sparkles, 
  Compass,
  X
} from 'lucide-react';

const FILTER_PILLS = ['All', 'Remote', 'Frontend', 'Backend', 'Fullstack'];

const LIGHT_PASTEL_THEMES = [
  'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  'bg-amber-50 text-amber-700 border-amber-200/80',
  'bg-sky-50 text-sky-700 border-sky-200/80',
  'bg-violet-50 text-violet-700 border-violet-200/80',
  'bg-pink-50 text-pink-700 border-pink-200/80',
  'bg-teal-50 text-teal-700 border-teal-200/80',
];

function getCompanyAvatarTheme(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % LIGHT_PASTEL_THEMES.length;
  return LIGHT_PASTEL_THEMES[index];
}

export default function AvailableJobs({
  trackedApplications = [],
  onTrackJob,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPill, setSelectedPill] = useState('All');
  const [loadingJobId, setLoadingJobId] = useState(null);

  // Check if job is already tracked (matches by company + title)
  const isJobTracked = (job) => {
    return trackedApplications.some(
      (app) =>
        app.company_name?.toLowerCase().trim() === job.company_name.toLowerCase().trim() &&
        app.job_title?.toLowerCase().trim() === job.job_title.toLowerCase().trim()
    );
  };

  // Filter jobs based on search query and category pill
  const filteredJobs = useMemo(() => {
    return AVAILABLE_JOBS.filter((job) => {
      // Category pill check
      if (selectedPill !== 'All') {
        const matchesTag = job.tags.some(
          (t) => t.toLowerCase() === selectedPill.toLowerCase()
        );
        const matchesLocation =
          selectedPill === 'Remote' &&
          (job.location.toLowerCase().includes('remote') ||
            job.tags.includes('Remote'));
        if (!matchesTag && !matchesLocation) return false;
      }

      // Search query check
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCompany = job.company_name.toLowerCase().includes(q);
        const matchesTitle = job.job_title.toLowerCase().includes(q);
        const matchesDesc = job.description.toLowerCase().includes(q);
        const matchesTag = job.tags.some((t) => t.toLowerCase().includes(q));
        const matchesLocation = job.location.toLowerCase().includes(q);
        return matchesCompany || matchesTitle || matchesDesc || matchesTag || matchesLocation;
      }

      return true;
    });
  }, [searchQuery, selectedPill]);

  const handleTrackClick = async (job) => {
    setLoadingJobId(job.id);
    try {
      await onTrackJob({
        company_name: job.company_name,
        job_title: job.job_title,
        location: job.location,
        salary_range: job.salary_range,
        status: 'wishlist',
        job_url: job.job_url,
        applied_date: new Date().toISOString().split('T')[0],
        notes: `Explored from Curated Openings.\n${job.description}`,
      });
    } finally {
      setLoadingJobId(null);
    }
  };

  const trackedCount = AVAILABLE_JOBS.filter((job) => isJobTracked(job)).length;

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Banner & Header */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E9EDF3] shadow-card relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-blue-50/50 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#3867E8] text-xs font-semibold mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Verified Tech Openings</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[#202938]">
              Explore Available Positions
            </h2>
            <p className="text-xs text-[#8490A3] mt-1 max-w-xl leading-relaxed">
              Hand-picked opportunities from leading engineering teams. Add them to your Wishlist with one click to kickstart your pipeline.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-4 bg-[#F7F8FA] px-4 py-2.5 rounded-xl border border-[#E9EDF3] text-xs shrink-0">
            <div>
              <span className="text-[#8490A3] text-[11px] block font-medium">Curated Openings</span>
              <span className="text-[#202938] font-bold">{AVAILABLE_JOBS.length} positions</span>
            </div>
            <div className="w-px h-7 bg-[#E9EDF3]" />
            <div>
              <span className="text-[#8490A3] text-[11px] block font-medium">Added to Board</span>
              <span className="text-emerald-600 font-bold">{trackedCount} tracked</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roles, skills, or companies..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] text-xs transition-all shadow-subtle"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8490A3] hover:text-[#202938] p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {FILTER_PILLS.map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setSelectedPill(pill)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedPill === pill
                  ? 'bg-[#3867E8] text-white shadow-sm'
                  : 'bg-white text-[#475569] hover:text-[#202938] border border-[#E9EDF3] hover:bg-[#F7F8FA]'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>
      </div>

      {/* Openings Grid */}
      {filteredJobs.length === 0 ? (
        <div className="py-20 rounded-2xl border border-dashed border-[#E2E8F0] text-center p-6 bg-white shadow-subtle">
          <Compass className="w-8 h-8 text-[#8490A3] mx-auto mb-2.5" />
          <p className="text-sm font-semibold text-[#202938]">No positions matched your search</p>
          <p className="text-xs text-[#8490A3] mt-1">Try searching for other keywords or reset your filters.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedPill('All');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-[#F7F8FA] hover:bg-slate-200/60 border border-[#E9EDF3] text-xs font-medium text-[#202938] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5">
          {filteredJobs.map((job) => {
            const tracked = isJobTracked(job);
            const avatarTheme = getCompanyAvatarTheme(job.company_name);
            const isAdding = loadingJobId === job.id;

            return (
              <div
                key={job.id}
                className="group relative rounded-2xl bg-white border border-[#E9EDF3] hover:border-slate-300 shadow-card hover:shadow-card-hover transition-all duration-150 p-5 flex flex-col justify-between"
              >
                <div>
                  {/* Header Row: Avatar, Title, External Link */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold shrink-0 transition-transform group-hover:scale-105 ${avatarTheme}`}
                      >
                        {job.logo_text || job.company_name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-[#8490A3] block truncate">
                          {job.company_name}
                        </span>
                        <h3 className="text-xs font-bold text-[#202938] group-hover:text-[#3867E8] transition-colors truncate">
                          {job.job_title}
                        </h3>
                      </div>
                    </div>

                    {job.job_url && (
                      <a
                        href={job.job_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View Official Posting"
                        className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#3867E8] hover:bg-blue-50 transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Metadata: Location & Salary */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-3.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200/70 text-emerald-700 font-medium">
                      <DollarSign className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>{job.salary_range}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F7F8FA] border border-[#E9EDF3] text-[#475569]">
                      <MapPin className="w-2.5 h-2.5 text-[#8490A3] shrink-0" />
                      <span>{job.location}</span>
                    </span>
                  </div>

                  {/* Description snippet */}
                  <p className="mt-3.5 text-xs text-[#475569] line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mt-3.5">
                    {job.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#F7F8FA] border border-[#E9EDF3] text-[#475569]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="mt-5 pt-3.5 border-t border-[#E9EDF3] flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#8490A3]">Pipeline: Wishlist</span>
                  {tracked ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      <span>Tracked ✓</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isAdding}
                      onClick={() => handleTrackClick(job)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                    >
                      {isAdding ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Adding...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Track Job</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
