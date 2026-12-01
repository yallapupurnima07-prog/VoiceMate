import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeechErrorInfo } from '../types/assistant';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function mapRecognitionError(code: string): SpeechErrorInfo {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        code,
        message:
          'Microphone permission was denied. Please allow microphone access in your browser settings, or type your response below.',
      };
    case 'audio-capture':
      return {
        code,
        message:
          'No working microphone was detected. Please check your microphone or type your response below.',
      };
    case 'no-speech':
      return {
        code,
        message:
          'I did not hear anything clearly. Please speak again or type your response below.',
      };
    case 'network':
      return {
        code,
        message:
          'Speech recognition encountered a network issue. Please check your connection or type your response below.',
      };
    default:
      return {
        code,
        message:
          'Speech recognition could not capture your voice. Please try speaking again or type your response below.',
      };
  }
}

export interface UseSpeechRecognitionOptions {
  onTranscriptReady: (transcript: string) => void;
  onError: (error: SpeechErrorInfo) => void;
}

export function useSpeechRecognition({
  onTranscriptReady,
  onError,
}: UseSpeechRecognitionOptions) {
  const [isSupported] = useState<boolean>(() => getSpeechRecognitionConstructor() !== null);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const finalTextRef = useRef('');
  const interimTextRef = useRef('');
  const cancelledRef = useRef(false);
  const errorReportedRef = useRef(false);
  const sessionIdRef = useRef(0);

  const onTranscriptReadyRef = useRef(onTranscriptReady);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
    onErrorRef.current = onError;
  }, [onTranscriptReady, onError]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
  }, []);

  const cancelListening = useCallback(() => {
    sessionIdRef.current += 1;
    cancelledRef.current = true;
    setIsListening(false);
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
  }, []);

  const startListening = useCallback((speechLang: string): boolean => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      onErrorRef.current({
        code: 'unsupported',
        message:
          'Voice recognition is not supported in this browser. Please use Google Chrome or Edge for voice, or type your response below.',
      });
      return false;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore previous instance cleanup
      }
      recognitionRef.current = null;
    }

    sessionIdRef.current += 1;
    const currentSessionId = sessionIdRef.current;

    finalTextRef.current = '';
    interimTextRef.current = '';
    cancelledRef.current = false;
    errorReportedRef.current = false;
    setInterimTranscript('');

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = speechLang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (sessionIdRef.current !== currentSessionId) return;
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        if (sessionIdRef.current !== currentSessionId) return;

        let finalChunk = '';
        let interimChunk = '';

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalChunk += `${text} `;
          } else {
            interimChunk += text;
          }
        }

        finalTextRef.current = finalChunk.trim();
        interimTextRef.current = interimChunk.trim();

        const combined = [finalTextRef.current, interimTextRef.current]
          .filter(Boolean)
          .join(' ')
          .trim();
        setInterimTranscript(combined);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (sessionIdRef.current !== currentSessionId) return;
        if (cancelledRef.current && event.error === 'aborted') {
          return;
        }

        setIsListening(false);
        recognitionRef.current = null;
        errorReportedRef.current = true;
        onErrorRef.current(mapRecognitionError(event.error));
      };

      recognition.onend = () => {
        if (sessionIdRef.current !== currentSessionId) return;

        setIsListening(false);
        recognitionRef.current = null;

        if (cancelledRef.current || errorReportedRef.current) {
          return;
        }

        const transcript = (finalTextRef.current || interimTextRef.current).trim();
        if (transcript.length > 0) {
          onTranscriptReadyRef.current(transcript);
        } else {
          onErrorRef.current(mapRecognitionError('no-speech'));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      onErrorRef.current({
        code: 'start-failed',
        message:
          'Could not start microphone listening. Please check browser permissions or type your response below.',
      });
      return false;
    }
  }, []);

  useEffect(() => {
    return () => {
      sessionIdRef.current += 1;
      cancelledRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount abort errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    startListening,
    stopListening,
    cancelListening,
  };
}
