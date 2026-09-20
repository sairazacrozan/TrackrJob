import React, { useState, useMemo } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { 
  MapPin, 
  Calendar, 
  DollarSign, 
  ExternalLink, 
  Trash2, 
  FileText, 
  GripVertical,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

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

export default function JobCard({ job, index, onDelete }) {
  const [showNotes, setShowNotes] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const companyInitial = (job.company_name || 'J').charAt(0).toUpperCase();
  const avatarTheme = useMemo(() => getCompanyAvatarTheme(job.company_name), [job.company_name]);

  const formattedDate = job.applied_date
    ? new Date(job.applied_date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : null;

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (window.confirm(`Delete application for "${job.job_title}" at ${job.company_name}?`)) {
      setIsDeleting(true);
      try {
        await onDelete(job.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <Draggable draggableId={job.id.toString()} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`group relative rounded-xl transition-all duration-200 border p-3.5 mb-2.5 select-none ${
            snapshot.isDragging
              ? 'bg-[#151D2F] border-blue-500/70 shadow-2xl ring-1 ring-blue-500/50 scale-[1.02] z-50 rotate-1'
              : 'bg-[#0E131F]/90 hover:bg-[#121826] border-white/[0.06] hover:border-slate-700 hover:shadow-lg hover:-translate-y-0.5'
          }`}
        >
          {/* Header row: Company avatar + Name + Hover actions */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Pastel initial logo avatar */}
              <div
                className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-semibold shrink-0 transition-transform group-hover:scale-105 ${avatarTheme}`}
              >
                {companyInitial}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-medium tracking-wide text-slate-400 block truncate leading-tight">
                  {job.company_name}
                </span>
                <h4 className="text-[13px] font-semibold text-slate-100 group-hover:text-white transition-colors truncate leading-snug">
                  {job.job_title}
                </h4>
              </div>
            </div>

            {/* Quick Actions (Link & Delete) */}
            <div className="flex items-center gap-1 shrink-0">
              {/* Direct Open Link Button */}
              {job.job_url && (
                <a
                  href={job.job_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  title="Open job link"
                  className="p-1 rounded-md text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              {/* Discrete Delete Button on hover */}
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                title="Delete Application"
                className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Drag Handle */}
              <div
                {...provided.dragHandleProps}
                title="Drag card"
                className="cursor-grab active:cursor-grabbing p-1 rounded-md text-slate-500 hover:text-slate-300 transition-colors"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Metadata Badges: Salary, Location, Date */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[11px]">
            {job.salary_range && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium">
                <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate max-w-[130px]">{job.salary_range}</span>
              </span>
            )}

            {job.location && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/60 border border-white/[0.04] text-slate-300">
                <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                <span className="truncate max-w-[120px]">{job.location}</span>
              </span>
            )}

            {formattedDate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/40 border border-white/[0.04] text-slate-400">
                <Calendar className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                <span>{formattedDate}</span>
              </span>
            )}
          </div>

          {/* Notes toggle & preview */}
          {job.notes && (
            <div className="mt-2 text-[11px]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNotes(!showNotes);
                }}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors py-0.5"
              >
                <FileText className="w-3 h-3 text-brand-400" />
                <span>{showNotes ? 'Hide notes' : 'Notes'}</span>
                {showNotes ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
              </button>
              {showNotes && (
                <div className="mt-1.5 p-2 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300 text-[11px] leading-relaxed whitespace-pre-wrap animate-in fade-in duration-150">
                  {job.notes}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Draggable>
  );
}
