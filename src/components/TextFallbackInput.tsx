import { type FormEvent, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { LanguageMode } from '../types/assistant';

interface TextFallbackInputProps {
  language: LanguageMode;
  disabled: boolean;
  isMicSupported: boolean;
  onSubmitTypedResponse: (text: string) => void;
}

export function TextFallbackInput({
  language,
  disabled,
  isMicSupported,
  onSubmitTypedResponse,
}: TextFallbackInputProps) {
  const [text, setText] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSubmitTypedResponse(trimmed);
    setText('');
  };

  return (
    <section
      aria-labelledby="text-input-heading"
      className="glass-card rounded-[1.75rem] p-5 sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="text-input-heading" className="text-base font-bold text-[#131A2E]">
          Optional Text Input
        </h2>
        <span className="text-xs font-medium text-[#434E6B]">
          {isMicSupported
            ? 'Typed text will be read aloud for voice confirmation'
            : 'Microphone unavailable — typed text will still be read aloud'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="voicemate-text-input" className="sr-only">
          Type your response
        </label>
        <input
          id="voicemate-text-input"
          type="text"
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            language === 'te-IN'
              ? 'ఇక్కడ మీ సమాధానాన్ని టైప్ చేయండి...'
              : 'Type your response here and press Enter...'
          }
          className="glass-inset min-h-[48px] flex-1 rounded-2xl px-4 py-3 text-base text-[#131A2E] placeholder:text-[#5C6682] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || text.trim().length === 0}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#4338CA] to-[#2563EB] px-5 py-3 text-base font-semibold text-white shadow-[0_10px_22px_-8px_rgba(67,56,202,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-200 hover:brightness-105 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4338CA]/45 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          <span>Read &amp; Verify</span>
        </button>
      </form>
    </section>
  );
}
