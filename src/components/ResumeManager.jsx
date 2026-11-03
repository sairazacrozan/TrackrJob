import React, { useState, useRef, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import ResumePreviewModal from './ResumePreviewModal';
import { 
  FileText, 
  Upload, 
  Download, 
  Eye, 
  Edit2, 
  Trash2, 
  Star, 
  Check, 
  Plus, 
  X, 
  Loader2, 
  AlertCircle, 
  Calendar, 
  HardDrive, 
  Layers, 
  FileCheck, 
  FileType,
  Sparkles
} from 'lucide-react';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export default function ResumeManager({
  session,
  resumes = [],
  applications = [],
  onResumesChange,
  onShowToast,
}) {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [customName, setCustomName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  // Preview & Rename Modal States
  const [previewResume, setPreviewResume] = useState(null);
  const [renamingResume, setRenamingResume] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameLoading, setRenameLoading] = useState(false);

  // Action Loading state (for delete/default)
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fileInputRef = useRef(null);

  // Compute application count per resume
  const usageCountMap = useMemo(() => {
    const map = {};
    applications.forEach((app) => {
      if (app.resume_id) {
        map[app.resume_id] = (map[app.resume_id] || 0) + 1;
      }
    });
    return map;
  }, [applications]);

  // Total storage used
  const totalSizeBytes = useMemo(() => {
    return resumes.reduce((acc, curr) => acc + (Number(curr.file_size) || 0), 0);
  }, [resumes]);

  const totalSizeFormatted = (totalSizeBytes / (1024 * 1024)).toFixed(2);
  const defaultResume = resumes.find((r) => r.is_default);

  // Validate file
  const validateFile = (file) => {
    if (!file) return 'Please choose a file.';

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_MIME_TYPES.includes(file.type)) {
      return 'Invalid file type. Only PDF, DOC, and DOCX files are supported.';
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `File exceeds the 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB). Please select a smaller file.`;
    }

    return null;
  };

  const handleFileSelection = (file) => {
    setUploadError('');
    const errorMsg = validateFile(file);
    if (errorMsg) {
      setUploadError(errorMsg);
      setSelectedFile(null);
      return;
    }

    // Check for duplicate file name
    const isDuplicate = resumes.some(
      (r) => r.file_name?.toLowerCase() === file.name.toLowerCase()
    );
    if (isDuplicate) {
      onShowToast(`Note: A resume with the filename "${file.name}" already exists.`, 'info');
    }

    setSelectedFile(file);

    // Auto-fill custom name from filename without extension
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    setCustomName(baseName.replace(/[_-]/g, ' '));
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  // Upload handler
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please choose a file to upload.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadProgress(10);

    // 1. Verify active authenticated user
    let activeUserId = session?.user?.id;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) {
        activeUserId = user.id;
      }
    } catch (authErr) {
      console.warn('Could not verify auth session with getUser():', authErr);
    }

    if (!activeUserId) {
      setUploadError('Authentication session not found. Please log in again to upload resumes.');
      setUploading(false);
      return;
    }

    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || 'pdf';
    const sanitizedFileName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    // Store in user-specific folder: <user_id>/<timestamp>-<filename>
    const storageFilePath = `${activeUserId}/${Date.now()}-${sanitizedFileName}`;

    // Map MIME type with fallback to ensure valid headers
    const mimeMap = {
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
    const fileContentType = selectedFile.type || mimeMap[ext] || 'application/octet-stream';

    let fileUploadedToStorage = false;

    // STEP 1: Upload file to Supabase Storage (resumes bucket)
    try {
      setUploadProgress(30);

      const { error: storageError } = await supabase.storage
        .from('resumes')
        .upload(storageFilePath, selectedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: fileContentType,
        });

      if (storageError) {
        console.error('Supabase Storage upload error details:', storageError);
        const isRls = storageError.message?.toLowerCase().includes('row-level security') ||
                      storageError.message?.toLowerCase().includes('violates');
        const detailMsg = isRls
          ? 'Storage RLS Policy Violation: Storage bucket "resumes" rejected this upload. Please execute the storage RLS policies in Supabase SQL Editor.'
          : (storageError.message || 'Unknown storage upload error.');
        throw new Error(`[Storage Error] ${detailMsg}`);
      }

      fileUploadedToStorage = true;
      setUploadProgress(65);
    } catch (storageErr) {
      console.error('Resume Storage Upload failed:', storageErr);
      setUploadError(storageErr.message || '[Storage Error] Failed to upload file to storage.');
      setUploading(false);
      return;
    }

    // STEP 2: Insert resume record into resumes database table
    try {
      const shouldSetDefault = isDefault || resumes.length === 0;

      // If this resume is set as default, unset other defaults for this user
      if (shouldSetDefault && resumes.length > 0) {
        const { error: resetErr } = await supabase
          .from('resumes')
          .update({ is_default: false })
          .eq('user_id', activeUserId);
        if (resetErr) {
          console.warn('Could not reset previous default resumes:', resetErr.message);
        }
      }

      const resumeRecord = {
        user_id: activeUserId,
        name: customName.trim() || selectedFile.name,
        file_name: selectedFile.name,
        file_path: storageFilePath,
        file_type: ext,
        file_size: selectedFile.size,
        is_default: shouldSetDefault,
      };

      const { data: insertedData, error: dbError } = await supabase
        .from('resumes')
        .insert([resumeRecord])
        .select()
        .single();

      if (dbError) {
        console.error('Supabase Database insert error details:', dbError);
        const isRls = dbError.message?.toLowerCase().includes('row-level security') ||
                      dbError.message?.toLowerCase().includes('violates');
        const detailMsg = isRls
          ? 'Database RLS Policy Violation: Table "resumes" rejected the insert. Please execute the resumes table RLS policies in Supabase SQL Editor.'
          : (dbError.message || 'Unknown database insertion error.');
        throw new Error(`[Database Error] ${detailMsg}`);
      }

      setUploadProgress(100);

      // Refresh parent resume list
      if (onResumesChange) {
        await onResumesChange();
      }

      onShowToast(`"${resumeRecord.name}" uploaded successfully!`, 'success');

      // Reset form
      setSelectedFile(null);
      setCustomName('');
      setIsDefault(false);
      setIsUploadOpen(false);
      setUploadProgress(0);
    } catch (dbErr) {
      console.error('Resume Database Insert failed:', dbErr);
      // Rollback storage upload if DB insert fails to avoid orphaned storage files
      if (fileUploadedToStorage) {
        try {
          await supabase.storage.from('resumes').remove([storageFilePath]);
          console.log('Cleaned up orphaned storage file after database error:', storageFilePath);
        } catch (cleanupErr) {
          console.warn('Storage cleanup rollback warning:', cleanupErr);
        }
      }
      setUploadError(dbErr.message || '[Database Error] Failed to save resume record.');
    } finally {
      setUploading(false);
    }
  };

  // Download resume file
  const handleDownload = async (resume) => {
    try {
      const { data, error } = await supabase.storage
        .from('resumes')
        .createSignedUrl(resume.file_path, 300, {
          download: resume.file_name,
        });

      if (error) throw error;

      const a = document.createElement('a');
      a.href = data.signedUrl;
      a.download = resume.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onShowToast(`Downloading ${resume.file_name}...`, 'info');
    } catch (err) {
      console.error('Download error:', err);
      onShowToast(`Download failed: ${err.message}`, 'error');
    }
  };

  // Set resume as default
  const handleSetDefault = async (resumeId) => {
    if (!session?.user?.id) return;
    setActionLoadingId(resumeId);

    try {
      // Unset all defaults for user
      await supabase
        .from('resumes')
        .update({ is_default: false })
        .eq('user_id', session.user.id);

      // Set target resume as default
      const { error } = await supabase
        .from('resumes')
        .update({ is_default: true })
        .eq('id', resumeId);

      if (error) throw error;

      if (onResumesChange) {
        await onResumesChange();
      }
      onShowToast('Default resume updated.', 'success');
    } catch (err) {
      console.error('Failed to set default resume:', err);
      onShowToast(`Could not update default resume: ${err.message}`, 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Delete resume
  const handleDelete = async (resume) => {
    const linkedCount = usageCountMap[resume.id] || 0;
    const warningMsg = linkedCount > 0
      ? `This resume is linked to ${linkedCount} job application${linkedCount > 1 ? 's' : ''}. Deleting it will detach it from those applications. Delete "${resume.name}"?`
      : `Delete resume "${resume.name}"? This action cannot be undone.`;

    if (!window.confirm(warningMsg)) return;

    setActionLoadingId(resume.id);
    try {
      // 1. Delete file from storage
      const { error: storageErr } = await supabase.storage
        .from('resumes')
        .remove([resume.file_path]);

      if (storageErr) {
        console.warn('Storage deletion warning (might already be deleted):', storageErr);
      }

      // 2. Delete row from resumes table
      const { error: dbErr } = await supabase
        .from('resumes')
        .delete()
        .eq('id', resume.id);

      if (dbErr) throw dbErr;

      if (onResumesChange) {
        await onResumesChange();
      }

      onShowToast(`Deleted "${resume.name}".`, 'info');
    } catch (err) {
      console.error('Delete resume failed:', err);
      onShowToast(`Failed to delete: ${err.message}`, 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Rename resume
  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renamingResume || !renameValue.trim()) return;

    setRenameLoading(true);
    try {
      const { error } = await supabase
        .from('resumes')
        .update({ name: renameValue.trim() })
        .eq('id', renamingResume.id);

      if (error) throw error;

      if (onResumesChange) {
        await onResumesChange();
      }
      onShowToast('Resume renamed successfully.', 'success');
      setRenamingResume(null);
    } catch (err) {
      console.error('Rename failed:', err);
      onShowToast(`Rename failed: ${err.message}`, 'error');
    } finally {
      setRenameLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Banner & Stats Overview */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E9EDF3] shadow-card relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-blue-50/50 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#3867E8] text-xs font-semibold mb-2.5">
              <FileCheck className="w-3.5 h-3.5" />
              <span>Tailored Document Management</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[#202938]">
              Resume Manager
            </h2>
            <p className="text-xs text-[#8490A3] mt-1 max-w-xl leading-relaxed">
              Upload and manage multiple versions of your resume tailored for specific roles. Connect them directly to your job applications with one click.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsUploadOpen(!isUploadOpen)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm hover:shadow transition-all cursor-pointer"
            >
              {isUploadOpen ? <X className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              <span>{isUploadOpen ? 'Close Uploader' : 'Upload Resume'}</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Pill Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 mt-5 border-t border-[#E9EDF3]">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F8FA] border border-[#E9EDF3]">
            <div className="p-2 rounded-lg bg-blue-50 border border-blue-100 text-[#3867E8]">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#8490A3]">Total Resumes</p>
              <p className="text-sm font-bold text-[#202938]">{resumes.length} versions</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F8FA] border border-[#E9EDF3]">
            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600">
              <Star className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#8490A3]">Default Version</p>
              <p className="text-sm font-bold text-[#202938] truncate">
                {defaultResume ? defaultResume.name : 'None selected'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F8FA] border border-[#E9EDF3]">
            <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600">
              <HardDrive className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#8490A3]">Storage Used</p>
              <p className="text-sm font-bold text-[#202938]">{totalSizeFormatted} MB of 50 MB</p>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Drawer / Section */}
      {isUploadOpen && (
        <div className="p-6 rounded-2xl bg-white border border-[#E9EDF3] shadow-card animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-center justify-between pb-4 border-b border-[#E9EDF3] mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#3867E8]">
                <Upload className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-sm font-bold text-[#202938]">Upload New Resume</h3>
            </div>
            <span className="text-[11px] text-[#8490A3]">Max file size: 5 MB (PDF, DOC, DOCX)</span>
          </div>

          {uploadError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {/* Drag & Drop Target */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-7 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
                dragActive
                  ? 'border-[#3867E8] bg-blue-50/50'
                  : selectedFile
                  ? 'border-emerald-300 bg-emerald-50/30'
                  : 'border-[#E2E8F0] hover:border-slate-300 bg-[#F7F8FA]/60 hover:bg-[#F7F8FA]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelection(e.target.files[0]);
                  }
                }}
                className="hidden"
              />

              {selectedFile ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-sm">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#202938]">{selectedFile.name}</p>
                    <p className="text-[11px] text-[#8490A3] mt-0.5">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready to upload
                    </p>
                  </div>
                  <span className="text-[11px] text-[#3867E8] font-medium hover:underline mt-1">
                    Click to choose a different file
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#3867E8] flex items-center justify-center shadow-subtle mb-1">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-semibold text-[#202938]">
                    Drag and drop your resume file here, or{' '}
                    <span className="text-[#3867E8]">browse files</span>
                  </p>
                  <p className="text-[11px] text-[#8490A3]">
                    Supports PDF, DOC, and DOCX formats up to 5 MB
                  </p>
                </div>
              )}
            </div>

            {/* Custom Label and Options */}
            {selectedFile && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                    Resume Title / Label
                  </label>
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Senior Fullstack Resume (2026)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                  />
                  <span className="text-[10px] text-[#8490A3] mt-1 block">
                    A friendly label to distinguish this version across your applications.
                  </span>
                </div>

                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E9EDF3] bg-[#F7F8FA] cursor-pointer hover:bg-slate-100 transition-colors">
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={(e) => setIsDefault(e.target.checked)}
                      className="w-4 h-4 rounded text-[#3867E8] focus:ring-[#3867E8]/20 border-[#E9EDF3]"
                    />
                    <div>
                      <span className="text-xs font-semibold text-[#202938] block">
                        Set as Default Resume
                      </span>
                      <span className="text-[10px] text-[#8490A3] block">
                        Pre-selects this version when adding new job applications.
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Upload progress */}
            {uploading && (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs text-[#8490A3]">
                  <span>Uploading to secure storage...</span>
                  <span className="font-semibold">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E9EDF3] overflow-hidden">
                  <div
                    className="h-full bg-[#3867E8] transition-all duration-300 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E9EDF3]">
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setIsUploadOpen(false);
                }}
                className="px-4 py-2 text-xs font-medium text-[#8490A3] hover:text-[#202938] hover:bg-[#F7F8FA] rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedFile || uploading}
                className="px-5 py-2.5 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white font-medium text-xs shadow-sm flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload Document</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Resumes List Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#202938] flex items-center gap-2">
            <span>Your Resume Library</span>
            <span className="text-xs font-normal text-[#8490A3]">({resumes.length})</span>
          </h3>
        </div>

        {resumes.length === 0 ? (
          /* Clean Empty State */
          <div className="py-20 rounded-2xl border border-dashed border-[#E2E8F0] text-center p-8 bg-white shadow-card">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[#3867E8] mx-auto flex items-center justify-center mb-3.5 shadow-subtle">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-[#202938]">No resumes uploaded yet</h4>
            <p className="text-xs text-[#8490A3] mt-1 max-w-sm mx-auto leading-relaxed">
              Upload your primary resume to link it to job applications, track which version was sent, and preview it anywhere.
            </p>
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload Your First Resume</span>
            </button>
          </div>
        ) : (
          /* Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5">
            {resumes.map((resume) => {
              const ext = resume.file_type?.toLowerCase() || 'pdf';
              const isPdf = ext === 'pdf';
              const formattedSize = (Number(resume.file_size) / (1024 * 1024)).toFixed(2);
              const formattedDate = resume.created_at
                ? new Date(resume.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Recent';

              const linkedAppsCount = usageCountMap[resume.id] || 0;
              const isLoading = actionLoadingId === resume.id;

              return (
                <div
                  key={resume.id}
                  className={`group relative rounded-2xl bg-white border transition-all duration-150 p-5 flex flex-col justify-between shadow-card hover:shadow-card-hover ${
                    resume.is_default
                      ? 'border-blue-300 ring-1 ring-blue-200/60'
                      : 'border-[#E9EDF3] hover:border-slate-300'
                  }`}
                >
                  <div>
                    {/* Top row: Icon, Name, and Default Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 font-bold text-xs ${
                            isPdf
                              ? 'bg-rose-50 border-rose-200 text-rose-600'
                              : 'bg-blue-50 border-blue-200 text-blue-600'
                          }`}
                        >
                          {ext.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-bold text-[#202938] group-hover:text-[#3867E8] transition-colors truncate">
                              {resume.name}
                            </h4>
                          </div>
                          <p className="text-[11px] text-[#8490A3] truncate mt-0.5" title={resume.file_name}>
                            {resume.file_name}
                          </p>
                        </div>
                      </div>

                      {resume.is_default && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                          <Check className="w-3 h-3" />
                          <span>Default</span>
                        </span>
                      )}
                    </div>

                    {/* Metadata: Size, Upload Date, Applications Linked */}
                    <div className="flex flex-wrap items-center gap-2 mt-4 text-[11px]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F8FA] border border-[#E9EDF3] text-[#475569]">
                        <HardDrive className="w-3 h-3 text-[#8490A3] shrink-0" />
                        <span>{formattedSize} MB</span>
                      </span>

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F8FA] border border-[#E9EDF3] text-[#8490A3]">
                        <Calendar className="w-3 h-3 text-[#8490A3] shrink-0" />
                        <span>{formattedDate}</span>
                      </span>

                      {linkedAppsCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[#3867E8] font-medium">
                          <Layers className="w-3 h-3 text-[#3867E8] shrink-0" />
                          <span>{linkedAppsCount} job{linkedAppsCount > 1 ? 's' : ''}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-5 pt-3.5 border-t border-[#E9EDF3] flex items-center justify-between gap-1.5">
                    {/* Left: Set Default button */}
                    <div>
                      {!resume.is_default ? (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleSetDefault(resume.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8490A3] hover:text-[#3867E8] p-1 rounded-md transition-colors cursor-pointer"
                          title="Set as your default resume for new applications"
                        >
                          <Star className="w-3 h-3" />
                          <span className="hidden sm:inline">Set default</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-medium">
                          Active Default
                        </span>
                      )}
                    </div>

                    {/* Right Action Icons: Preview, Download, Rename, Delete */}
                    <div className="flex items-center gap-1">
                      {/* Preview Button */}
                      <button
                        type="button"
                        onClick={() => setPreviewResume(resume)}
                        title={isPdf ? "Preview document" : "View file details"}
                        className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#3867E8] hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {/* Download Button */}
                      <button
                        type="button"
                        onClick={() => handleDownload(resume)}
                        title="Download file"
                        className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#3867E8] hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>

                      {/* Rename Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingResume(resume);
                          setRenameValue(resume.name);
                        }}
                        title="Rename resume label"
                        className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleDelete(resume)}
                        title="Delete resume"
                        className="p-1.5 rounded-lg text-[#8490A3] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        {isLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* In-App Preview Modal */}
      {previewResume && (
        <ResumePreviewModal
          isOpen={Boolean(previewResume)}
          resume={previewResume}
          onClose={() => setPreviewResume(null)}
        />
      )}

      {/* Rename Dialog Modal */}
      {renamingResume && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setRenamingResume(null)}
        >
          <div 
            className="w-full max-w-sm rounded-2xl bg-white border border-[#E9EDF3] shadow-modal p-5 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold text-[#202938]">Rename Resume Label</h4>
              <button
                type="button"
                onClick={() => setRenamingResume(null)}
                className="p-1 rounded-lg text-[#8490A3] hover:text-[#202938]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRenameSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                  Resume Name
                </label>
                <input
                  type="text"
                  required
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E9EDF3]">
                <button
                  type="button"
                  onClick={() => setRenamingResume(null)}
                  className="px-3 py-1.5 text-xs text-[#8490A3] hover:text-[#202938]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renameLoading || !renameValue.trim()}
                  className="px-4 py-2 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
                >
                  {renameLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

