import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import JobCard from './JobCard';
import { Plus, Bookmark, Send, Users, Trophy, XCircle } from 'lucide-react';

export const COLUMNS = [
  {
    id: 'wishlist',
    title: 'Wishlist',
    icon: Bookmark,
    dotColor: 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.6)]',
    accentBorder: 'border-t-2 border-t-violet-500/80',
    badge: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
    dropHighlight: 'bg-violet-950/20 ring-1 ring-violet-500/40',
  },
  {
    id: 'applied',
    title: 'Applied',
    icon: Send,
    dotColor: 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.6)]',
    accentBorder: 'border-t-2 border-t-blue-500/80',
    badge: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
    dropHighlight: 'bg-blue-950/20 ring-1 ring-blue-500/40',
  },
  {
    id: 'interviewing',
    title: 'Interviewing',
    icon: Users,
    dotColor: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]',
    accentBorder: 'border-t-2 border-t-amber-500/80',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    dropHighlight: 'bg-amber-950/20 ring-1 ring-amber-500/40',
  },
  {
    id: 'offer',
    title: 'Offer',
    icon: Trophy,
    dotColor: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]',
    accentBorder: 'border-t-2 border-t-emerald-500/80',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    dropHighlight: 'bg-emerald-950/20 ring-1 ring-emerald-500/40',
  },
  {
    id: 'rejected',
    title: 'Rejected',
    icon: XCircle,
    dotColor: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.6)]',
    accentBorder: 'border-t-2 border-t-rose-500/80',
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    dropHighlight: 'bg-rose-950/20 ring-1 ring-rose-500/40',
  },
];

export default function KanbanBoard({
  applications,
  onDragEnd,
  onDeleteJob,
  onOpenAddModal,
}) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="w-full overflow-x-auto pb-6 pt-1 kanban-scroll">
        <div className="flex gap-4 min-w-[1180px] px-1">
          {COLUMNS.map((column) => {
            const ColumnIcon = column.icon;
            const columnJobs = applications.filter((app) => app.status === column.id);

            return (
              <div
                key={column.id}
                className={`flex-1 min-w-[260px] max-w-[320px] rounded-xl bg-[#0B0F17]/80 border border-white/[0.06] flex flex-col ${column.accentBorder} shadow-card transition-all`}
              >
                {/* Column Header */}
                <div className="px-3.5 py-3 flex items-center justify-between border-b border-white/[0.05]">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${column.dotColor}`} />
                    <h3 className="font-semibold text-[13px] text-slate-200 tracking-tight">
                      {column.title}
                    </h3>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${column.badge}`}
                    >
                      {columnJobs.length}
                    </span>
                  </div>

                  {/* Inline '+' quick-add trigger button */}
                  <button
                    type="button"
                    onClick={() => onOpenAddModal(column.id)}
                    title={`Add card to ${column.title}`}
                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Droppable Area */}
                <Droppable droppableId={column.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`p-2.5 flex-1 flex flex-col min-h-[500px] rounded-b-xl transition-all duration-150 ${
                        snapshot.isDraggingOver
                          ? `${column.dropHighlight}`
                          : 'bg-transparent'
                      }`}
                    >
                      {columnJobs.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-white/[0.08] hover:border-white/[0.15] rounded-xl text-center group/empty transition-all">
                          <p className="text-[12px] text-slate-500 group-hover/empty:text-slate-400 transition-colors mb-2.5">
                            Drop cards here or click + to add
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpenAddModal(column.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white py-1 px-3 rounded-lg border border-white/[0.08] hover:border-brand-500/40 bg-white/[0.02] hover:bg-white/[0.05] transition-all"
                          >
                            <Plus className="w-3 h-3 text-slate-400" />
                            <span>Add card</span>
                          </button>
                        </div>
                      ) : (
                        columnJobs.map((job, index) => (
                          <JobCard
                            key={job.id}
                            job={job}
                            index={index}
                            onDelete={onDeleteJob}
                          />
                        ))
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </div>
    </DragDropContext>
  );
}
