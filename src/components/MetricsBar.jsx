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
      title: 'Total Pipeline',
      value: totalCount,
      breakdown: `${appliedCount + interviewingCount} in progress`,
      icon: Layers,
      color: 'text-[#3867E8]',
      bgColor: 'bg-blue-50 border-blue-100',
    },
    {
      title: 'Applied',
      value: appliedCount,
      breakdown: `${appliedPercent}% of pipeline`,
      icon: Briefcase,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50 border-indigo-100',
    },
    {
      title: 'Interviews',
      value: interviewingCount,
      breakdown: `${interviewingPercent}% conversion`,
      icon: Users,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50 border-amber-100',
    },
    {
      title: 'Offers Received',
      value: offersCount,
      breakdown: offersCount > 0 ? `${offerPercent}% success rate` : 'Awaiting decisions',
      icon: Trophy,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50 border-emerald-100',
    },
  ];

  return (
    <div className="space-y-4 mb-6">
      {/* SaaS Dashboard Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-white border border-[#E9EDF3] shadow-card hover:shadow-card-hover transition-all duration-150"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#8490A3]">
                  {stat.title}
                </span>
                <div className={`p-1.5 rounded-lg border ${stat.bgColor}`}>
                  <Icon className={`w-3.5 h-3.5 ${stat.color}`} />
                </div>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold tracking-tight text-[#202938]">
                  {stat.value}
                </span>
                <span className="text-[11px] font-medium text-[#8490A3] truncate max-w-[120px]">
                  {stat.breakdown}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Control Bar: Global Search & Primary Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Global Search Input with Cmd+K Badge */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search company, position, location, notes..."
            className="w-full pl-10 pr-16 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] text-xs transition-all shadow-subtle"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {searchQuery ? (
              <button
                onClick={() => onSearchChange('')}
                className="p-1 rounded-md text-[#8490A3] hover:text-[#202938] transition-colors"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-[#8490A3] bg-[#F7F8FA] border border-[#E9EDF3] rounded shadow-subtle select-none">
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
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm hover:shadow transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Application</span>
          </button>
        </div>
      </div>
    </div>
  );
}
