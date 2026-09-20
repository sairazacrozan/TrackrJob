import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './lib/supabase';
import Auth from './components/Auth';
import KanbanBoard from './components/KanbanBoard';
import MetricsBar from './components/MetricsBar';
import AddJobModal from './components/AddJobModal';
import Toast from './components/Toast';
import { 
  Briefcase, 
  LogOut, 
  RefreshCw, 
  Loader2, 
  Sparkles, 
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [targetColumnStatus, setTargetColumnStatus] = useState('wishlist');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Check auth session on load & subscribe to changes
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (mounted) {
          setSession(session);
        }
      } catch (err) {
        console.error('Error fetching session:', err);
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    }

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  // Fetch applications for logged-in user
  const fetchApplications = useCallback(async () => {
    if (!session?.user?.id) return;

    setLoadingApps(true);
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (err) {
      console.error('Failed to load applications:', err);
      showToast(err.message || 'Failed to fetch job applications', 'error');
    } finally {
      setLoadingApps(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    if (session?.user?.id) {
      fetchApplications();
    } else {
      setApplications([]);
    }
  }, [session?.user?.id, fetchApplications]);

  // Handle Drag & Drop with Optimistic Updates
  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    // Dropped in the same spot
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const newStatus = destination.droppableId;
    const oldStatus = source.droppableId;

    // Store previous state for rollback if network fails
    const prevApplications = [...applications];

    // Optimistically update the status in local state
    setApplications((prev) =>
      prev.map((app) =>
        app.id.toString() === draggableId.toString()
          ? { ...app, status: newStatus }
          : app
      )
    );

    // If moved to a different column, sync with Supabase
    if (newStatus !== oldStatus) {
      try {
        const { error } = await supabase
          .from('applications')
          .update({ status: newStatus })
          .eq('id', draggableId);

        if (error) throw error;

        showToast(`Moved application to ${newStatus.toUpperCase()}`, 'success');
      } catch (err) {
        console.error('Failed to update status on server:', err);
        // Rollback state
        setApplications(prevApplications);
        showToast(`Failed to move card: ${err.message || 'Server error'}. Changes reverted.`, 'error');
      }
    }
  };

  // Add new application
  const handleAddJob = async (newJobData) => {
    if (!session?.user?.id) return;

    const payload = {
      ...newJobData,
      user_id: session.user.id,
    };

    const { data, error } = await supabase
      .from('applications')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    if (data) {
      setApplications((prev) => [data, ...prev]);
      showToast(`Added application at ${data.company_name}!`, 'success');
    }
  };

  // Delete an application
  const handleDeleteJob = async (jobId) => {
    const prevApplications = [...applications];
    setApplications((prev) => prev.filter((app) => app.id !== jobId));

    try {
      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', jobId);

      if (error) throw error;
      showToast('Application removed successfully', 'info');
    } catch (err) {
      console.error('Failed to delete job:', err);
      setApplications(prevApplications);
      showToast(`Could not delete application: ${err.message}`, 'error');
    }
  };

  // Filter applications by search query in-memory
  const filteredApplications = useMemo(() => {
    if (!searchQuery.trim()) return applications;

    const q = searchQuery.toLowerCase();
    return applications.filter((app) => {
      const company = (app.company_name || '').toLowerCase();
      const title = (app.job_title || '').toLowerCase();
      const location = (app.location || '').toLowerCase();
      const notes = (app.notes || '').toLowerCase();
      return (
        company.includes(q) ||
        title.includes(q) ||
        location.includes(q) ||
        notes.includes(q)
      );
    });
  }, [applications, searchQuery]);

  // Sign out
  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setSession(null);
      setApplications([]);
      showToast('Signed out successfully', 'info');
    } catch (err) {
      showToast(`Sign out error: ${err.message}`, 'error');
    }
  };

  const openAddModalWithStatus = (status = 'wishlist') => {
    setTargetColumnStatus(status);
    setIsAddModalOpen(true);
  };

  // Initial Auth Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
        <p className="text-sm font-medium tracking-wide">Loading TrackrJob...</p>
      </div>
    );
  }

  // If not logged in, render Auth screen
  if (!session) {
    return <Auth onAuthSuccess={(newSession) => setSession(newSession)} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-brand-500 selection:text-white">
      {/* Toast notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center shadow-glow">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-white tracking-tight">
                  Trackr<span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-indigo-300">Job</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20">
                  Pro
                </span>
              </div>
            </div>
          </div>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={fetchApplications}
              disabled={loadingApps}
              title="Refresh applications"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingApps ? 'animate-spin text-brand-400' : ''}`} />
            </button>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
              <div className="w-5 h-5 rounded-full bg-brand-600/30 text-brand-300 flex items-center justify-center font-semibold text-[10px]">
                {session.user.email ? session.user.email.charAt(0).toUpperCase() : <UserIcon className="w-3 h-3" />}
              </div>
              <span className="max-w-[160px] truncate text-slate-300">{session.user.email}</span>
            </div>

            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Metrics & Filter Bar */}
        <MetricsBar
          applications={applications}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenAddModal={openAddModalWithStatus}
        />

        {/* Loading Indicator for Apps */}
        {loadingApps && applications.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
            <p className="text-sm font-medium">Syncing your job applications...</p>
          </div>
        ) : (
          /* Kanban Board */
          <KanbanBoard
            applications={filteredApplications}
            onDragEnd={handleDragEnd}
            onDeleteJob={handleDeleteJob}
            onOpenAddModal={openAddModalWithStatus}
          />
        )}
      </main>

      {/* Add Job Modal */}
      <AddJobModal
        isOpen={isAddModalOpen}
        defaultStatus={targetColumnStatus}
        onClose={() => setIsAddModalOpen(false)}
        onAddJob={handleAddJob}
      />
    </div>
  );
}
