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
  ChevronUp,
  Eye
} from 'lucide-react';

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

export default function JobCard({ job, index, onDelete, resumes = [], onPreviewResume }) {
  const [showNotes, setShowNotes] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const companyInitial = (job.company_name || 'J').charAt(0).toUpperCase();
  const avatarTheme = useMemo(() => getCompanyAvatarTheme(job.company_name), [job.company_name]);

  const attachedResume = useMemo(() => {
    if (!job.resume_id || !resumes.length) return null;
    return resumes.find((r) => r.id === job.resume_id) || null;
  }, [job.resume_id, resumes]);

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
          className={`group relative rounded-xl border p-3.5 mb-2.5 select-none transition-all duration-150 ${
            snapshot.isDragging
              ? 'bg-white border-[#3867E8] ring-2 ring-[#3867E8]/20 shadow-xl scale-[1.02] rotate-1 z-50'
              : 'bg-white border-[#E9EDF3] hover:border-slate-300 shadow-card hover:shadow-card-hover hover:-translate-y-0.5'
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
                <span className="text-[11px] font-medium text-[#8490A3] block truncate leading-tight">
                  {job.company_name}
                </span>
                <h4 className="text-[13px] font-semibold text-[#202938] group-hover:text-[#3867E8] transition-colors truncate leading-snug">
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
                  className="p-1 rounded-md text-[#8490A3] hover:text-[#3867E8] hover:bg-blue-50 transition-colors"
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
                className="p-1 rounded-md text-[#8490A3] hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Drag Handle */}
              <div
                {...provided.dragHandleProps}
                title="Drag card"
                className="cursor-grab active:cursor-grabbing p-1 rounded-md text-[#8490A3] hover:text-[#202938] transition-colors"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Metadata Badges: Salary, Location, Date */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[11px]">
            {job.salary_range && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-emerald-700 font-medium">
                <DollarSign className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="truncate max-w-[130px]">{job.salary_range}</span>
              </span>
            )}

            {job.location && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F8FA] border border-[#E9EDF3] text-[#475569]">
                <MapPin className="w-2.5 h-2.5 text-[#8490A3] shrink-0" />
                <span className="truncate max-w-[120px]">{job.location}</span>
              </span>
            )}

            {formattedDate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F8FA] border border-[#E9EDF3] text-[#8490A3]">
                <Calendar className="w-2.5 h-2.5 text-[#8490A3] shrink-0" />
                <span>{formattedDate}</span>
              </span>
            )}
          </div>

          {/* Attached Resume Badge (Task 7) */}
          {job.resume_id && (
            <div className="mt-2.5">
              {attachedResume ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onPreviewResume) onPreviewResume(attachedResume);
                  }}
                  title={`Attached: ${attachedResume.name} (Click to preview)`}
                  className="w-full inline-flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200/80 text-[11px] text-[#3867E8] font-medium transition-colors cursor-pointer group/resume"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <FileText className="w-3 h-3 shrink-0 text-[#3867E8]" />
                    <span className="truncate max-w-[170px]">{attachedResume.name}</span>
                  </div>
                  <span className="text-[9px] uppercase tracking-wider font-bold opacity-75 shrink-0 group-hover/resume:opacity-100">
                    {attachedResume.file_type}
                  </span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F8FA] border border-[#E9EDF3] text-[10px] text-[#8490A3]">
                  <FileText className="w-3 h-3 text-[#8490A3]" />
                  <span>Resume attached</span>
                </div>
              )}
            </div>
          )}

          {/* Notes toggle & preview */}
          {job.notes && (
            <div className="mt-2.5 text-[11px] pt-2 border-t border-[#F1F3F7]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNotes(!showNotes);
                }}
                className="inline-flex items-center gap-1.5 text-[#8490A3] hover:text-[#202938] transition-colors py-0.5 font-medium cursor-pointer"
              >
                <FileText className="w-3 h-3 text-[#3867E8]" />
                <span>{showNotes ? 'Hide notes' : 'View notes'}</span>
                {showNotes ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
              </button>
              {showNotes && (
                <div className="mt-1.5 p-2.5 rounded-lg bg-[#F7F8FA] border border-[#E9EDF3] text-[#475569] text-[11px] leading-relaxed whitespace-pre-wrap animate-in fade-in duration-150">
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
