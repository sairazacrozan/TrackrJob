import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import JobCard from './JobCard';
import { Plus, Bookmark, Send, Users, Trophy, XCircle } from 'lucide-react';

export const COLUMNS = [
  {
    id: 'wishlist',
    title: 'Wishlist',
    icon: Bookmark,
    dotColor: 'bg-violet-500',
    topBorder: 'border-t-2 border-t-violet-500',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    dropHighlight: 'bg-violet-50/60 ring-2 ring-violet-500/20',
  },
  {
    id: 'applied',
    title: 'Applied',
    icon: Send,
    dotColor: 'bg-[#3867E8]',
    topBorder: 'border-t-2 border-t-[#3867E8]',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    dropHighlight: 'bg-blue-50/60 ring-2 ring-[#3867E8]/20',
  },
  {
    id: 'interviewing',
    title: 'Interviewing',
    icon: Users,
    dotColor: 'bg-amber-500',
    topBorder: 'border-t-2 border-t-amber-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    dropHighlight: 'bg-amber-50/60 ring-2 ring-amber-500/20',
  },
  {
    id: 'offer',
    title: 'Offer',
    icon: Trophy,
    dotColor: 'bg-emerald-500',
    topBorder: 'border-t-2 border-t-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dropHighlight: 'bg-emerald-50/60 ring-2 ring-emerald-500/20',
  },
  {
    id: 'rejected',
    title: 'Rejected',
    icon: XCircle,
    dotColor: 'bg-rose-500',
    topBorder: 'border-t-2 border-t-rose-500',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dropHighlight: 'bg-rose-50/60 ring-2 ring-rose-500/20',
  },
];

export default function KanbanBoard({
  applications,
  onDragEnd,
  onDeleteJob,
  onOpenAddModal,
  resumes = [],
  onPreviewResume,
}) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="w-full overflow-x-auto pb-6 pt-1 kanban-scroll">
        <div className="flex gap-4.5 min-w-[1240px] px-0.5">
          {COLUMNS.map((column) => {
            const columnJobs = applications.filter((app) => app.status === column.id);

            return (
              <div
                key={column.id}
                className={`flex-1 min-w-[270px] max-w-[330px] rounded-2xl bg-[#F7F8FA] border border-[#E9EDF3] flex flex-col ${column.topBorder} transition-all duration-150`}
              >
                {/* Column Header */}
                <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#E9EDF3] bg-white/60 rounded-t-2xl">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2 h-2 rounded-full ${column.dotColor}`} />
                    <h3 className="font-semibold text-[13px] text-[#202938] tracking-tight">
                      {column.title}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${column.badge}`}
                    >
                      {columnJobs.length}
                    </span>
                  </div>

                  {/* Inline '+' quick-add trigger button */}
                  <button
                    type="button"
                    onClick={() => onOpenAddModal(column.id)}
                    title={`Add card to ${column.title}`}
                    className="p-1 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-slate-200/60 transition-colors cursor-pointer"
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
                      className={`p-3 flex-1 flex flex-col min-h-[520px] rounded-b-2xl transition-all duration-150 ${
                        snapshot.isDraggingOver
                          ? `${column.dropHighlight}`
                          : 'bg-transparent'
                      }`}
                    >
                      {columnJobs.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-[#E2E8F0] hover:border-slate-300 rounded-xl text-center group/empty transition-all bg-white/40">
                          <p className="text-[12px] text-[#8490A3] group-hover/empty:text-[#475569] transition-colors mb-2.5">
                            No applications here yet
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpenAddModal(column.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-[#475569] hover:text-[#3867E8] py-1.5 px-3 rounded-lg border border-[#E9EDF3] hover:border-[#3867E8]/40 bg-white hover:bg-blue-50/50 shadow-subtle transition-all cursor-pointer font-medium"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#3867E8]" />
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
                            resumes={resumes}
                            onPreviewResume={onPreviewResume}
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
