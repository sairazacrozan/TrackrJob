import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ message, type = 'info', onClose }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  const config = {
    success: {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
      accentBg: 'bg-emerald-50 border-emerald-200',
    },
    error: {
      icon: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />,
      accentBg: 'bg-rose-50 border-rose-200',
    },
    info: {
      icon: <Info className="w-4 h-4 text-[#3867E8] shrink-0" />,
      accentBg: 'bg-blue-50 border-blue-200',
    },
  };

  const current = config[type] || config.info;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-[#E9EDF3] shadow-dropdown animate-in slide-in-from-bottom-5 duration-200 text-xs text-[#202938] max-w-sm">
      <div className={`p-1 rounded-lg border ${current.accentBg}`}>
        {current.icon}
      </div>
      <span className="font-medium text-[#202938] leading-tight flex-1">
        {message}
      </span>
      <button
        onClick={onClose}
        className="p-1 rounded-md text-[#8490A3] hover:text-[#202938] hover:bg-[#F7F8FA] transition-colors ml-2"
        aria-label="Close notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
