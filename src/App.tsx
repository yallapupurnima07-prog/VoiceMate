import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmationPanel } from './components/ConfirmationPanel';
import { ConversationHistory } from './components/ConversationHistory';
import { Header } from './components/Header';
import { LanguageSelector } from './components/LanguageSelector';
import { MicrophoneControl } from './components/MicrophoneControl';
import { ResponsePanel } from './components/ResponsePanel';
import { TextFallbackInput } from './components/TextFallbackInput';
import {
  INITIAL_READY_MESSAGE,
  LANGUAGE_OPTIONS,
  getVoicePrompts,
} from './constants/languages';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import type {
  AssistantStatus,
  CollectedResponse,
  LanguageMode,
  ListeningPhase,
  SpeechErrorInfo,
} from './types/assistant';
import { playAudioCue } from './utils/audioCue';
import { parseVoiceCommand } from './utils/voiceCommands';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const NORMAL_SPEECH_RATE = 0.95;
const SLOWER_SPEECH_RATE = 0.72;

export default function App() {
  const [language, setLanguage] = useState<LanguageMode>('en-IN');
  const [status, setStatus] = useState<AssistantStatus>('idle');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [isSlowerSpeed, setIsSlowerSpeed] = useState<boolean>(false);
  const [pendingResponse, setPendingResponse] = useState<string | null>(null);
  const [pendingSource, setPendingSource] = useState<'voice' | 'typed'>('voice');
  const [lastAnnouncement, setLastAnnouncement] = useState<string>(INITIAL_READY_MESSAGE);
  const [collectedResponses, setCollectedResponses] = useState<CollectedResponse[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState<boolean>(false);

  // Refs prevent stale closures inside Web Speech API callbacks
  const languageRef = useRef<LanguageMode>(language);
  const autoSpeakRef = useRef<boolean>(autoSpeak);
  const speechRateRef = useRef<number>(NORMAL_SPEECH_RATE);
  const pendingResponseRef = useRef<string | null>(pendingResponse);
  const pendingSourceRef = useRef<'voice' | 'typed'>(pendingSource);
  const lastAnnouncementRef = useRef<string>(lastAnnouncement);
  const listeningPhaseRef = useRef<ListeningPhase>('response');
  const silenceRetriesRef = useRef<number>(0);
  const resumeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    speechRateRef.current = isSlowerSpeed ? SLOWER_SPEECH_RATE : NORMAL_SPEECH_RATE;
  }, [isSlowerSpeed]);

  useEffect(() => {
    pendingResponseRef.current = pendingResponse;
  }, [pendingResponse]);

  useEffect(() => {
    pendingSourceRef.current = pendingSource;
  }, [pendingSource]);

  useEffect(() => {
    lastAnnouncementRef.current = lastAnnouncement;
  }, [lastAnnouncement]);

  const {
    isSupported: isTtsSupported,
    isSpeaking,
    hasTeluguVoice,
    voicesLoaded,
    ttsError,
    clearTtsError,
    speak,
    stop: stopSpeaking,
  } = useSpeechSynthesis();

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const speechLangFor = useCallback((langMode: LanguageMode): string => {
    return LANGUAGE_OPTIONS.find((opt) => opt.id === langMode)?.speechLang ?? 'en-IN';
  }, []);

  // Forward-declared ref so recognition callbacks can invoke speakAndThenListen safely
  const startListeningRef = useRef<(speechLang: string) => boolean>(() => false);
  const cancelListeningRef = useRef<() => void>(() => {});
  const stopListeningRef = useRef<() => void>(() => {});

  const beginListening = useCallback(
    (phase: ListeningPhase) => {
      clearResumeTimer();
      stopSpeaking();
      listeningPhaseRef.current = phase;

      const langCode = speechLangFor(languageRef.current);
      playAudioCue('listen');
      const started = startListeningRef.current(langCode);

      if (started) {
        setStatus(phase === 'confirmation' ? 'listening_confirmation' : 'listening_response');
      } else {
        setStatus('idle');
      }
    },
    [clearResumeTimer, speechLangFor, stopSpeaking]
  );

  const speakAndThenListen = useCallback(
    (
      textToSpeak: string,
      nextPhase: ListeningPhase,
      speakingStatus: 'speaking_prompt' | 'reading_back',
      options?: { skipAutoListen?: boolean; rateOverride?: number }
    ) => {
      clearResumeTimer();
      // Pause microphone listening during TTS playback to prevent feedback
      cancelListeningRef.current();
      clearTtsError();
      setLastAnnouncement(textToSpeak);
      lastAnnouncementRef.current = textToSpeak;

      const shouldAutoListen = !options?.skipAutoListen;

      if (autoSpeakRef.current && isTtsSupported) {
        setStatus(speakingStatus);
        speak(textToSpeak, languageRef.current, {
          rate: options?.rateOverride ?? speechRateRef.current,
          onEnd: () => {
            if (!shouldAutoListen) {
              setStatus('idle');
              return;
            }
            // Wait 220ms after TTS ends so speaker echo decays before reopening microphone
            resumeTimerRef.current = window.setTimeout(() => {
              beginListening(nextPhase);
            }, 220);
          },
          onError: () => {
            if (!shouldAutoListen) {
              setStatus('idle');
              return;
            }
            resumeTimerRef.current = window.setTimeout(() => {
              beginListening(nextPhase);
            }, 220);
          },
        });
      } else if (shouldAutoListen) {
        beginListening(nextPhase);
      } else {
        setStatus('idle');
      }
    },
    [beginListening, clearResumeTimer, clearTtsError, isTtsSupported, speak]
  );

  const confirmAndCollectResponse = useCallback(
    (confirmedText: string, source: 'voice' | 'typed') => {
      const cleaned = confirmedText.trim();
      if (!cleaned) return;

      const currentLang = languageRef.current;
      const prompts = getVoicePrompts(currentLang);

      const newEntry: CollectedResponse = {
        id: createId(),
        text: cleaned,
        language: currentLang,
        source,
        confirmedAt: Date.now(),
      };

      setCollectedResponses((prev) => [...prev, newEntry]);
      setPendingResponse(null);
      pendingResponseRef.current = null;
      silenceRetriesRef.current = 0;

      speakAndThenListen(prompts.nextResponsePrompt, 'response', 'speaking_prompt');
    },
    [speakAndThenListen]
  );

  const handleTranscriptReady = useCallback(
    (transcript: string) => {
      const cleaned = transcript.trim();
      if (!cleaned) return;

      playAudioCue('captured');
      setErrorMessage(null);
      const currentLang = languageRef.current;
      const prompts = getVoicePrompts(currentLang);
      const currentPhase = listeningPhaseRef.current;

      const command = parseVoiceCommand(cleaned, currentPhase, {
        allowFinishInResponsePhase: true,
      });

      if (command.type === 'stop_speaking' || command.type === 'finish_session') {
        silenceRetriesRef.current = 0;
        const message =
          command.type === 'finish_session' ? prompts.finishedSession : prompts.stoppedSpeaking;
        speakAndThenListen(message, 'response', 'speaking_prompt', { skipAutoListen: true });
        return;
      }

      if (command.type === 'speak_slower') {
        setIsSlowerSpeed(true);
        speechRateRef.current = SLOWER_SPEECH_RATE;

        if (currentPhase === 'confirmation' && pendingResponseRef.current) {
          const readBack = prompts.readBackConfirm(
            pendingResponseRef.current,
            pendingSourceRef.current === 'typed'
          );
          speakAndThenListen(
            `${prompts.slowerFeedback} ${readBack}`,
            'confirmation',
            'reading_back',
            { rateOverride: SLOWER_SPEECH_RATE }
          );
        } else {
          speakAndThenListen(prompts.slowerFeedback, 'response', 'speaking_prompt', {
            rateOverride: SLOWER_SPEECH_RATE,
          });
        }
        return;
      }

      if (command.type === 'repeat') {
        if (currentPhase === 'confirmation' && pendingResponseRef.current) {
          const readBack = prompts.readBackConfirm(
            pendingResponseRef.current,
            pendingSourceRef.current === 'typed'
          );
          speakAndThenListen(readBack, 'confirmation', 'reading_back');
        } else {
          speakAndThenListen(prompts.nothingToRepeat, 'response', 'speaking_prompt');
        }
        return;
      }

      if (currentPhase === 'confirmation') {
        if (command.type === 'confirm_yes') {
          if (pendingResponseRef.current) {
            confirmAndCollectResponse(pendingResponseRef.current, pendingSourceRef.current);
          }
          return;
        }

        if (command.type === 'confirm_no') {
          silenceRetriesRef.current = 0;
          setPendingResponse(null);
          pendingResponseRef.current = null;
          speakAndThenListen(prompts.speakAgainPrompt, 'response', 'speaking_prompt');
          return;
        }

        if (command.type === 'unclear_confirmation' && pendingResponseRef.current) {
          speakAndThenListen(
            prompts.unclearConfirm(pendingResponseRef.current),
            'confirmation',
            'reading_back'
          );
          return;
        }
      }

      // Response captured in 'response' phase -> read back for voice confirmation
      const capturedText = command.type === 'utterance' ? command.text : cleaned;
      silenceRetriesRef.current = 0;
      setPendingResponse(capturedText);
      pendingResponseRef.current = capturedText;
      setPendingSource('voice');
      pendingSourceRef.current = 'voice';

      speakAndThenListen(
        prompts.readBackConfirm(capturedText, false),
        'confirmation',
        'reading_back'
      );
    },
    [confirmAndCollectResponse, speakAndThenListen]
  );

  const handleRecognitionError = useCallback(
    (error: SpeechErrorInfo) => {
      playAudioCue('error');
      const currentLang = languageRef.current;
      const prompts = getVoicePrompts(currentLang);

      if (error.code === 'not-allowed' || error.code === 'service-not-allowed') {
        setMicPermissionDenied(true);
        setErrorMessage(error.message);
        setLastAnnouncement(error.message);
        setStatus('error');
        if (autoSpeakRef.current && isTtsSupported) {
          speak(error.message, currentLang, { rate: speechRateRef.current });
        }
        return;
      }

      if (error.code === 'no-speech') {
        silenceRetriesRef.current += 1;
        const isConfirm = listeningPhaseRef.current === 'confirmation' && pendingResponseRef.current;

        if (silenceRetriesRef.current <= 1) {
          const retryPrompt = isConfirm ? prompts.silenceConfirm : prompts.silenceResponse;
          speakAndThenListen(
            retryPrompt,
            isConfirm ? 'confirmation' : 'response',
            isConfirm ? 'reading_back' : 'speaking_prompt'
          );
          return;
        }

        silenceRetriesRef.current = 0;
        const finalPrompt = isConfirm ? prompts.silenceConfirmFinal : prompts.silenceResponseFinal;
        speakAndThenListen(
          finalPrompt,
          isConfirm ? 'confirmation' : 'response',
          'speaking_prompt',
          { skipAutoListen: true }
        );
        return;
      }

      setErrorMessage(error.message);
      setLastAnnouncement(error.message);
      setStatus('error');
      if (autoSpeakRef.current && isTtsSupported) {
        speak(error.message, currentLang, { rate: speechRateRef.current });
      }
    },
    [isTtsSupported, speak, speakAndThenListen]
  );

  const {
    isSupported: isSpeechSupported,
    interimTranscript,
    startListening,
    stopListening,
    cancelListening,
  } = useSpeechRecognition({
    onTranscriptReady: handleTranscriptReady,
    onError: handleRecognitionError,
  });

  useEffect(() => {
    startListeningRef.current = startListening;
    cancelListeningRef.current = cancelListening;
    stopListeningRef.current = stopListening;
  }, [cancelListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      clearResumeTimer();
    };
  }, [clearResumeTimer]);

  const handleActivateVoiceMate = useCallback(() => {
    clearResumeTimer();
    cancelListening();
    stopSpeaking();
    clearTtsError();
    setErrorMessage(null);
    setMicPermissionDenied(false);
    silenceRetriesRef.current = 0;

    const prompts = getVoicePrompts(languageRef.current);

    if (pendingResponseRef.current) {
      speakAndThenListen(
        prompts.readBackConfirm(
          pendingResponseRef.current,
          pendingSourceRef.current === 'typed'
        ),
        'confirmation',
        'reading_back'
      );
      return;
    }

    speakAndThenListen(prompts.readyPrompt, 'response', 'speaking_prompt');
  }, [cancelListening, clearResumeTimer, clearTtsError, speakAndThenListen, stopSpeaking]);

  const handleStopListening = useCallback(() => {
    clearResumeTimer();
    stopListening();
  }, [clearResumeTimer, stopListening]);

  const handleStopSpeaking = useCallback(() => {
    clearResumeTimer();
    cancelListening();
    stopSpeaking();
    setStatus('idle');
  }, [cancelListening, clearResumeTimer, stopSpeaking]);

  const handleSubmitTypedResponse = useCallback(
    (typedText: string) => {
      const cleaned = typedText.trim();
      if (!cleaned) return;

      clearResumeTimer();
      cancelListening();
      stopSpeaking();
      clearTtsError();
      setErrorMessage(null);
      silenceRetriesRef.current = 0;

      setPendingResponse(cleaned);
      pendingResponseRef.current = cleaned;
      setPendingSource('typed');
      pendingSourceRef.current = 'typed';

      const prompts = getVoicePrompts(languageRef.current);
      const readBack = prompts.readBackConfirm(cleaned, true);
      const canAutoConfirmByVoice = isSpeechSupported && !micPermissionDenied;

      speakAndThenListen(readBack, 'confirmation', 'reading_back', {
        skipAutoListen: !canAutoConfirmByVoice,
      });
    },
    [
      cancelListening,
      clearResumeTimer,
      clearTtsError,
      isSpeechSupported,
      micPermissionDenied,
      speakAndThenListen,
      stopSpeaking,
    ]
  );

  const handleRepeatAnnouncement = useCallback(() => {
    const prompts = getVoicePrompts(languageRef.current);
    if (pendingResponseRef.current) {
      const readBack = prompts.readBackConfirm(
        pendingResponseRef.current,
        pendingSourceRef.current === 'typed'
      );
      const canListen = isSpeechSupported && !micPermissionDenied;
      speakAndThenListen(readBack, 'confirmation', 'reading_back', {
        skipAutoListen: !canListen,
      });
      return;
    }

    speakAndThenListen(lastAnnouncementRef.current || prompts.readyPrompt, 'response', 'speaking_prompt', {
      skipAutoListen: true,
    });
  }, [isSpeechSupported, micPermissionDenied, speakAndThenListen]);

  const handleSpeakSlower = useCallback(() => {
    setIsSlowerSpeed(true);
    speechRateRef.current = SLOWER_SPEECH_RATE;
    const prompts = getVoicePrompts(languageRef.current);

    if (pendingResponseRef.current) {
      const readBack = prompts.readBackConfirm(
        pendingResponseRef.current,
        pendingSourceRef.current === 'typed'
      );
      const canListen = isSpeechSupported && !micPermissionDenied;
      speakAndThenListen(
        `${prompts.slowerFeedback} ${readBack}`,
        'confirmation',
        'reading_back',
        {
          skipAutoListen: !canListen,
          rateOverride: SLOWER_SPEECH_RATE,
        }
      );
      return;
    }

    speakAndThenListen(
      `${prompts.slowerFeedback} ${lastAnnouncementRef.current || prompts.readyPrompt}`,
      'response',
      'speaking_prompt',
      {
        skipAutoListen: true,
        rateOverride: SLOWER_SPEECH_RATE,
      }
    );
  }, [isSpeechSupported, micPermissionDenied, speakAndThenListen]);

  const handleToggleAutoSpeak = useCallback(() => {
    setAutoSpeak((prev) => {
      const next = !prev;
      if (!next) {
        clearResumeTimer();
        stopSpeaking();
        setStatus((curr) =>
          curr === 'speaking_prompt' || curr === 'reading_back' ? 'idle' : curr
        );
      }
      return next;
    });
  }, [clearResumeTimer, stopSpeaking]);

  const handleToggleSpeed = useCallback(() => {
    setIsSlowerSpeed((prev) => !prev);
  }, []);

  const handleClearSession = useCallback(() => {
    clearResumeTimer();
    cancelListening();
    stopSpeaking();
    clearTtsError();
    silenceRetriesRef.current = 0;
    setCollectedResponses([]);
    setPendingResponse(null);
    pendingResponseRef.current = null;
    setErrorMessage(null);
    setLastAnnouncement(getVoicePrompts(languageRef.current).readyPrompt);
    setStatus('idle');
  }, [cancelListening, clearResumeTimer, clearTtsError, stopSpeaking]);

  const handleLanguageChange = useCallback(
    (nextLang: LanguageMode) => {
      clearResumeTimer();
      cancelListening();
      stopSpeaking();
      setLanguage(nextLang);
      languageRef.current = nextLang;
      setPendingResponse(null);
      pendingResponseRef.current = null;
      setErrorMessage(null);
      const ready = getVoicePrompts(nextLang).readyPrompt;
      setLastAnnouncement(ready);
      setStatus('idle');
    },
    [cancelListening, clearResumeTimer, stopSpeaking]
  );

  // Accessible keyboard controls: Space activates/stops mic; Escape stops speaking
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isInteractiveElement =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'button' ||
        tagName === 'a' ||
        tagName === 'select';

      if (event.key === 'Escape') {
        if (
          status === 'speaking_prompt' ||
          status === 'reading_back' ||
          status === 'listening_response' ||
          status === 'listening_confirmation'
        ) {
          event.preventDefault();
          handleStopSpeaking();
        }
        return;
      }

      if (event.code === 'Space' && !isInteractiveElement) {
        event.preventDefault();
        if (status === 'listening_response' || status === 'listening_confirmation') {
          handleStopListening();
        } else if (status === 'speaking_prompt' || status === 'reading_back') {
          handleStopSpeaking();
        } else if (isSpeechSupported) {
          handleActivateVoiceMate();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleActivateVoiceMate,
    handleStopListening,
    handleStopSpeaking,
    isSpeechSupported,
    status,
  ]);

  const isListeningNow =
    status === 'listening_response' || status === 'listening_confirmation';

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[#131A2E]">
      {/* Soft Pastel Floating Liquid-Glass Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="vm-orb-a absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#A5F3FC]/55 blur-3xl" />
        <div className="vm-orb-b absolute top-16 -right-20 h-[26rem] w-[26rem] rounded-full bg-[#DDD6FE]/60 blur-3xl" />
        <div className="vm-orb-b absolute -bottom-24 left-1/4 h-96 w-96 rounded-full bg-[#BFDBFE]/55 blur-3xl" />
        <div className="vm-orb-a absolute bottom-10 right-1/5 h-80 w-80 rounded-full bg-[#FBCFE8]/45 blur-3xl" />
      </div>

      <Header
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={handleToggleAutoSpeak}
        isSlowerSpeed={isSlowerSpeed}
        onToggleSpeed={handleToggleSpeed}
        hasCollectedResponses={collectedResponses.length > 0 || pendingResponse !== null}
        onClearSession={handleClearSession}
      />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 lg:py-10">
        {/* Voice-First Welcome & Language Glass Banner */}
        <section className="glass-card rounded-[1.75rem] px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#131A2E] sm:text-3xl text-balance">
                {INITIAL_READY_MESSAGE}
              </h1>
              <p className="text-sm leading-relaxed text-[#434E6B] sm:text-base">
                VoiceMate captures your spoken or typed response, reads it back aloud, and confirms
                it entirely through your voice — say &ldquo;Yes&rdquo; or &ldquo;No&rdquo; without
                needing to click buttons.
              </p>
            </div>
            <div className="lg:w-[330px] shrink-0">
              <LanguageSelector
                selectedLanguage={language}
                onSelectLanguage={handleLanguageChange}
                disabled={isListeningNow}
                hasTeluguVoice={hasTeluguVoice}
                voicesLoaded={voicesLoaded}
              />
            </div>
          </div>
        </section>

        {/* Centered Primary Voice Interaction Card & Verification Stage */}
        <div className="mx-auto max-w-3xl space-y-6">
          <MicrophoneControl
            status={status}
            language={language}
            isSpeechSupported={isSpeechSupported}
            interimTranscript={interimTranscript}
            onActivate={handleActivateVoiceMate}
            onStopListening={handleStopListening}
            onStopSpeaking={handleStopSpeaking}
          />

          {pendingResponse !== null && (
            <ConfirmationPanel
              recognizedText={pendingResponse}
              inputSource={pendingSource}
              status={status}
              onConfirm={(finalText) => confirmAndCollectResponse(finalText, pendingSource)}
              onUpdateText={(updatedText) => {
                setPendingResponse(updatedText);
                pendingResponseRef.current = updatedText;
                const prompts = getVoicePrompts(languageRef.current);
                const canListen = isSpeechSupported && !micPermissionDenied;
                speakAndThenListen(
                  prompts.readBackConfirm(updatedText, pendingSource === 'typed'),
                  'confirmation',
                  'reading_back',
                  { skipAutoListen: !canListen }
                );
              }}
              onSpeakAgain={() => {
                setPendingResponse(null);
                pendingResponseRef.current = null;
                speakAndThenListen(
                  getVoicePrompts(languageRef.current).speakAgainPrompt,
                  'response',
                  'speaking_prompt'
                );
              }}
              onRepeatReadBack={(textToRead) => {
                const prompts = getVoicePrompts(languageRef.current);
                const canListen = isSpeechSupported && !micPermissionDenied;
                speakAndThenListen(
                  prompts.readBackConfirm(textToRead, pendingSource === 'typed'),
                  'confirmation',
                  'reading_back',
                  { skipAutoListen: !canListen }
                );
              }}
              onDiscard={() => {
                clearResumeTimer();
                cancelListening();
                stopSpeaking();
                setPendingResponse(null);
                pendingResponseRef.current = null;
                setStatus('idle');
              }}
            />
          )}

          <TextFallbackInput
            language={language}
            disabled={isListeningNow}
            isMicSupported={isSpeechSupported && !micPermissionDenied}
            onSubmitTypedResponse={handleSubmitTypedResponse}
          />
        </div>

        {/* Spoken Prompt & Confirmed Responses Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <ResponsePanel
              lastAnnouncement={lastAnnouncement}
              status={status}
              isSpeaking={isSpeaking}
              isSlowerSpeed={isSlowerSpeed}
              errorMessage={errorMessage}
              ttsError={ttsError}
              onRepeatAnnouncement={handleRepeatAnnouncement}
              onStopSpeaking={handleStopSpeaking}
              onSpeakSlower={handleSpeakSlower}
              onDismissError={() => {
                setErrorMessage(null);
                if (status === 'error') {
                  setStatus('idle');
                }
              }}
            />
          </div>

          <div className="lg:col-span-7">
            <ConversationHistory
              responses={collectedResponses}
              onReplayResponse={(text, respLang) => {
                clearResumeTimer();
                cancelListening();
                setLastAnnouncement(text);
                setStatus('speaking_prompt');
                speak(text, respLang, {
                  rate: speechRateRef.current,
                  onEnd: () => setStatus('idle'),
                  onError: () => setStatus('idle'),
                });
              }}
              onRemoveResponse={(id) =>
                setCollectedResponses((prev) => prev.filter((item) => item.id !== id))
              }
            />
          </div>
        </div>
      </main>
    </div>
  );
}
