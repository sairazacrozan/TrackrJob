import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import JobCard from './JobCard';
import { Plus, Bookmark, Send, Users, Trophy, XCircle } from 'lucide-react';

export const COLUMNS = [
  {
    id: 'wishlist',
    title: 'Wishlist',
    icon: Bookmark,
    color: 'text-violet-400',
    borderTop: 'border-t-violet-500',
    badgeBg: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
    dropHighlight: 'bg-violet-950/20 ring-1 ring-violet-500/40',
  },
  {
    id: 'applied',
    title: 'Applied',
    icon: Send,
    color: 'text-blue-400',
    borderTop: 'border-t-blue-500',
    badgeBg: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
    dropHighlight: 'bg-blue-950/20 ring-1 ring-blue-500/40',
  },
  {
    id: 'interviewing',
    title: 'Interviewing',
    icon: Users,
    color: 'text-amber-400',
    borderTop: 'border-t-amber-500',
    badgeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    dropHighlight: 'bg-amber-950/20 ring-1 ring-amber-500/40',
  },
  {
    id: 'offer',
    title: 'Offer',
    icon: Trophy,
    color: 'text-emerald-400',
    borderTop: 'border-t-emerald-500',
    badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    dropHighlight: 'bg-emerald-950/20 ring-1 ring-emerald-500/40',
  },
  {
    id: 'rejected',
    title: 'Rejected',
    icon: XCircle,
    color: 'text-rose-400',
    borderTop: 'border-t-rose-500',
    badgeBg: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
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
      <div className="w-full overflow-x-auto pb-6 pt-2 kanban-scroll">
        <div className="flex gap-4 min-w-[1150px] px-1">
          {COLUMNS.map((column) => {
            const ColumnIcon = column.icon;
            const columnJobs = applications.filter((app) => app.status === column.id);

            return (
              <div
                key={column.id}
                className={`flex-1 min-w-[260px] max-w-[320px] rounded-2xl bg-slate-900/60 border border-slate-800/80 shadow-card flex flex-col border-t-4 ${column.borderTop} transition-colors`}
              >
                {/* Column Header */}
                <div className="p-3.5 pb-2 flex items-center justify-between border-b border-slate-800/60">
                  <div className="flex items-center gap-2">
                    <ColumnIcon className={`w-4 h-4 ${column.color}`} />
                    <h3 className="font-semibold text-sm text-slate-200">
                      {column.title}
                    </h3>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium border ${column.badgeBg}`}
                    >
                      {columnJobs.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAddModal(column.id)}
                    title={`Add job to ${column.title}`}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Droppable Area */}
                <Droppable droppableId={column.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`p-3 flex-1 flex flex-col min-h-[480px] rounded-b-2xl transition-colors duration-150 ${
                        snapshot.isDraggingOver
                          ? `${column.dropHighlight}`
                          : 'bg-transparent'
                      }`}
                    >
                      {columnJobs.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-800/70 rounded-xl text-center">
                          <p className="text-xs text-slate-500 mb-2">No applications yet</p>
                          <button
                            type="button"
                            onClick={() => onOpenAddModal(column.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-brand-400 py-1 px-2.5 rounded-lg border border-slate-800 hover:border-brand-500/30 transition-all bg-slate-900/50"
                          >
                            <Plus className="w-3.5 h-3.5" />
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
