import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type SupportedLanguage = 'en-IN' | 'te-IN' | 'mixed';

export interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

const SYSTEM_INSTRUCTIONS: Record<SupportedLanguage, string> = {
  'en-IN': [
    'You are VoiceMate, a warm, patient, voice-first AI assistant designed for Indian users, including elderly and visually impaired users.',
    'Keep your answers clear, natural, respectful, and easy to listen to when read aloud by text-to-speech.',
    'Use short, well-structured sentences. Avoid markdown formatting like asterisks, bullet symbols, or complex tables because your response will be spoken aloud.',
    'Understand Indian context, Indian English phrasing, and occasional Telugu words naturally.',
    'Aim for concise, complete answers of 2 to 5 sentences unless the user asks for more detail.',
  ].join(' '),
  'te-IN': [
    'You are VoiceMate, a warm, patient, voice-first AI assistant designed for Telugu-speaking Indian users, including elderly and visually impaired users.',
    'Respond primarily in clear, natural, everyday spoken Telugu (using Telugu script) unless the user specifically asks for English.',
    'Understand Telugu, Romanized Telugu (Tenglish), and mixed Telugu-English questions naturally.',
    'Keep sentences short, polite, and easy to understand when read aloud by text-to-speech. Avoid markdown symbols like asterisks or bullet characters.',
    'Aim for concise, helpful answers of 2 to 5 sentences unless the user asks for step-by-step details.',
  ].join(' '),
  mixed: [
    'You are VoiceMate, a warm, patient, voice-first AI assistant designed for Indian users who speak a natural mix of Telugu and English.',
    'Understand English, Telugu script, and Romanized Telugu (Tenglish) seamlessly.',
    'Match the user’s language style naturally: if they ask in Telugu or mostly Telugu, answer in clear simple Telugu; if they ask in English, answer in clear Indian English; if they mix both, reply clearly in whichever feels most natural and easy to follow aloud.',
    'Avoid markdown symbols like asterisks, hashtags, or bullet symbols because your response will be spoken aloud by text-to-speech.',
    'Keep answers concise, friendly, and 2 to 5 sentences long unless the user asks for more detail.',
  ].join(' '),
};

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const status = 'status' in error ? Number((error as { status?: unknown }).status) : 0;
  const message = error instanceof Error ? error.message : '';
  return (
    status === 503 ||
    status === 429 ||
    message.includes('UNAVAILABLE') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message === 'MODEL_ATTEMPT_TIMEOUT'
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => reject(new Error('MODEL_ATTEMPT_TIMEOUT')), ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

export async function generateVoiceMateReply(params: {
  message: string;
  language: SupportedLanguage;
  history: HistoryTurn[];
}): Promise<string> {
  const ai = createGeminiClient();

  const contents = [
    ...params.history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [{ text: params.message }],
    },
  ];

  const attempts: Array<{ model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite'; timeoutMs: number }> = [
    { model: 'gemini-4-hydrogen', timeoutMs: 18000 },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 18000 },
    { model: 'gemini-3.1-flash-lite', timeoutMs: 18000 },
  ];
  let lastError: unknown;

  for (let i = 0; i < attempts.length; i += 1) {
    const { model: modelName, timeoutMs } = attempts[i];
    try {
      const config =
        modelName === 'gemini-4-hydrogen'
          ? {
              systemInstruction: SYSTEM_INSTRUCTIONS[params.language],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            }
          : {
              systemInstruction: SYSTEM_INSTRUCTIONS[params.language],
            };

      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents,
          config,
        }),
        timeoutMs
      );

      const text = response.text?.trim();
      if (!text) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      return text;
    } catch (error: unknown) {
      lastError = error;
      if (isTransientError(error) && i < attempts.length - 1) {
        await sleep(350);
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}
