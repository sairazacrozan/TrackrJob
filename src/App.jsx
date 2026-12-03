import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, initialAuthUrlState, consumeEarlyPasswordRecovery } from './lib/supabase';
import Auth from './components/Auth';
import KanbanBoard from './components/KanbanBoard';
import MetricsBar from './components/MetricsBar';
import AddJobModal from './components/AddJobModal';
import UpdatePasswordModal from './components/UpdatePasswordModal';
import AvailableJobs from './components/AvailableJobs';
import ResumeManager from './components/ResumeManager';
import ResumePreviewModal from './components/ResumePreviewModal';
import Toast from './components/Toast';
import { 
  Briefcase, 
  LogOut, 
  RefreshCw, 
  Loader2, 
  ChevronDown,
  Columns,
  Compass,
  FileText,
  Plus,
  Menu,
  X
} from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [loadingResumes, setLoadingResumes] = useState(false);
  const [previewModalResume, setPreviewModalResume] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [targetColumnStatus, setTargetColumnStatus] = useState('wishlist');
  const [isRecoveryModalOpen, setIsRecoveryModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup' | 'reset'
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline' | 'explore' | 'resumes'
  const [toast, setToast] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Check auth session on load & subscribe to changes
  useEffect(() => {
    let mounted = true;

    // Check for error parameters in URL (captured synchronously before Supabase mutates URL)
    const checkUrlAuthErrors = () => {
      if (typeof window === 'undefined') return false;

      const hashStr = window.location.hash ? window.location.hash.substring(1) : '';
      const searchStr = window.location.search ? window.location.search.substring(1) : '';
      const params = new URLSearchParams(hashStr || searchStr);

      const error = initialAuthUrlState.error || params.get('error') || params.get('error_code');
      const errorDescription =
        initialAuthUrlState.errorDescription || params.get('error_description');

      if (error || errorDescription) {
        let msg = 'The password reset link is invalid, expired, or has already been used. Please request a new one.';

        if (error === 'otp_expired' || errorDescription?.toLowerCase().includes('expired')) {
          msg = 'Your password reset link has expired. For security reasons, recovery links are only valid for a limited time. Please request a new link.';
        } else if (errorDescription) {
          msg = decodeURIComponent(errorDescription.replace(/\+/g, ' '));
        }

        console.warn('[TrackrJob Auth] Detected recovery error in URL:', { error, errorDescription });

        // Clean URL so the error params don't persist in address bar
        window.history.replaceState(null, '', window.location.pathname);
        if (mounted) {
          setAuthError(msg);
          setAuthMode('reset');
          showToast(msg, 'error');
        }
        return true;
      }
      return false;
    };

    const hasUrlError = checkUrlAuthErrors();

    // Detect recovery intent from either early auth event, captured URL state, or live URL
    const earlyRecovery = consumeEarlyPasswordRecovery();
    const hasRecoverySignal =
      !hasUrlError &&
      (earlyRecovery ||
        initialAuthUrlState.isRecovery ||
        (typeof window !== 'undefined' &&
          ((window.location.hash || '').includes('type=recovery') ||
            (window.location.search || '').includes('type=recovery'))));

    if (hasRecoverySignal) {
      if (import.meta.env.DEV) {
        console.log('[TrackrJob Auth] Recovery flow detected on startup.');
      }
      setIsRecoveryModalOpen(true);
    }

    async function initializeAuth() {
      try {
        // Support token_hash query param links if Supabase email template sends token_hash
        if (!hasUrlError && initialAuthUrlState.tokenHash && initialAuthUrlState.type === 'recovery') {
          const { data: verifyData, error: verifyErr } = await supabase.auth.verifyOtp({
            token_hash: initialAuthUrlState.tokenHash,
            type: 'recovery',
          });
          if (verifyErr) {
            console.warn('[TrackrJob Auth] verifyOtp recovery error:', verifyErr);
            if (mounted) {
              setIsRecoveryModalOpen(false);
              window.history.replaceState(null, '', window.location.pathname);
              setAuthError('Your password reset link is invalid or has expired. Please request a new link.');
              setAuthMode('reset');
              showToast('Password reset link is invalid or expired.', 'error');
            }
            return;
          }
          if (mounted && verifyData?.session) {
            setSession(verifyData.session);
            setIsRecoveryModalOpen(true);
            window.history.replaceState(null, '', window.location.pathname);
            return;
          }
        }

        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (mounted) {
          setSession(initialSession);
        }
      } catch (err) {
        console.error('[TrackrJob Auth] Error fetching initial session:', err);
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    }

    initializeAuth();

    // Single Supabase auth event listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      if (import.meta.env.DEV) {
        console.log('[TrackrJob Auth] onAuthStateChange event:', event, newSession?.user?.email);
      }

      setAuthLoading(false);

      if (event === 'PASSWORD_RECOVERY') {
        setSession(newSession);
        setIsRecoveryModalOpen(true);
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
        setApplications([]);
        setResumes([]);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setSession(newSession);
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

  // Fetch resumes for logged-in user
  const fetchResumes = useCallback(async () => {
    if (!session?.user?.id) return;

    setLoadingResumes(true);
    try {
      const { data, error } = await supabase
        .from('resumes')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) {
        // If table doesn't exist yet before user runs SQL migration, log a friendly note
        console.warn('Note on resumes query:', error.message);
        return;
      }
      setResumes(data || []);
    } catch (err) {
      console.error('Failed to load resumes:', err);
    } finally {
      setLoadingResumes(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    if (session?.user?.id && !isRecoveryModalOpen) {
      fetchApplications();
      fetchResumes();
    } else if (!session?.user?.id) {
      setApplications([]);
      setResumes([]);
    }
  }, [session?.user?.id, isRecoveryModalOpen, fetchApplications, fetchResumes]);

  // Handle Drag & Drop with Optimistic Updates
  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const newStatus = destination.droppableId;
    const oldStatus = source.droppableId;

    const prevApplications = [...applications];

    setApplications((prev) =>
      prev.map((app) =>
        app.id.toString() === draggableId.toString()
          ? { ...app, status: newStatus }
          : app
      )
    );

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
      showToast(`Added application for ${data.company_name}!`, 'success');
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
      setResumes([]);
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

  // Handle password recovery success:
  const handlePasswordUpdateSuccess = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[TrackrJob Auth] Sign out error after recovery:', err);
    }
    setSession(null);
    setIsRecoveryModalOpen(false);
    window.history.replaceState(null, '', window.location.pathname);
    setAuthMode('signin');
    setAuthError('');
    setAuthSuccess('Password updated successfully! Please sign in with your new password.');
    showToast('Password updated successfully! Please sign in with your new password.', 'success');
  };

  // Handle closing / cancelling recovery modal:
  const handleCloseRecoveryModal = async (redirectMode = 'signin') => {
    try {
      await supabase.auth.signOut();
    } catch (_) {}
    setSession(null);
    setIsRecoveryModalOpen(false);
    window.history.replaceState(null, '', window.location.pathname);
    setAuthMode(redirectMode === 'reset' ? 'reset' : 'signin');
    if (redirectMode !== 'reset') {
      showToast('Password reset cancelled. Please sign in or request a new link.', 'info');
    }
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
      <div className="min-h-screen w-full bg-[#F7F8FA] flex flex-col items-center justify-center text-[#8490A3] gap-3.5">
        <div className="w-10 h-10 rounded-2xl bg-white border border-[#E9EDF3] shadow-card flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#3867E8]" />
        </div>
        <p className="text-xs font-semibold text-[#202938] tracking-tight">Initializing TrackrJob...</p>
      </div>
    );
  }

  // Active Password Recovery Flow:
  if (isRecoveryModalOpen) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F7F8FA] relative">
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
        <UpdatePasswordModal
          isOpen={true}
          onClose={() => handleCloseRecoveryModal('signin')}
          onRequestNewLink={() => handleCloseRecoveryModal('reset')}
          onSuccess={handlePasswordUpdateSuccess}
        />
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
        <Auth 
          onAuthSuccess={(newSession) => setSession(newSession)}
          initialMode={authMode}
          initialError={authError}
          initialSuccess={authSuccess}
        />
      </>
    );
  }

  const userEmail = session?.user?.email || 'user@example.com';
  const userInitial = userEmail.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#202938] flex flex-col md:flex-row selection:bg-[#3867E8] selection:text-white">
      {/* Toast notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-[#E9EDF3] px-4 py-3 flex items-center justify-between shadow-subtle">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#3867E8] text-white flex items-center justify-center shadow-sm">
            <Briefcase className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight text-[#202938]">
            Trackr<span className="text-[#3867E8]">Job</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openAddModalWithStatus('wishlist')}
            className="p-1.5 rounded-lg bg-[#EEF3FF] text-[#3867E8] border border-blue-200 cursor-pointer"
            aria-label="Add application"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-[#F7F8FA] border border-[#E9EDF3] cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Drawer Overlay */}
      {mobileMenuOpen && (
        <div 
          className="md:hidden fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs top-14"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div 
            className="bg-white border-b border-[#E9EDF3] p-4 space-y-3 shadow-dropdown"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pipeline');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'pipeline'
                    ? 'bg-[#EEF3FF] text-[#3867E8] border border-blue-200/60'
                    : 'text-[#475569] hover:bg-[#F7F8FA]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Columns className="w-4 h-4 text-[#3867E8]" />
                  <span>My Pipeline</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-[#3867E8] border border-blue-200 font-bold">
                  {applications.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('explore');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'explore'
                    ? 'bg-[#EEF3FF] text-[#3867E8] border border-blue-200/60'
                    : 'text-[#475569] hover:bg-[#F7F8FA]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-[#3867E8]" />
                  <span>Explore Jobs</span>
                </div>
                <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-[#3867E8] border border-blue-200 font-bold">
                  New
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('resumes');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'resumes'
                    ? 'bg-[#EEF3FF] text-[#3867E8] border border-blue-200/60'
                    : 'text-[#475569] hover:bg-[#F7F8FA]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#3867E8]" />
                  <span>Resumes</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-[#3867E8] border border-blue-200 font-bold">
                  {resumes.length}
                </span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#E9EDF3] flex items-center justify-between">
              <div className="flex items-center gap-2 truncate">
                <div className="w-6 h-6 rounded-full bg-[#3867E8] text-white flex items-center justify-center font-bold text-xs">
                  {userInitial}
                </div>
                <span className="text-xs text-[#475569] truncate max-w-[170px]">{userEmail}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs flex items-center gap-1 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop White Sidebar */}
      <aside className="hidden md:flex w-[260px] shrink-0 min-h-screen bg-white border-r border-[#E9EDF3] flex-col justify-between sticky top-0 h-screen z-30">
        <div>
          {/* Sidebar Header & Brand */}
          <div className="px-5 py-5 border-b border-[#E9EDF3] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#3867E8] text-white flex items-center justify-center shadow-sm">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-[#202938]">
                  Trackr<span className="text-[#3867E8]">Job</span>
                </span>
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-[#EEF3FF] text-[#3867E8] border border-blue-200">
                  PRO
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action CTA Button */}
          <div className="p-4 pb-2">
            <button
              type="button"
              onClick={() => openAddModalWithStatus('wishlist')}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm hover:shadow transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Application</span>
            </button>
          </div>

          {/* Sidebar Nav Items */}
          <div className="px-3 py-3 space-y-1">
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-[#8490A3]">
              Workspace
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('pipeline')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'pipeline'
                  ? 'bg-[#EEF3FF] text-[#3867E8] border border-blue-200/60 shadow-subtle'
                  : 'text-[#475569] hover:text-[#202938] hover:bg-[#F7F8FA]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Columns className={`w-4 h-4 ${activeTab === 'pipeline' ? 'text-[#3867E8]' : 'text-[#8490A3]'}`} />
                <span>My Pipeline</span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-colors ${
                activeTab === 'pipeline'
                  ? 'bg-white text-[#3867E8] border border-blue-200'
                  : 'bg-[#F7F8FA] text-[#8490A3] border border-[#E9EDF3]'
              }`}>
                {applications.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-[#EEF3FF] text-[#3867E8] border border-blue-200/60 shadow-subtle'
                  : 'text-[#475569] hover:text-[#202938] hover:bg-[#F7F8FA]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className={`w-4 h-4 ${activeTab === 'explore' ? 'text-[#3867E8]' : 'text-[#8490A3]'}`} />
                <span>Explore Jobs</span>
              </div>
              <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-[#3867E8] border border-blue-200 font-bold">
                New
              </span>
            </button>

            {/* Resumes Navigation Item (Task 1) */}
            <button
              type="button"
              onClick={() => setActiveTab('resumes')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'resumes'
                  ? 'bg-[#EEF3FF] text-[#3867E8] border border-blue-200/60 shadow-subtle'
                  : 'text-[#475569] hover:text-[#202938] hover:bg-[#F7F8FA]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className={`w-4 h-4 ${activeTab === 'resumes' ? 'text-[#3867E8]' : 'text-[#8490A3]'}`} />
                <span>Resumes</span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-colors ${
                activeTab === 'resumes'
                  ? 'bg-white text-[#3867E8] border border-blue-200'
                  : 'bg-[#F7F8FA] text-[#8490A3] border border-[#E9EDF3]'
              }`}>
                {resumes.length}
              </span>
            </button>
          </div>
        </div>

        {/* User Profile & Actions Footer */}
        <div className="p-3 border-t border-[#E9EDF3] bg-[#F7F8FA]/60">
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setProfileMenuOpen(!profileMenuOpen);
              }}
              className="w-full flex items-center justify-between p-2 rounded-xl bg-white border border-[#E9EDF3] hover:border-slate-300 hover:shadow-subtle transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#3867E8] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                  {userInitial}
                </div>
                <div className="text-left min-w-0">
                  <p className="text-[11px] font-semibold text-[#202938] truncate">{userEmail.split('@')[0]}</p>
                  <p className="text-[10px] text-[#8490A3] truncate">{userEmail}</p>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#8490A3] shrink-0" />
            </button>

            {/* Profile Popover Menu */}
            {profileMenuOpen && (
              <div 
                className="absolute bottom-full left-0 right-0 mb-2 rounded-xl bg-white border border-[#E9EDF3] shadow-dropdown p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-3 py-2 border-b border-[#E9EDF3]">
                  <p className="text-[10px] uppercase font-bold text-[#8490A3] tracking-wider">Signed in as</p>
                  <p className="text-xs text-[#202938] font-medium truncate mt-0.5">{userEmail}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    fetchApplications();
                    fetchResumes();
                    setProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#475569] hover:text-[#202938] hover:bg-[#F7F8FA] transition-colors mt-1 font-medium cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingApps || loadingResumes ? 'animate-spin text-[#3867E8]' : 'text-[#8490A3]'}`} />
                  <span>Sync Everything</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-600 hover:bg-rose-50 transition-colors mt-0.5 font-medium cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#F7F8FA]">
        {/* Desktop Top Header Bar */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white border-b border-[#E9EDF3]">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#202938]">
              {activeTab === 'resumes' 
                ? 'Resume Manager'
                : activeTab === 'pipeline' 
                ? 'Job Applications Pipeline' 
                : 'Discover Opportunities'}
            </h1>
            <p className="text-xs text-[#8490A3]">
              {activeTab === 'resumes'
                ? 'Upload, tailor, and organize your resume versions for targeted applications'
                : activeTab === 'pipeline' 
                ? 'Organize, track, and advance your job applications with real-time sync'
                : 'Curated roles from top tech companies ready to add to your board'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                fetchApplications();
                fetchResumes();
              }}
              disabled={loadingApps || loadingResumes}
              title="Refresh applications and resumes"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F8FA] hover:bg-slate-200/60 border border-[#E9EDF3] text-xs font-semibold text-[#475569] hover:text-[#202938] transition-colors disabled:opacity-50 cursor-pointer shadow-subtle"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingApps || loadingResumes ? 'animate-spin text-[#3867E8]' : 'text-[#8490A3]'}`} />
              <span>{loadingApps || loadingResumes ? 'Syncing...' : 'Sync'}</span>
            </button>
          </div>
        </header>

        {/* View Content */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] mx-auto">
          {activeTab === 'resumes' ? (
            /* Resume Manager View */
            <ResumeManager
              session={session}
              resumes={resumes}
              applications={applications}
              onResumesChange={fetchResumes}
              onShowToast={showToast}
            />
          ) : activeTab === 'explore' ? (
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
                <div className="py-24 flex flex-col items-center justify-center text-[#8490A3] gap-3 bg-white border border-[#E9EDF3] rounded-2xl shadow-card">
                  <div className="w-10 h-10 rounded-2xl bg-[#EEF3FF] flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-[#3867E8]" />
                  </div>
                  <p className="text-xs font-semibold text-[#202938]">Syncing your job pipeline...</p>
                </div>
              ) : (
                <KanbanBoard
                  applications={filteredApplications}
                  onDragEnd={handleDragEnd}
                  onDeleteJob={handleDeleteJob}
                  onOpenAddModal={openAddModalWithStatus}
                  resumes={resumes}
                  onPreviewResume={(r) => setPreviewModalResume(r)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Add Job Modal (with resumes list passed) */}
      <AddJobModal
        isOpen={isAddModalOpen}
        defaultStatus={targetColumnStatus}
        resumes={resumes}
        onClose={() => setIsAddModalOpen(false)}
        onAddJob={handleAddJob}
      />

      {/* Global In-App Resume Preview Modal */}
      {previewModalResume && (
        <ResumePreviewModal
          isOpen={Boolean(previewModalResume)}
          resume={previewModalResume}
          onClose={() => setPreviewModalResume(null)}
        />
      )}
    </div>
  );
}
