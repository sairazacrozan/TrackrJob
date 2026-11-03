import React, { useState, useEffect } from 'react';
import { 
  X, 
  Briefcase, 
  Building, 
  MapPin, 
  DollarSign, 
  Calendar, 
  Link2, 
  FileText, 
  Loader2, 
  Plus 
} from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'applied', label: 'Applied' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
];

export default function AddJobModal({ 
  isOpen, 
  onClose, 
  onAddJob, 
  defaultStatus = 'wishlist',
  resumes = [] 
}) {
  const [formData, setFormData] = useState({
    company_name: '',
    job_title: '',
    location: '',
    salary_range: '',
    status: defaultStatus,
    job_url: '',
    applied_date: new Date().toISOString().split('T')[0],
    resume_id: '',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultRes = resumes.find((r) => r.is_default);
      setFormData((prev) => ({
        ...prev,
        status: defaultStatus || 'wishlist',
        resume_id: defaultRes ? defaultRes.id : (resumes[0]?.id || ''),
      }));
      setError('');
    }
  }, [isOpen, defaultStatus, resumes]);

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

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.company_name.trim() || !formData.job_title.trim()) {
      setError('Company name and Job title are required.');
      return;
    }

    setLoading(true);
    try {
      await onAddJob({
        ...formData,
        company_name: formData.company_name.trim(),
        job_title: formData.job_title.trim(),
        location: formData.location.trim() || null,
        salary_range: formData.salary_range.trim() || null,
        job_url: formData.job_url.trim() || null,
        applied_date: formData.applied_date || null,
        resume_id: formData.resume_id || null,
        notes: formData.notes.trim() || null,
      });

      // Reset form and close
      setFormData({
        company_name: '',
        job_title: '',
        location: '',
        salary_range: '',
        status: 'wishlist',
        job_url: '',
        applied_date: new Date().toISOString().split('T')[0],
        resume_id: '',
        notes: '',
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to add application.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg rounded-2xl bg-white border border-[#E9EDF3] shadow-modal overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E9EDF3] bg-[#F7F8FA]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#3867E8]">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#202938] tracking-tight">Add Job Application</h2>
              <p className="text-xs text-[#8490A3]">Track a new opportunity in your pipeline</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8490A3] hover:text-[#202938] hover:bg-slate-200/50 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {/* Row 1: Company & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Company Name <span className="text-[#3867E8]">*</span>
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleChange}
                  placeholder="e.g. Linear, Stripe"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Job Title <span className="text-[#3867E8]">*</span>
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  name="job_title"
                  value={formData.job_title}
                  onChange={handleChange}
                  placeholder="e.g. Product Engineer"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Location & Salary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Location
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. Remote / NYC"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Salary Range
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="salary_range"
                  value={formData.salary_range}
                  onChange={handleChange}
                  placeholder="e.g. $150k - $180k"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Status & Applied Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Pipeline Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs cursor-pointer shadow-subtle"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
                Applied Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  name="applied_date"
                  value={formData.applied_date}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
                />
              </div>
            </div>
          </div>

          {/* Row 4: Resume Used (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938]">
                Resume Used <span className="text-[10px] text-[#8490A3] font-normal lowercase">(optional)</span>
              </label>
              {resumes.length === 0 && (
                <span className="text-[10px] text-[#8490A3]">No resumes uploaded yet</span>
              )}
            </div>
            <div className="relative">
              <FileText className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                name="resume_id"
                value={formData.resume_id}
                onChange={handleChange}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs cursor-pointer shadow-subtle"
              >
                <option value="">None / Not specified</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} {r.is_default ? '★ (Default)' : ''} ({r.file_type.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Job URL */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
              Job Posting URL
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                name="job_url"
                value={formData.job_url}
                onChange={handleChange}
                placeholder="https://jobs.lever.co/example/123"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs transition-all shadow-subtle"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#202938] mb-1.5">
              Notes & Context
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 text-[#8490A3] absolute left-3.5 top-3" />
              <textarea
                name="notes"
                rows={3}
                value={formData.notes}
                onChange={handleChange}
                placeholder="Interview notes, recruiter details, referral info..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E9EDF3] text-[#202938] placeholder-[#94A3B8] focus:ring-2 focus:ring-[#3867E8]/15 focus:border-[#3867E8] outline-none text-xs resize-none shadow-subtle"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E9EDF3]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#8490A3] hover:text-[#202938] hover:bg-[#F7F8FA] rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-[#3867E8] hover:bg-[#2954D1] text-white font-medium text-xs shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Application</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
