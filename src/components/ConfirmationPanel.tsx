import { useEffect, useState } from 'react';
import { Check, Mic, Pencil, Volume2, X } from 'lucide-react';
import type { AssistantStatus } from '../types/assistant';

interface ConfirmationPanelProps {
  recognizedText: string;
  inputSource: 'voice' | 'typed';
  status: AssistantStatus;
  onConfirm: (finalText: string) => void;
  onUpdateText: (updatedText: string) => void;
  onSpeakAgain: () => void;
  onRepeatReadBack: (textToRead: string) => void;
  onDiscard: () => void;
}

export function ConfirmationPanel({
  recognizedText,
  inputSource,
  status,
  onConfirm,
  onUpdateText,
  onSpeakAgain,
  onRepeatReadBack,
  onDiscard,
}: ConfirmationPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(recognizedText);

  useEffect(() => {
    setDraftText(recognizedText);
    setIsEditing(false);
  }, [recognizedText]);

  const handleConfirmClick = () => {
    const trimmed = (isEditing ? draftText : recognizedText).trim();
    if (!trimmed) return;
    onConfirm(trimmed);
  };

  const handleToggleEdit = () => {
    if (isEditing) {
      const trimmed = draftText.trim();
      if (trimmed && trimmed !== recognizedText) {
        onUpdateText(trimmed);
      }
      setIsEditing(false);
    } else {
      setDraftText(recognizedText);
      setIsEditing(true);
    }
  };

  const isReadingBack = status === 'reading_back';
  const isListeningConfirm = status === 'listening_confirmation';

  return (
    <section
      aria-labelledby="confirmation-heading"
      aria-live="polite"
      className="glass-card-strong vm-appear rounded-[1.75rem] border-[#6366F1]/40 p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="confirmation-heading" className="text-lg font-bold text-[#131A2E]">
            {inputSource === 'typed'
              ? 'Verifying Your Typed Response'
              : 'Verifying Your Spoken Response'}
          </h2>
          <p className="mt-0.5 text-sm text-[#434E6B]">
            {isReadingBack
              ? 'Reading your response aloud now. Microphone will open automatically for Yes or No.'
              : isListeningConfirm
                ? 'Say "Yes" to confirm, "No" to speak again, "Repeat", or "Speak slower".'
                : 'Say "Yes" or "No" using the microphone, or use the optional controls below.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRepeatReadBack(isEditing ? draftText : recognizedText)}
          className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[#131A2E] transition-all duration-200 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
        >
          <Volume2 className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
          <span>Repeat</span>
        </button>
      </div>

      {isEditing ? (
        <div className="mt-4 space-y-2">
          <label
            htmlFor="edit-recognized-speech"
            className="block text-sm font-semibold text-[#131A2E]"
          >
            Edit response text
          </label>
          <textarea
            id="edit-recognized-speech"
            rows={3}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="glass-inset w-full rounded-2xl p-4 text-base text-[#131A2E] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
          />
        </div>
      ) : (
        <div className="glass-inset mt-4 rounded-2xl p-4 sm:p-5">
          <p className="text-lg font-medium leading-relaxed text-[#131A2E]">{recognizedText}</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleConfirmClick}
          disabled={!(isEditing ? draftText.trim() : recognizedText.trim())}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4338CA] to-[#2563EB] px-5 py-3 text-base font-semibold text-white shadow-[0_10px_24px_-8px_rgba(67,56,202,0.5),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-200 hover:brightness-105 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          <span>Confirm (Optional)</span>
        </button>

        <button
          type="button"
          onClick={handleToggleEdit}
          className="glass-pill inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-[#131A2E] transition-all duration-200 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
        >
          <Pencil className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
          <span>{isEditing ? 'Done Editing' : 'Edit'}</span>
        </button>

        <button
          type="button"
          onClick={onSpeakAgain}
          className="glass-pill inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-[#131A2E] transition-all duration-200 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
        >
          <Mic className="h-4 w-4 text-[#0891B2]" aria-hidden="true" />
          <span>Speak Again</span>
        </button>

        <button
          type="button"
          onClick={onDiscard}
          aria-label="Discard unconfirmed response"
          className="glass-pill inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl px-3 py-3 text-sm font-medium text-[#434E6B] transition-all duration-200 hover:bg-white/90 hover:text-[#BE123C] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
