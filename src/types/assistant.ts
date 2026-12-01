export type LanguageMode = 'en-IN' | 'te-IN';

export type AssistantStatus =
  | 'idle'
  | 'speaking_prompt'
  | 'listening_response'
  | 'reading_back'
  | 'listening_confirmation'
  | 'error';

export type ListeningPhase = 'response' | 'confirmation';

export interface CollectedResponse {
  id: string;
  text: string;
  language: LanguageMode;
  source: 'voice' | 'typed';
  confirmedAt: number;
}

export interface SpeechErrorInfo {
  code: string;
  message: string;
}
