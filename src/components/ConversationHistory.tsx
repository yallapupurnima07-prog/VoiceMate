import { CheckCircle2, Trash2, Volume2 } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../constants/languages';
import type { CollectedResponse, LanguageMode } from '../types/assistant';

interface ConversationHistoryProps {
  responses: CollectedResponse[];
  onReplayResponse: (text: string, language: LanguageMode) => void;
  onRemoveResponse: (id: string) => void;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getLanguageLabel(language: LanguageMode): string {
  return LANGUAGE_OPTIONS.find((opt) => opt.id === language)?.label ?? 'English';
}

export function ConversationHistory({
  responses,
  onReplayResponse,
  onRemoveResponse,
}: ConversationHistoryProps) {
  return (
    <section
      aria-labelledby="collected-responses-heading"
      className="glass-card rounded-[1.75rem] p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="collected-responses-heading" className="text-lg font-bold text-[#131A2E]">
            Confirmed Responses (This Session)
          </h2>
          <p className="text-xs font-medium text-[#434E6B]">
            Verified responses are held in this browser session only.
          </p>
        </div>
        <span className="text-xs font-semibold text-[#434E6B] tabular-nums">
          {responses.length} {responses.length === 1 ? 'response' : 'responses'}
        </span>
      </div>

      {responses.length === 0 ? (
        <p className="glass-inset rounded-2xl p-5 text-sm leading-relaxed text-[#434E6B]">
          No confirmed responses yet. Activate VoiceMate, speak your response, and say &ldquo;Yes&rdquo;
          after it is read back.
        </p>
      ) : (
        <ol className="space-y-3.5">
          {responses.map((item, index) => (
            <li key={item.id} className="glass-inset vm-appear rounded-2xl p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#434E6B]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#312E81]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0891B2]" aria-hidden="true" />
                    <span>Response #{index + 1}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getLanguageLabel(item.language)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.source === 'voice' ? 'Spoken' : 'Typed'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTime(item.confirmedAt)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReplayResponse(item.text, item.language)}
                    aria-label={`Hear confirmed response ${index + 1} again`}
                    className="glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#312E81] transition-all duration-200 hover:bg-white/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#4338CA]" aria-hidden="true" />
                    <span>Hear Again</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveResponse(item.id)}
                    aria-label={`Remove confirmed response ${index + 1}`}
                    className="glass-pill inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl px-2 py-1 text-xs font-medium text-[#434E6B] transition-all duration-200 hover:bg-[#FFF1F2] hover:text-[#BE123C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="text-base leading-relaxed text-[#131A2E] whitespace-pre-wrap">
                {item.text}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
