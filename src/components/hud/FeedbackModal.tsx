import { useState, type FormEvent } from 'react';
import { Bug, Lightbulb, MessageSquareHeart, Send, X } from 'lucide-react';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { submitBetaFeedback } from '../../services/cloudSync.ts';
import { useAuthStore } from '../../store/useAuthStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

type FeedbackCategory = 'bug' | 'idea' | 'general';

const CATEGORIES: readonly { id: FeedbackCategory; label: string; Icon: typeof Bug }[] = [
  { id: 'bug', label: 'Bug Report', Icon: Bug },
  { id: 'idea', label: 'Feature / Item', Icon: Lightbulb },
  { id: 'general', label: 'General', Icon: MessageSquareHeart },
];

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
  onSubmitted: (message: string) => void;
}

export function FeedbackModal({
  isOpen,
  onClose,
  timeOfDay,
  onSubmitted,
}: FeedbackModalProps) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const [category, setCategory] = useState<FeedbackCategory>('idea');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const cardClass = isDark
    ? 'bg-[#1D212B]/96 border border-white/12 text-[#F3EFE6] shadow-2xl'
    : 'bg-[#FBF9F6]/97 border border-black/8 text-[#2C2A29] shadow-2xl';
  const inputClass = isDark
    ? 'bg-white/6 border border-white/12 text-[#F3EFE6] placeholder:text-[#8E8B86] focus:border-accent-primary'
    : 'bg-white border border-black/10 text-[#2C2A29] placeholder:text-[#8E8B86] focus:border-accent-primary';
  const mutedText = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (message.trim().length < 4) return;

    setIsSending(true);
    try {
      const res = await submitBetaFeedback(category, message, currentUser?.id);
      if (res.ok) {
        setMessage('');
        onSubmitted(
          res.savedToCloud
            ? 'Terima kasih! Feedback kamu sudah terkirim.'
            : 'Terima kasih! Feedback tercatat (offline mode).',
        );
        onClose();
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send Beta Feedback"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className={`animate-loftin-in relative w-full max-w-sm rounded-3xl p-5 ${cardClass}`}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-4 w-4 text-accent-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Send Beta Feedback</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback"
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${mutedText} hover:bg-current/10`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className={`mb-3 text-xs ${mutedText}`}>
          Ada bug, ide furnitur 3D, atau saran kamar baru? Tulis langsung di sini!
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-1.5">
            {CATEGORIES.map(({ id, label, Icon }) => {
              const active = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory(id)}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-medium transition-colors ${
                    active
                      ? 'border-accent-primary bg-accent-primary/14 text-accent-primary'
                      : 'border-current/10 hover:bg-current/6'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ceritakan pengalaman atau idemu..."
            className={`w-full resize-none rounded-xl p-3 text-xs outline-none transition-colors ${inputClass}`}
          />

          <button
            type="submit"
            disabled={isSending || message.trim().length < 4}
            className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-accent-primary text-xs font-semibold text-white transition-opacity hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSending ? 'Mengirim...' : 'Kirim Feedback'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
