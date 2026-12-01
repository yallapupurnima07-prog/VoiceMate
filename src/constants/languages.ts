import type { AssistantStatus, LanguageMode } from '../types/assistant';

export interface LanguageOption {
  id: LanguageMode;
  label: string;
  nativeLabel: string;
  speechLang: string;
  helperText: string;
}

export const INITIAL_READY_MESSAGE = 'VoiceMate is ready. Please speak your response.';

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    id: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    speechLang: 'en-IN',
    helperText: 'Speak & verify in English (India)',
  },
  {
    id: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    speechLang: 'te-IN',
    helperText: 'Speak & verify in Telugu (తెలుగు)',
  },
];

export function getVoicePrompts(language: LanguageMode) {
  if (language === 'te-IN') {
    return {
      readyPrompt: 'వాయిస్‌మేట్ సిద్ధంగా ఉంది. దయచేసి మీ సమాధానాన్ని చెప్పండి.',
      readBackConfirm: (text: string, isTyped: boolean) =>
        isTyped
          ? `మీరు టైప్ చేసినది: ${text}. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`
          : `మీరు ఇలా చెప్పారు: ${text}. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
      confirmed: 'మీ సమాధానం నిర్ధారించబడింది.',
      nextResponsePrompt:
        'మీ సమాధానం నిర్ధారించబడింది. దయచేసి తదుపరి సమాధానాన్ని చెప్పండి, లేదా ఆపడానికి ఆపు అని చెప్పండి.',
      speakAgainPrompt: 'దయచేసి మీ సమాధానాన్ని మళ్ళీ చెప్పండి.',
      silenceResponse: 'మీ మాట వినిపించలేదు. దయచేసి మీ సమాధానాన్ని స్పష్టంగా చెప్పండి.',
      silenceResponseFinal:
        'సమాధానం వినిపించలేదు. మీరు సిద్ధంగా ఉన్నప్పుడు వాయిస్‌మేట్‌ను ప్రారంభించండి లేదా టైప్ చేయండి.',
      silenceConfirm: 'మీ మాట వినిపించలేదు. దయచేసి అవును లేదా కాదు అని చెప్పండి.',
      silenceConfirmFinal:
        'నిర్ధారణ వినిపించలేదు. కొనసాగించడానికి మైక్రోఫోన్‌ను నొక్కండి లేదా అవును, కాదు బటన్లను ఉపయోగించండి.',
      unclearConfirm: (text: string) =>
        `అవును లేదా కాదు అని స్పష్టంగా వినిపించలేదు. మీరు చెప్పినది: ${text}. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`,
      stoppedSpeaking: 'ఆపాను.',
      slowerFeedback: 'నెమ్మదిగా చదువుతున్నాను.',
      finishedSession:
        'సమాధానాల సేకరణ పూర్తయింది. మరో సమాధానం చేర్చాలంటే వాయిస్‌మేట్‌ను ప్రారంభించండి.',
      nothingToRepeat: 'మళ్ళీ చదవడానికి ప్రస్తుత సమాధానం ఏదీ లేదు. దయచేసి మీ సమాధానాన్ని చెప్పండి.',
      autoListenLimited:
        'ఈ బ్రౌజర్ మైక్రోఫోన్‌ను స్వయంచాలకంగా ప్రారంభించలేకపోయింది. కొనసాగించడానికి మైక్రోఫోన్ బటన్ లేదా స్పేస్ కీ నొక్కండి.',
    };
  }

  return {
    readyPrompt: 'VoiceMate is ready. Please speak your response.',
    readBackConfirm: (text: string, isTyped: boolean) =>
      isTyped
        ? `You typed: ${text}. Is this correct? Say yes or no.`
        : `You said: ${text}. Is this correct? Say yes or no.`,
    confirmed: 'Your response has been confirmed.',
    nextResponsePrompt:
      'Your response has been confirmed. Please speak your next response, or say stop when finished.',
    speakAgainPrompt: 'Please speak your response again.',
    silenceResponse: "I didn't hear anything. Please speak your response.",
    silenceResponseFinal:
      'No response was detected. Activate VoiceMate or press Space when you are ready.',
    silenceConfirm: "I didn't hear you. Please say yes or no.",
    silenceConfirmFinal:
      'No confirmation was heard. Tap the microphone or press Space when you are ready.',
    unclearConfirm: (text: string) =>
      `I did not hear yes or no. You said: ${text}. Is this correct? Say yes or no.`,
    stoppedSpeaking: 'Stopped.',
    slowerFeedback: 'Speaking slower.',
    finishedSession:
      'Finished collecting responses. Activate VoiceMate whenever you want to add another.',
    nothingToRepeat: 'There is no response to repeat yet. Please speak your response.',
    autoListenLimited:
      'This browser could not reopen the microphone automatically. Tap the microphone or press Space to continue.',
  };
}

export function getStatusCopy(status: AssistantStatus, language: LanguageMode): string {
  if (language === 'te-IN') {
    switch (status) {
      case 'idle':
        return 'ప్రారంభించడానికి సిద్ధంగా ఉంది';
      case 'speaking_prompt':
        return 'వాయిస్‌మేట్ మాట్లాడుతోంది... (మైక్రోఫోన్ విరామంలో ఉంది)';
      case 'listening_response':
        return 'వింటున్నాను... దయచేసి మీ సమాధానాన్ని చెప్పండి';
      case 'reading_back':
        return 'నిర్ధారణ కోసం చదువుతున్నాను... (మైక్రోఫోన్ విరామంలో ఉంది)';
      case 'listening_confirmation':
        return 'నిర్ధారణ కోసం వింటున్నాను... అవును లేదా కాదు అని చెప్పండి';
      case 'error':
        return 'దయచేసి గమనించండి';
    }
  }

  switch (status) {
    case 'idle':
      return 'Ready to collect responses';
    case 'speaking_prompt':
      return 'Speaking prompt... (Microphone paused)';
    case 'listening_response':
      return 'Listening... Speak your response';
    case 'reading_back':
      return 'Reading back for verification... (Microphone paused)';
    case 'listening_confirmation':
      return 'Awaiting voice confirmation... Say Yes or No';
    case 'error':
      return 'Attention needed';
  }
}
