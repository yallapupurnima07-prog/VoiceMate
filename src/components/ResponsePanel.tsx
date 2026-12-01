import { AlertCircle, Gauge, Square, Volume2 } from 'lucide-react';
import { INITIAL_READY_MESSAGE } from '../constants/languages';
import type { AssistantStatus } from '../types/assistant';

interface ResponsePanelProps {
  lastAnnouncement: string;
  status: AssistantStatus;
  isSpeaking: boolean;
  isSlowerSpeed: boolean;
  errorMessage: string | null;
  ttsError: string | null;
  onRepeatAnnouncement: () => void;
  onStopSpeaking: () => void;
  onSpeakSlower: () => void;
  onDismissError: () => void;
}

export function ResponsePanel({
  lastAnnouncement,
  status,
  isSpeaking,
  isSlowerSpeed,
  errorMessage,
  ttsError,
  onRepeatAnnouncement,
  onStopSpeaking,
  onSpeakSlower,
  onDismissError,
}: ResponsePanelProps) {
  const displayAnnouncement = lastAnnouncement || INITIAL_READY_MESSAGE;

  return (
    <section
      aria-labelledby="voice-status-heading"
      aria-live="polite"
      className="glass-card rounded-[1.75rem] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="voice-status-heading" className="text-lg font-bold text-[#131A2E]">
          VoiceMate Spoken Prompt
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {isSpeaking ? (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-gradient-to-r from-[#BE123C] to-[#9F1239] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(190,18,60,0.45)] transition-all duration-200 hover:brightness-105 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#BE123C]/45"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Stop Speaking</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRepeatAnnouncement}
              className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold text-[#312E81] transition-all duration-200 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
            >
              <Volume2 className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
              <span>Repeat</span>
            </button>
          )}

          {!isSlowerSpeed && (
            <button
              type="button"
              onClick={onSpeakSlower}
              className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-semibold text-[#131A2E] transition-all duration-200 hover:bg-white/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45"
            >
              <Gauge className="h-4 w-4 text-[#0891B2]" aria-hidden="true" />
              <span>Speak Slower</span>
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-[#FDA4AF]/75 bg-[#FFF1F2]/85 p-4 text-[#9F1239] backdrop-blur-md"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium leading-relaxed">{errorMessage}</p>
              <button
                type="button"
                onClick={onDismissError}
                className="min-h-[40px] rounded-xl border border-[#FDA4AF] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#9F1239] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C]"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {ttsError && (
        <div
          role="status"
          className="glass-inset mt-4 flex items-start gap-2.5 rounded-2xl p-3.5 text-sm text-[#131A2E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#434E6B]" aria-hidden="true" />
          <span>{ttsError}</span>
        </div>
      )}

      <div className="glass-inset mt-4 rounded-2xl p-5">
        <p className="text-lg leading-relaxed text-[#131A2E]">{displayAnnouncement}</p>
        <p className="mt-2.5 text-xs font-medium text-[#434E6B]">
          Current state: {status.replace('_', ' ')}
        </p>
      </div>
    </section>
  );
}
