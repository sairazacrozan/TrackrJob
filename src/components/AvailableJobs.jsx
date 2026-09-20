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

const PASTEL_THEMES = [
  'bg-indigo-500/15 text-indigo-300 border-indigo-500/20',
  'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
  'bg-amber-500/15 text-amber-300 border-amber-500/20',
  'bg-sky-500/15 text-sky-300 border-sky-500/20',
  'bg-violet-500/15 text-violet-300 border-violet-500/20',
  'bg-pink-500/15 text-pink-300 border-pink-500/20',
  'bg-teal-500/15 text-teal-300 border-teal-500/20',
];

function getCompanyAvatarTheme(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PASTEL_THEMES.length;
  return PASTEL_THEMES[index];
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
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#0E131F] via-[#111827] to-[#0E131F] border border-white/[0.08] relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium mb-2.5">
              <Sparkles className="w-3 h-3" />
              <span>Verified Tech Openings</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Explore Available Positions
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Hand-picked opportunities from leading engineering teams. Add them to your Wishlist with one click to kickstart your pipeline.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-3 bg-[#090D16]/80 px-4 py-2 rounded-xl border border-white/[0.06] text-xs">
            <div>
              <span className="text-slate-500 text-[11px] block">Open Roles</span>
              <span className="text-white font-semibold">{AVAILABLE_JOBS.length} positions</span>
            </div>
            <div className="w-px h-7 bg-white/[0.08]" />
            <div>
              <span className="text-slate-500 text-[11px] block">Added to Board</span>
              <span className="text-emerald-400 font-semibold">{trackedCount} tracked</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roles, skills, or companies..."
            className="w-full pl-9 pr-9 py-2 rounded-xl bg-[#0E131F]/90 border border-white/[0.08] text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/60 text-xs transition-all shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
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
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                selectedPill === pill
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-[#0E131F] text-slate-400 hover:text-slate-200 border border-white/[0.06] hover:border-white/[0.12]'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>
      </div>

      {/* Openings Grid */}
      {filteredJobs.length === 0 ? (
        <div className="py-20 rounded-2xl border border-dashed border-white/[0.08] text-center p-6 bg-[#0E131F]/40">
          <Compass className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-300">No positions matched your search</p>
          <p className="text-xs text-slate-500 mt-1">Try searching for other keywords or reset your filters.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedPill('All');
            }}
            className="mt-3 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs text-slate-300 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((job) => {
            const tracked = isJobTracked(job);
            const avatarTheme = getCompanyAvatarTheme(job.company_name);
            const isAdding = loadingJobId === job.id;

            return (
              <div
                key={job.id}
                className="group relative rounded-xl bg-[#0E131F]/80 hover:bg-[#121826] border border-white/[0.06] hover:border-slate-700 transition-all duration-200 p-4 flex flex-col justify-between hover:shadow-lg hover:-translate-y-0.5"
              >
                <div>
                  {/* Header Row: Avatar, Title, External Link */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-semibold shrink-0 ${avatarTheme}`}
                      >
                        {job.logo_text || job.company_name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-slate-400 block truncate">
                          {job.company_name}
                        </span>
                        <h3 className="text-xs font-semibold text-slate-100 group-hover:text-white transition-colors truncate">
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
                        className="p-1 rounded-md text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 transition-colors shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Metadata: Location & Salary */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium">
                      <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{job.salary_range}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/60 border border-white/[0.04] text-slate-300">
                      <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                      <span>{job.location}</span>
                    </span>
                  </div>

                  {/* Description snippet */}
                  <p className="mt-3 text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mt-3">
                    {job.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 rounded text-[10px] bg-white/[0.03] border border-white/[0.04] text-slate-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">Pipeline: Wishlist</span>
                  {tracked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                      <Check className="w-3.5 h-3.5" />
                      <span>Tracked ✓</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isAdding}
                      onClick={() => handleTrackClick(job)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                    >
                      {isAdding ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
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
