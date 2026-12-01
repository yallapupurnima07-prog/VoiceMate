import { AlertCircle, Mic, MicOff, Square, Volume2 } from 'lucide-react';
import { getStatusCopy } from '../constants/languages';
import type { AssistantStatus, LanguageMode } from '../types/assistant';

interface MicrophoneControlProps {
  status: AssistantStatus;
  language: LanguageMode;
  isSpeechSupported: boolean;
  interimTranscript: string;
  onActivate: () => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
}

export function MicrophoneControl({
  status,
  language,
  isSpeechSupported,
  interimTranscript,
  onActivate,
  onStopListening,
  onStopSpeaking,
}: MicrophoneControlProps) {
  const isListening =
    status === 'listening_response' || status === 'listening_confirmation';
  const isSpeaking = status === 'speaking_prompt' || status === 'reading_back';
  const statusText = getStatusCopy(status, language);

  return (
    <section
      aria-labelledby="mic-control-heading"
      className="glass-card-strong relative overflow-hidden rounded-[2rem] p-6 sm:p-10"
    >
      {/* Subtle top-left specular glass reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-56 w-56 rounded-full bg-white/45 blur-2xl"
      />

      <div className="relative flex flex-col items-center text-center">
        {/* Glass Status Pill */}
        <div
          aria-live="assertive"
          className={`glass-pill mb-8 inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300 ${
            isListening
              ? 'border-[#0891B2]/40 bg-[#ECFEFF]/75 text-[#0E4A5C]'
              : isSpeaking
                ? 'border-[#6366F1]/40 bg-[#EEF2FF]/80 text-[#312E81]'
                : status === 'error'
                  ? 'border-[#E11D48]/35 bg-[#FFF1F2]/85 text-[#9F1239]'
                  : 'text-[#131A2E]'
          }`}
        >
          {isListening && <Mic className="h-4 w-4 text-[#0891B2]" aria-hidden="true" />}
          {isSpeaking && <Volume2 className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />}
          {status === 'error' && (
            <AlertCircle className="h-4 w-4 text-[#BE123C]" aria-hidden="true" />
          )}
          <span>{statusText}</span>
        </div>

        <h2 id="mic-control-heading" className="sr-only">
          VoiceMate Activation and Microphone Control
        </h2>

        {/* Liquid-Glass Circular Microphone Centerpiece */}
        <div className="relative flex items-center justify-center py-2">
          {/* Outer glowing halo */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute h-52 w-52 rounded-full blur-2xl transition-all duration-500 ${
              isListening
                ? 'bg-gradient-to-tr from-[#22D3EE]/45 via-[#38BDF8]/40 to-[#818CF8]/45 scale-105'
                : isSpeaking
                  ? 'bg-gradient-to-tr from-[#A78BFA]/45 via-[#6366F1]/35 to-[#F472B6]/35 scale-105'
                  : status === 'error'
                    ? 'bg-[#FB7185]/30 scale-95'
                    : 'bg-gradient-to-tr from-[#67E8F9]/35 via-[#93C5FD]/30 to-[#C4B5FD]/35'
            }`}
          />

          {/* Soft pulsing ring when listening */}
          {isListening && (
            <span
              aria-hidden="true"
              className="vm-mic-ring-pulse pointer-events-none absolute h-44 w-44 sm:h-48 sm:w-48 rounded-full border-2 border-[#0891B2]/55 bg-[#22D3EE]/10"
            />
          )}

          {/* Frosted outer bezel ring */}
          <div className="relative rounded-full border border-white/85 bg-white/40 p-3 shadow-[0_18px_42px_-14px_rgba(67,56,202,0.28),inset_0_2px_4px_rgba(255,255,255,0.95)] backdrop-blur-xl">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStopSpeaking}
                aria-label="Stop speaking"
                className="relative flex h-36 w-36 sm:h-40 sm:w-40 flex-col items-center justify-center gap-2.5 rounded-full border border-white/60 bg-gradient-to-br from-[#BE123C] via-[#9F1239] to-[#701A75] text-white shadow-[0_14px_30px_-8px_rgba(190,18,60,0.55),inset_0_2px_4px_rgba(255,255,255,0.4)] transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#BE123C]/45"
              >
                <Square className="h-9 w-9 fill-current" aria-hidden="true" />
                <span className="text-sm font-semibold tracking-wide">Stop Speaking</span>
              </button>
            ) : isListening ? (
              <button
                type="button"
                onClick={onStopListening}
                aria-label="Stop listening"
                className="relative flex h-36 w-36 sm:h-40 sm:w-40 flex-col items-center justify-center gap-2.5 rounded-full border border-white/65 bg-gradient-to-br from-[#0891B2] via-[#2563EB] to-[#4338CA] text-white shadow-[0_16px_36px_-8px_rgba(8,145,178,0.6),inset_0_2px_5px_rgba(255,255,255,0.48)] transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0891B2]/45"
              >
                <Square className="h-8 w-8 fill-current" aria-hidden="true" />
                <span className="text-sm font-semibold tracking-wide">Stop Mic</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onActivate}
                disabled={!isSpeechSupported}
                aria-label={
                  isSpeechSupported
                    ? 'Start VoiceMate and speak your response'
                    : 'Voice input unavailable in this browser'
                }
                className={`relative flex h-36 w-36 sm:h-40 sm:w-40 flex-col items-center justify-center gap-2.5 rounded-full border border-white/65 text-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4338CA]/45 ${
                  !isSpeechSupported
                    ? 'cursor-not-allowed bg-[#64748B]/75 shadow-none'
                    : 'bg-gradient-to-br from-[#4338CA] via-[#3B82F6] to-[#0891B2] shadow-[0_16px_36px_-8px_rgba(67,56,202,0.52),inset_0_2px_5px_rgba(255,255,255,0.45)] hover:scale-[1.03] hover:shadow-[0_20px_44px_-8px_rgba(67,56,202,0.62),inset_0_2px_6px_rgba(255,255,255,0.55)] active:scale-[0.97]'
                }`}
              >
                {isSpeechSupported ? (
                  <Mic className="h-11 w-11" aria-hidden="true" />
                ) : (
                  <MicOff className="h-10 w-10" aria-hidden="true" />
                )}
                <span className="px-3 text-sm font-semibold leading-tight tracking-wide">
                  {!isSpeechSupported ? 'Mic Unavailable' : 'Start VoiceMate'}
                </span>
              </button>
            )}
          </div>
        </div>

        <p className="mt-7 max-w-lg text-base leading-relaxed text-[#434E6B]">
          {isSpeaking
            ? 'Microphone is paused while VoiceMate speaks to prevent feedback. Listening resumes automatically when finished.'
            : status === 'listening_confirmation'
              ? 'Say "Yes" to confirm, "No" to speak again, "Repeat" to hear it again, or "Speak slower".'
              : isListening
                ? 'Speak your response clearly. VoiceMate will read it back to you for confirmation.'
                : isSpeechSupported
                  ? 'Tap Start VoiceMate or press Space to begin hands-free response collection.'
                  : 'Voice recognition is unavailable in this browser. Type your response below and VoiceMate will still read it aloud.'}
        </p>

        {isListening && (
          <div
            aria-live="polite"
            className="glass-inset vm-appear mt-6 w-full rounded-2xl p-4 sm:p-5 text-left"
          >
            <p className="text-xs font-semibold text-[#0E7490]">
              {status === 'listening_confirmation' ? 'Hearing confirmation' : 'Hearing response'}
            </p>
            <p className="mt-1.5 text-lg font-medium leading-relaxed text-[#131A2E]">
              {interimTranscript ||
                (status === 'listening_confirmation'
                  ? 'Listening for Yes or No...'
                  : 'Listening for your voice...')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
