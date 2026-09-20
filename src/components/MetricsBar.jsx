import React from 'react';
import { Briefcase, Users, Trophy, Layers, Search, X, Plus } from 'lucide-react';

export default function MetricsBar({
  applications = [],
  searchQuery = '',
  onSearchChange,
  onOpenAddModal,
}) {
  const totalCount = applications.length;
  const interviewingCount = applications.filter((app) => app.status === 'interviewing').length;
  const offersCount = applications.filter((app) => app.status === 'offer').length;
  const appliedCount = applications.filter((app) => app.status === 'applied').length;

  const statCards = [
    {
      title: 'Total Tracked',
      value: totalCount,
      icon: Layers,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderHover: 'hover:border-indigo-500/30',
    },
    {
      title: 'Applied',
      value: appliedCount,
      icon: Briefcase,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderHover: 'hover:border-blue-500/30',
    },
    {
      title: 'Active Interviews',
      value: interviewingCount,
      icon: Users,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderHover: 'hover:border-amber-500/30',
    },
    {
      title: 'Offers Received',
      value: offersCount,
      icon: Trophy,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderHover: 'hover:border-emerald-500/30',
    },
  ];

  return (
    <div className="space-y-4 mb-6">
      {/* Metric summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className={`glass-card p-4 rounded-xl border border-slate-800 transition-all duration-150 ${stat.borderHover}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.title}</span>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-white">
                  {stat.value}
                </span>
                <span className="text-xs text-slate-500">jobs</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action and Search Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by company, role, location, or notes..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 text-sm transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Action button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAddModal('wishlist')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium shadow-lg shadow-brand-600/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Application</span>
          </button>
        </div>
      </div>
    </div>
  );
}
