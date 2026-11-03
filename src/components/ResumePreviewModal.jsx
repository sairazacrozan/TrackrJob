import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  X, 
  Download, 
  ExternalLink, 
  Loader2, 
  FileText, 
  AlertCircle,
  FileType
} from 'lucide-react';

export default function ResumePreviewModal({ isOpen, onClose, resume }) {
  const [signedUrl, setSignedUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadSignedUrl() {
      if (!isOpen || !resume) return;

      setLoading(true);
      setError('');
      setSignedUrl(null);

      try {
        const { data, error: signedErr } = await supabase.storage
          .from('resumes')
          .createSignedUrl(resume.file_path, 300); // 5 minutes valid

        if (signedErr) throw signedErr;

        if (isMounted) {
          setSignedUrl(data.signedUrl);
        }
      } catch (err) {
        console.error('Failed to create preview signed URL:', err);
        if (isMounted) {
          setError(err.message || 'Failed to load resume preview.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadSignedUrl();

    return () => {
      isMounted = false;
    };
  }, [isOpen, resume]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !resume) return null;

  const isPdf = resume.file_type?.toLowerCase() === 'pdf';

  const handleDownload = async () => {
    try {
      const { data, error: dlErr } = await supabase.storage
        .from('resumes')
        .createSignedUrl(resume.file_path, 300, {
          download: resume.file_name,
        });

      if (dlErr) throw dlErr;

      const link = document.createElement('a');
      link.href = data.signedUrl;
      link.download = resume.file_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download failed:', err);
      alert(`Could not download resume: ${err.message}`);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className={`w-full ${isPdf ? 'max-w-4xl h-[88vh]' : 'max-w-md'} bg-white border border-[#E9EDF3] rounded-2xl shadow-modal overflow-hidden flex flex-col animate-in zoom-in-95 duration-200`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E9EDF3] bg-[#F7F8FA] shrink-0">
          <div className="flex items-center gap-3 min-w-0 pr-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#3867E8] shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#202938] truncate tracking-tight">
                {resume.name}
              </h3>
              <p className="text-xs text-[#8490A3] truncate">
                {resume.file_name} • {(resume.file_size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {signedUrl && isPdf && (
              <a
                href={signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in new browser tab"
                className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={handleDownload}
              title="Download file"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-slate-200/50 transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 bg-[#F7F8FA] relative flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-[#8490A3]">
              <div className="w-10 h-10 rounded-2xl bg-white border border-[#E9EDF3] shadow-card flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#3867E8]" />
              </div>
              <p className="text-xs font-medium text-[#202938]">Generating secure preview...</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center max-w-sm">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mx-auto flex items-center justify-center mb-3">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-semibold text-[#202938]">Preview Unavailable</h4>
              <p className="text-xs text-[#8490A3] mt-1.5">{error}</p>
              <button
                type="button"
                onClick={handleDownload}
                className="mt-4 px-4 py-2 rounded-xl bg-[#3867E8] text-white text-xs font-medium shadow-sm"
              >
                Download File Instead
              </button>
            </div>
          ) : isPdf && signedUrl ? (
            <iframe
              src={signedUrl}
              title={`Preview of ${resume.name}`}
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            /* Word Document (DOC / DOCX) fallback notice */
            <div className="p-8 text-center max-w-md bg-white rounded-2xl border border-[#E9EDF3] shadow-card m-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[#3867E8] mx-auto flex items-center justify-center mb-3">
                <FileType className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-[#202938]">
                {resume.file_type.toUpperCase()} Document
              </h4>
              <p className="text-xs text-[#8490A3] mt-2 leading-relaxed">
                Word documents cannot be previewed natively in the browser without public third-party viewers. Download the document to view or edit locally.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download {resume.file_name}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

