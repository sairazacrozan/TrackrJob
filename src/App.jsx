import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './lib/supabase';
import Auth from './components/Auth';
import KanbanBoard from './components/KanbanBoard';
import MetricsBar from './components/MetricsBar';
import AddJobModal from './components/AddJobModal';
import UpdatePasswordModal from './components/UpdatePasswordModal';
import AvailableJobs from './components/AvailableJobs';
import Toast from './components/Toast';
import { 
  Briefcase, 
  LogOut, 
  RefreshCw, 
  Loader2, 
  User as UserIcon,
  ChevronDown,
  Columns,
  Compass
} from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [targetColumnStatus, setTargetColumnStatus] = useState('wishlist');
  const [isRecoveryModalOpen, setIsRecoveryModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline' | 'explore'
  const [toast, setToast] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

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

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryModalOpen(true);
      }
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

    // If moved to a different column, sync with Supabase in background
    if (newStatus !== oldStatus) {
      try {
        const { error } = await supabase
          .from('applications')
          .update({ status: newStatus })
          .eq('id', draggableId);

        if (error) throw error;

        showToast(`Moved to ${newStatus.toUpperCase()}`, 'success');
      } catch (err) {
        console.error('Failed to update status on server:', err);
        // Rollback state
        setApplications(prevApplications);
        showToast(`Failed to update status. Reverted changes.`, 'error');
      }
    }
  };

  // Add new application (used by Modal & AvailableJobs)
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
      showToast(`Added application for ${data.company_name} to Wishlist!`, 'success');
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
      showToast('Application deleted', 'info');
    } catch (err) {
      console.error('Failed to delete job:', err);
      setApplications(prevApplications);
      showToast(`Could not delete: ${err.message}`, 'error');
    }
  };

  // In-memory search filter for Kanban view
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
      setProfileMenuOpen(false);
      showToast('Signed out successfully', 'info');
    } catch (err) {
      showToast(`Sign out error: ${err.message}`, 'error');
    }
  };

  const openAddModalWithStatus = (status = 'wishlist') => {
    setTargetColumnStatus(status);
    setIsAddModalOpen(true);
  };

  // Close profile dropdown when clicking outside
  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleDocumentClick = () => setProfileMenuOpen(false);
    window.addEventListener('click', handleDocumentClick);
    return () => window.removeEventListener('click', handleDocumentClick);
  }, [profileMenuOpen]);

  // Initial Auth Loading Screen
  if (authLoading) {
    return (
      <div className="min-h-screen w-full bg-[#080B11] flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
        <p className="text-xs font-medium tracking-wide">Initializing TrackrJob...</p>
      </div>
    );
  }

  // If not logged in, render Auth screen
  if (!session) {
    return (
      <>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
        <Auth onAuthSuccess={(newSession) => setSession(newSession)} />
        <UpdatePasswordModal
          isOpen={isRecoveryModalOpen}
          onClose={() => setIsRecoveryModalOpen(false)}
          onSuccess={() => showToast('Password updated successfully! You can now sign in.', 'success')}
        />
      </>
    );
  }

  const userEmail = session?.user?.email || 'user@example.com';
  const userInitial = userEmail.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#080B11] text-slate-100 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Toast notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Top Linear-style Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#080B11]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          {/* Logo & Brand + View Navigation Tabs */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.4)]">
                <Briefcase className="w-4 h-4 text-white" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-white tracking-tight">
                  Trackr<span className="text-blue-400">Job</span>
                </span>
                <span className="text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  PRO
                </span>
              </div>
            </div>

            {/* View Switcher Tabs */}
            <div className="hidden sm:flex items-center bg-[#090D16] p-0.5 rounded-lg border border-white/[0.06] text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('pipeline')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-all ${
                  activeTab === 'pipeline'
                    ? 'bg-[#151D2F] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Columns className="w-3.5 h-3.5 text-blue-400" />
                <span>My Pipeline</span>
                <span className="text-[10px] ml-1 px-1.5 py-0.2 rounded-full bg-white/[0.06] text-slate-300">
                  {applications.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('explore')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-all ${
                  activeTab === 'explore'
                    ? 'bg-[#151D2F] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-indigo-400" />
                <span>Explore Jobs</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-1 rounded border border-indigo-500/20">
                  New
                </span>
              </button>
            </div>
          </div>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-2.5">
            {/* Refresh Button */}
            <button
              onClick={fetchApplications}
              disabled={loadingApps}
              title="Refresh applications"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingApps ? 'animate-spin text-blue-400' : ''}`} />
            </button>

            {/* Clean User Profile Pill with Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setProfileMenuOpen(!profileMenuOpen);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all cursor-pointer text-xs"
              >
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-semibold text-[10px] shadow-sm">
                  {userInitial}
                </div>
                <span className="hidden sm:inline text-slate-300 max-w-[130px] truncate text-[11px]">
                  {userEmail}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* Profile Dropdown */}
              {profileMenuOpen && (
                <div 
                  className="absolute right-0 mt-2 w-48 rounded-xl bg-[#0E131F] border border-white/[0.08] shadow-2xl p-1 z-50 animate-in fade-in zoom-in-95 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-3 py-2 border-b border-white/[0.06]">
                    <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Signed in as</p>
                    <p className="text-xs text-slate-300 truncate mt-0.5">{userEmail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition-colors mt-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="sm:hidden flex items-center px-4 py-2 border-t border-white/[0.04] bg-[#090D16]/90 gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('pipeline')}
            className={`flex-1 py-1.5 rounded-lg font-medium text-center transition-all ${
              activeTab === 'pipeline'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400'
            }`}
          >
            My Pipeline ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`flex-1 py-1.5 rounded-lg font-medium text-center transition-all ${
              activeTab === 'explore'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400'
            }`}
          >
            Explore Jobs
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {activeTab === 'explore' ? (
          /* Available Jobs Feed */
          <AvailableJobs
            trackedApplications={applications}
            onTrackJob={handleAddJob}
          />
        ) : (
          /* Kanban Board & Metrics View */
          <>
            <MetricsBar
              applications={applications}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenAddModal={openAddModalWithStatus}
            />

            {loadingApps && applications.length === 0 ? (
              <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
                <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                <p className="text-xs font-medium text-slate-400">Syncing your job pipeline...</p>
              </div>
            ) : (
              <KanbanBoard
                applications={filteredApplications}
                onDragEnd={handleDragEnd}
                onDeleteJob={handleDeleteJob}
                onOpenAddModal={openAddModalWithStatus}
              />
            )}
          </>
        )}
      </main>

      {/* Add Job Modal */}
      <AddJobModal
        isOpen={isAddModalOpen}
        defaultStatus={targetColumnStatus}
        onClose={() => setIsAddModalOpen(false)}
        onAddJob={handleAddJob}
      />

      {/* Password Recovery / Reset Modal */}
      <UpdatePasswordModal
        isOpen={isRecoveryModalOpen}
        onClose={() => setIsRecoveryModalOpen(false)}
        onSuccess={() => showToast('Password updated successfully! You are now logged in.', 'success')}
      />
    </div>
  );
}
