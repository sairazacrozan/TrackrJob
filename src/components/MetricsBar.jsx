import React, { useRef, useEffect } from 'react';
import { Briefcase, Users, Trophy, Layers, Search, X, Plus } from 'lucide-react';

export default function MetricsBar({
  applications = [],
  searchQuery = '',
  onSearchChange,
  onOpenAddModal,
}) {
  const searchInputRef = useRef(null);

  const totalCount = applications.length;
  const interviewingCount = applications.filter((app) => app.status === 'interviewing').length;
  const offersCount = applications.filter((app) => app.status === 'offer').length;
  const appliedCount = applications.filter((app) => app.status === 'applied').length;

  // Calculate percentage breakdown safely
  const appliedPercent = totalCount > 0 ? Math.round((appliedCount / totalCount) * 100) : 0;
  const interviewingPercent = totalCount > 0 ? Math.round((interviewingCount / totalCount) * 100) : 0;
  const offerPercent = totalCount > 0 ? Math.round((offersCount / totalCount) * 100) : 0;

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const statCards = [
    {
      title: 'Total Applications',
      value: totalCount,
      breakdown: `${appliedCount + interviewingCount} in progress`,
      icon: Layers,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/20',
      glow: 'group-hover:border-indigo-500/30',
    },
    {
      title: 'Applied',
      value: appliedCount,
      breakdown: `${appliedPercent}% of pipeline`,
      icon: Briefcase,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/20',
      glow: 'group-hover:border-blue-500/30',
    },
    {
      title: 'Interviews',
      value: interviewingCount,
      breakdown: `${interviewingPercent}% conversion`,
      icon: Users,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/20',
      glow: 'group-hover:border-amber-500/30',
    },
    {
      title: 'Offers',
      value: offersCount,
      breakdown: offersCount > 0 ? `${offerPercent}% success rate` : 'Awaiting decisions',
      icon: Trophy,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      glow: 'group-hover:border-emerald-500/30',
    },
  ];

  return (
    <div className="space-y-4 mb-6">
      {/* Premium Dashboard Metric Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className={`group relative p-4 rounded-xl bg-[#0E131F]/80 border border-white/[0.06] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${stat.glow}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-slate-400 tracking-tight">
                  {stat.title}
                </span>
                <div className={`p-1.5 rounded-lg border ${stat.bgColor}`}>
                  <Icon className={`w-3.5 h-3.5 ${stat.color}`} />
                </div>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold tracking-tight text-white">
                  {stat.value}
                </span>
                <span className="text-[11px] font-medium text-slate-500 truncate max-w-[110px]">
                  {stat.breakdown}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Control Bar: Global Search & Action Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-0.5">
        {/* Global Search Input with Cmd+K Badge */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search company, position, location..."
            className="w-full pl-9 pr-16 py-2 rounded-xl bg-[#0E131F]/90 border border-white/[0.08] text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/60 text-xs transition-all shadow-inner"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {searchQuery ? (
              <button
                onClick={() => onSearchChange('')}
                className="p-1 rounded-md text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-slate-400 bg-slate-800/80 border border-white/[0.08] rounded shadow-sm select-none">
                ⌘K
              </kbd>
            )}
          </div>
        </div>

        {/* Primary New Application CTA */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenAddModal('wishlist')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Application</span>
          </button>
        </div>
      </div>
    </div>
  );
}
