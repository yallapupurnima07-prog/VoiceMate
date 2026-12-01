import type { ListeningPhase } from '../types/assistant';

export type ParsedVoiceCommand =
  | { type: 'confirm_yes' }
  | { type: 'confirm_no' }
  | { type: 'repeat' }
  | { type: 'speak_slower' }
  | { type: 'stop_speaking' }
  | { type: 'finish_session' }
  | { type: 'utterance'; text: string }
  | { type: 'unclear_confirmation'; rawText: string };

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[.,!?;:"()[\]{}।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_SPEAKING_PHRASES = new Set([
  'stop',
  'stop speaking',
  'stop talking',
  'stop audio',
  'silence',
  'quiet',
  'be quiet',
  'ఆపు',
  'మాట్లాడటం ఆపు',
  'ఆపేయ్',
]);

const FINISH_SESSION_PHRASES = new Set([
  'done',
  'im done',
  'i am done',
  'finished',
  'thats all',
  'that is all',
  'no more',
  'exit',
  'quit',
  'చాలు',
  'అయిపోయింది',
]);

const SPEAK_SLOWER_PHRASES = new Set([
  'speak slower',
  'slower',
  'slow down',
  'talk slower',
  'read slower',
  'speak slowly',
  'నెమ్మదిగా చెప్పు',
  'నెమ్మదిగా చదువు',
  'మెల్లగా చదువు',
]);

const REPEAT_PHRASES = new Set([
  'repeat',
  'repeat it',
  'repeat that',
  'say again',
  'say that again',
  'read again',
  'hear again',
  'pardon',
  'మళ్ళీ చెప్పు',
  'మళ్ళీ చదువు',
  'తిరిగి చదువు',
]);

const YES_PHRASES = new Set([
  'yes',
  'yes correct',
  'yes it is',
  'yes it is correct',
  'yes thats right',
  'yes that is right',
  'yes confirm',
  'yeah',
  'yep',
  'yup',
  'correct',
  'thats correct',
  'that is correct',
  'right',
  'thats right',
  'that is right',
  'confirm',
  'confirmed',
  'ok',
  'okay',
  'sure',
  'అవును',
  'అవును సరైనది',
  'సరైనది',
  'నిర్ధారించు',
  'సరే',
]);

const NO_PHRASES = new Set([
  'no',
  'no incorrect',
  'no it is wrong',
  'no thats wrong',
  'no that is wrong',
  'nope',
  'nah',
  'incorrect',
  'wrong',
  'thats wrong',
  'that is wrong',
  'not right',
  'not correct',
  'try again',
  'speak again',
  'change it',
  'కాదు',
  'తప్పు',
  'సరికాదు',
  'మళ్ళీ చెప్పు',
]);

function matchesConfirmationKeyword(norm: string, raw: string): 'yes' | 'no' | null {
  if (YES_PHRASES.has(norm)) return 'yes';
  if (NO_PHRASES.has(norm)) return 'no';

  // Handle natural variations like "yes that's right please" or "no it's incorrect"
  if (/^(?:yes|yeah|yep|confirm|correct)\b/.test(norm) && !/\b(?:no|not|wrong|incorrect)\b/.test(norm)) {
    return 'yes';
  }
  if (/^(?:no|nope|incorrect|wrong|not right|not correct)\b/.test(norm)) {
    return 'no';
  }
  if (raw.includes('అవును') && !raw.includes('కాదు')) return 'yes';
  if (raw.includes('కాదు') || raw.includes('తప్పు')) return 'no';

  return null;
}

export function parseVoiceCommand(
  rawTranscript: string,
  phase: ListeningPhase,
  options?: { allowFinishInResponsePhase?: boolean }
): ParsedVoiceCommand {
  const trimmed = rawTranscript.trim();
  const norm = normalizeForMatch(trimmed);

  if (STOP_SPEAKING_PHRASES.has(norm)) {
    return { type: 'stop_speaking' };
  }
  if (SPEAK_SLOWER_PHRASES.has(norm)) {
    return { type: 'speak_slower' };
  }
  if (REPEAT_PHRASES.has(norm)) {
    return { type: 'repeat' };
  }

  if (phase === 'confirmation') {
    const decision = matchesConfirmationKeyword(norm, trimmed);
    if (decision === 'yes') {
      return { type: 'confirm_yes' };
    }
    if (decision === 'no') {
      return { type: 'confirm_no' };
    }
    return { type: 'unclear_confirmation', rawText: trimmed };
  }

  // phase === 'response'
  if (options?.allowFinishInResponsePhase && FINISH_SESSION_PHRASES.has(norm)) {
    return { type: 'finish_session' };
  }

  return { type: 'utterance', text: trimmed };
}
