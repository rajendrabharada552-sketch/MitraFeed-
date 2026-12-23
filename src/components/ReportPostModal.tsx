import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { LIMITS, PostItem, REPORT_REASONS, ReportReason } from '../types';

interface ReportPostModalProps {
  post: PostItem;
  accentButtonClass: string;
  onClose: () => void;
  onSubmit: (post: PostItem, reason: ReportReason, details: string) => Promise<void>;
}

export function ReportPostModal({
  post,
  accentButtonClass,
  onClose,
  onSubmit,
}: ReportPostModalProps) {
  const [reason, setReason] = useState<ReportReason>('Spam or misleading');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(post, reason, details.trim().slice(0, LIMITS.REPORT_DETAILS_MAX));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-6">
      <div className="animate-sheet-in gb-glass-strong w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-900/10 dark:border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-900/10 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-rose-500" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Report post
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Tell us why you are reporting @{post.authorUsername}&apos;s post on MitraFeed. Reports are saved privately to your account.
          </p>

          <div className="space-y-2">
            {REPORT_REASONS.map((option) => {
              const selected = reason === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setReason(option)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-left text-sm transition-colors ${
                    selected
                      ? 'border-rose-500 bg-rose-500/10 text-slate-950 dark:text-white font-medium'
                      : 'border-slate-900/10 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Additional notes (optional)
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={2}
              maxLength={LIMITS.REPORT_DETAILS_MAX}
              placeholder="Add helpful context..."
              className="w-full p-3 rounded-xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-900/15 dark:border-white/15 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`flex-1 min-h-[44px] rounded-xl text-sm font-semibold disabled:opacity-60 ${accentButtonClass}`}
            >
              {submitting ? 'Sending...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
