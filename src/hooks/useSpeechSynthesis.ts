import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LanguageMode } from '../types/assistant';

function containsTeluguScript(text: string): boolean {
  return /[\u0C00-\u0C7F]/.test(text);
}

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/[*_`#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SpeakOptions {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function useSpeechSynthesis() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => {
    if (!isSupported) return [];
    return window.speechSynthesis.getVoices();
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakGenerationRef = useRef(0);
  const speakDelayTimerRef = useRef<number | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (speakDelayTimerRef.current !== null) {
      window.clearTimeout(speakDelayTimerRef.current);
      speakDelayTimerRef.current = null;
    }
    if (watchdogTimerRef.current !== null) {
      window.clearInterval(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      speakGenerationRef.current += 1;
      clearTimers();
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [clearTimers, isSupported]);

  const hasTeluguVoice = useMemo(
    () => voices.some((v) => v.lang.toLowerCase().startsWith('te')),
    [voices]
  );

  const pickBestVoice = useCallback(
    (
      text: string,
      preferredLanguage: LanguageMode
    ): { voice: SpeechSynthesisVoice | null; lang: string } => {
      const wantsTelugu = containsTeluguScript(text) || preferredLanguage === 'te-IN';

      if (wantsTelugu) {
        const teExact = voices.find((v) => v.lang.toLowerCase() === 'te-in');
        const teAny = voices.find((v) => v.lang.toLowerCase().startsWith('te'));
        return {
          voice: teExact || teAny || null,
          lang: 'te-IN',
        };
      }

      const enIn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
      const enAny = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      return {
        voice: enIn || enAny || null,
        lang: enIn ? 'en-IN' : enAny?.lang || 'en-IN',
      };
    },
    [voices]
  );

  const stopSpeaking = useCallback(() => {
    speakGenerationRef.current += 1;
    clearTimers();
    utteranceRef.current = null;
    setIsSpeaking(false);
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }, [clearTimers, isSupported]);

  const speak = useCallback(
    (rawText: string, preferredLanguage: LanguageMode, options?: SpeakOptions): boolean => {
      const text = cleanTextForSpeech(rawText);
      if (!text) return false;

      if (!isSupported) {
        const msg = 'Speech synthesis is not supported in this browser.';
        setTtsError(msg);
        options?.onError?.(msg);
        return false;
      }

      setTtsError(null);
      speakGenerationRef.current += 1;
      const myGeneration = speakGenerationRef.current;
      clearTimers();

      const wasActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }

      const runUtterance = () => {
        if (speakGenerationRef.current !== myGeneration) return;

        try {
          const utterance = new window.SpeechSynthesisUtterance(text);
          const { voice, lang } = pickBestVoice(text, preferredLanguage);

          if (voice) {
            utterance.voice = voice;
          }
          utterance.lang = lang;
          utterance.rate = options?.rate ?? 0.95;
          utterance.pitch = 1.0;

          let finished = false;
          let silentTicks = 0;

          const finishCleanly = () => {
            if (finished || speakGenerationRef.current !== myGeneration) return;
            finished = true;
            clearTimers();
            utteranceRef.current = null;
            setIsSpeaking(false);
            options?.onEnd?.();
          };

          utterance.onstart = () => {
            if (speakGenerationRef.current !== myGeneration) return;
            setIsSpeaking(true);
            options?.onStart?.();

            // Watchdog prevents Chrome stalls where onend fails to fire
            watchdogTimerRef.current = window.setInterval(() => {
              if (speakGenerationRef.current !== myGeneration || finished) {
                clearTimers();
                return;
              }
              if (window.speechSynthesis.paused) {
                try {
                  window.speechSynthesis.resume();
                } catch {
                  // Ignore resume errors
                }
              }
              if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
                silentTicks += 1;
                if (silentTicks >= 2) {
                  finishCleanly();
                }
              } else {
                silentTicks = 0;
              }
            }, 400);
          };

          utterance.onend = () => {
            finishCleanly();
          };

          utterance.onerror = (event) => {
            if (finished || speakGenerationRef.current !== myGeneration) return;
            finished = true;
            clearTimers();
            utteranceRef.current = null;
            setIsSpeaking(false);

            if (event.error === 'interrupted' || event.error === 'canceled') {
              return;
            }

            const msg =
              event.error === 'not-allowed'
                ? 'Browser blocked automatic audio playback. Activate VoiceMate or press Space to hear prompts.'
                : 'Could not play audio on this device. You can still read the text on screen.';
            setTtsError(msg);
            options?.onError?.(msg);
          };

          utteranceRef.current = utterance;
          setIsSpeaking(true);
          window.speechSynthesis.speak(utterance);
        } catch {
          if (speakGenerationRef.current !== myGeneration) return;
          clearTimers();
          setIsSpeaking(false);
          const msg = 'Text-to-speech playback failed on this browser.';
          setTtsError(msg);
          options?.onError?.(msg);
        }
      };

      // Waiting 60ms after cancel() avoids Chrome dropping the newly queued utterance
      if (wasActive) {
        speakDelayTimerRef.current = window.setTimeout(runUtterance, 60);
      } else {
        runUtterance();
      }

      return true;
    },
    [clearTimers, isSupported, pickBestVoice]
  );

  const clearTtsError = useCallback(() => {
    setTtsError(null);
  }, []);

  return {
    isSupported,
    isSpeaking,
    hasTeluguVoice,
    voicesLoaded: voices.length > 0,
    ttsError,
    clearTtsError,
    speak,
    stop: stopSpeaking,
    stopSpeaking,
  };
}
