import React, { useState } from 'react';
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

export default function JobCard({ job, index, onDelete, onEdit }) {
  const [showNotes, setShowNotes] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Format date safely
  const formattedDate = job.applied_date
    ? new Date(job.applied_date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to remove "${job.job_title}" at ${job.company_name}?`)) {
      setIsDeleting(true);
      try {
        await onDelete(job.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  // Get subtle company initial color
  const companyInitial = (job.company_name || 'J').charAt(0).toUpperCase();

  return (
    <Draggable draggableId={job.id.toString()} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`group relative rounded-xl transition-all duration-200 border ${
            snapshot.isDragging
              ? 'bg-slate-800/95 border-brand-500/80 shadow-2xl scale-[1.02] rotate-1 z-50 ring-2 ring-brand-500/30'
              : 'bg-slate-900/90 hover:bg-slate-850 border-slate-800/90 hover:border-slate-700 shadow-sm hover:shadow-md'
          } p-4 mb-3`}
        >
          {/* Header row: Company badge + Drag Handle + Actions */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-750 to-slate-800 border border-slate-700/80 flex items-center justify-center text-xs font-bold text-slate-200 shrink-0 shadow-inner">
                {companyInitial}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">
                  {job.company_name}
                </h4>
                <h3 className="text-sm font-semibold text-slate-100 group-hover:text-white transition-colors truncate">
                  {job.job_title}
                </h3>
              </div>
            </div>

            {/* Drag handle & Delete */}
            <div className="flex items-center gap-1 shrink-0 text-slate-500">
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                title="Delete Application"
                className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors opacity-60 group-hover:opacity-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div
                {...provided.dragHandleProps}
                title="Drag to move"
                className="cursor-grab active:cursor-grabbing p-1 rounded-md text-slate-500 hover:text-slate-300 transition-colors"
              >
                <GripVertical className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Badges / Meta Info */}
          <div className="flex flex-wrap gap-1.5 my-2.5 text-xs text-slate-400">
            {job.location && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/50 text-slate-300">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate max-w-[130px]">{job.location}</span>
              </span>
            )}

            {job.salary_range && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/40 border border-emerald-800/40 text-emerald-300 font-medium">
                <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate max-w-[130px]">{job.salary_range}</span>
              </span>
            )}

            {formattedDate && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/50 text-slate-300">
                <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{formattedDate}</span>
              </span>
            )}
          </div>

          {/* Notes toggle / Preview */}
          {job.notes && (
            <div className="mt-2 text-xs">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNotes(!showNotes);
                }}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors py-0.5"
              >
                <FileText className="w-3 h-3 text-brand-400" />
                <span>{showNotes ? 'Hide notes' : 'View notes'}</span>
                {showNotes ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
              {showNotes && (
                <div className="mt-1.5 p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-slate-300 whitespace-pre-wrap leading-relaxed animate-in fade-in duration-150">
                  {job.notes}
                </div>
              )}
            </div>
          )}

          {/* External Link row if available */}
          {job.job_url && (
            <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex justify-end">
              <a
                href={job.job_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors group/link"
              >
                <span>Job Posting</span>
                <ExternalLink className="w-3 h-3 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          )}
        </div>
      )}
    </Draggable>
  );
}
