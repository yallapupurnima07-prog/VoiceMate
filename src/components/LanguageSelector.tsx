import { Globe, Info } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../constants/languages';
import type { LanguageMode } from '../types/assistant';

interface LanguageSelectorProps {
  selectedLanguage: LanguageMode;
  onSelectLanguage: (language: LanguageMode) => void;
  disabled?: boolean;
  hasTeluguVoice: boolean;
  voicesLoaded: boolean;
}

export function LanguageSelector({
  selectedLanguage,
  onSelectLanguage,
  disabled = false,
  hasTeluguVoice,
  voicesLoaded,
}: LanguageSelectorProps) {
  const activeOption =
    LANGUAGE_OPTIONS.find((opt) => opt.id === selectedLanguage) ?? LANGUAGE_OPTIONS[0];
  const showTeluguVoiceNote = voicesLoaded && !hasTeluguVoice && selectedLanguage === 'te-IN';

  return (
    <section aria-labelledby="language-selector-heading" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="language-selector-heading"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#131A2E]"
        >
          <Globe className="h-4 w-4 text-[#4338CA]" aria-hidden="true" />
          <span>Language</span>
        </h2>
        <span className="text-xs font-medium text-[#434E6B]">{activeOption.helperText}</span>
      </div>

      <div
        role="radiogroup"
        aria-label="Choose spoken and read-back language"
        className="glass-inset grid grid-cols-2 gap-2 rounded-2xl p-1.5"
      >
        {LANGUAGE_OPTIONS.map((option) => {
          const isSelected = option.id === selectedLanguage;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelectLanguage(option.id)}
              className={`min-h-[48px] rounded-xl px-4 py-2 text-center text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'bg-gradient-to-r from-[#4338CA] to-[#2563EB] text-white shadow-[0_8px_20px_-6px_rgba(67,56,202,0.5),inset_0_1px_0_rgba(255,255,255,0.35)]'
                  : 'text-[#131A2E] hover:bg-white/75'
              }`}
            >
              <span className="block truncate">{option.nativeLabel}</span>
            </button>
          );
        })}
      </div>

      {showTeluguVoiceNote && (
        <p className="flex items-start gap-2 text-xs leading-relaxed text-[#434E6B]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0891B2]" aria-hidden="true" />
          <span>
            Telugu speech capture works normally, though your browser currently has no Telugu voice
            installed for spoken read-back.
          </span>
        </p>
      )}
    </section>
  );
}
