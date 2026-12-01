import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateVoiceMateReply,
  type HistoryTurn,
  type SupportedLanguage,
} from './server/gemini.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_LANGUAGES: ReadonlySet<string> = new Set(['en-IN', 'te-IN', 'mixed']);
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 12;

function sanitizeHistory(rawHistory: unknown): HistoryTurn[] {
  if (!Array.isArray(rawHistory)) {
    return [];
  }

  return rawHistory
    .slice(-MAX_HISTORY_ITEMS)
    .filter((item): item is { role: unknown; text: unknown } => {
      return typeof item === 'object' && item !== null;
    })
    .map((item): HistoryTurn => {
      const role: HistoryTurn['role'] = item.role === 'assistant' ? 'assistant' : 'user';
      const text = typeof item.text === 'string' ? item.text.trim().slice(0, MAX_MESSAGE_LENGTH) : '';
      return { role, text };
    })
    .filter((item) => item.text.length > 0);
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '100kb' }));
  app.use((err: unknown, _req: Request, res: Response, next: (err?: unknown) => void) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'Invalid JSON request body.',
        code: 'INVALID_JSON',
      });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const rawMessage = body?.message;
      const rawLanguage = body?.language;
      const rawHistory = body?.history;

      if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
        res.status(400).json({
          error: 'Please provide a non-empty message before sending.',
          code: 'INVALID_INPUT',
        });
        return;
      }

      const message = rawMessage.trim();
      if (message.length > MAX_MESSAGE_LENGTH) {
        res.status(400).json({
          error: `Your message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`,
          code: 'MESSAGE_TOO_LONG',
        });
        return;
      }

      const language: SupportedLanguage =
        typeof rawLanguage === 'string' && ALLOWED_LANGUAGES.has(rawLanguage)
          ? (rawLanguage as SupportedLanguage)
          : 'en-IN';

      const history = sanitizeHistory(rawHistory);

      const reply = await generateVoiceMateReply({
        message,
        language,
        history,
      });

      res.json({ reply, language });
    } catch (error: unknown) {
      const errMessage = error instanceof Error ? error.message : 'Unknown error';
      const errStatus =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : undefined;
      console.log(`VoiceMate /api/chat handled upstream failure (${errStatus ?? 'timeout'}): ${errMessage}`);

      if (errMessage === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'The AI service key is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
          code: 'API_KEY_MISSING',
        });
        return;
      }

      if (errMessage === 'EMPTY_MODEL_RESPONSE') {
        res.status(502).json({
          error: 'VoiceMate received an empty response. Please try asking again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      if (
        errStatus === 400 ||
        errStatus === 403 ||
        errMessage.includes('PERMISSION_DENIED') ||
        errMessage.includes('API_KEY_INVALID')
      ) {
        res.status(502).json({
          error:
            'The AI service rejected the request. Please verify your GEMINI_API_KEY in Settings > Secrets.',
          code: 'API_AUTH_ERROR',
        });
        return;
      }

      if (errStatus === 404 || errMessage.includes('NOT_FOUND')) {
        res.status(502).json({
          error: 'The configured AI model is currently unavailable. Please try again later.',
          code: 'MODEL_NOT_FOUND',
        });
        return;
      }

      if (errStatus === 429 || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'The AI service is currently busy. Please wait a moment and try again.',
          code: 'RATE_LIMITED',
        });
        return;
      }

      if (
        errStatus === 503 ||
        errMessage.includes('UNAVAILABLE') ||
        errMessage === 'MODEL_ATTEMPT_TIMEOUT'
      ) {
        res.status(503).json({
          error: 'VoiceMate AI is experiencing temporary high demand. Please wait a moment and tap Try Again.',
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      res.status(500).json({
        error: 'Unable to reach VoiceMate AI right now. Please check your connection and try again.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`VoiceMate server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VoiceMate server:', err);
  process.exit(1);
});
