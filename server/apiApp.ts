import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const ROOT_DIR = process.cwd();

const ALLOWED_EXPORT_ROOTS = [
  path.join(ROOT_DIR, 'php-backend'),
  path.join(ROOT_DIR, 'docs'),
];

const EXTRA_EXPORT_FILES = new Set(['README.md', '.env.example', '.gitignore', 'vercel.json']);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function listFilesRecursive(
  currentDir: string,
  relPrefix: string
): Array<{ path: string; size: number; group: string }> {
  if (!fs.existsSync(currentDir)) return [];
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: Array<{ path: string; size: number; group: string }> = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.htaccess') continue;
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.posix.join(relPrefix, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath, relPath));
    } else {
      const stat = fs.statSync(fullPath);
      results.push({
        path: relPath,
        size: stat.size,
        group: relPrefix.startsWith('php-backend') ? 'PHP 8+ & MySQL' : 'Documentation',
      });
    }
  }
  return results;
}

function resolveAllowedExportPath(requestedPath: string): string | null {
  if (!requestedPath || typeof requestedPath !== 'string') return null;
  const normalized = path.posix.normalize(requestedPath).replace(/^\/+/, '');
  if (normalized.includes('..') || normalized.includes('\0')) return null;

  if (EXTRA_EXPORT_FILES.has(normalized)) {
    const candidate = path.resolve(ROOT_DIR, normalized);
    if (candidate === path.join(ROOT_DIR, normalized) && fs.existsSync(candidate)) {
      return candidate;
    }
    return null;
  }

  const candidate = path.resolve(ROOT_DIR, normalized);
  const insideAllowed = ALLOWED_EXPORT_ROOTS.some(
    (allowedRoot) => candidate.startsWith(allowedRoot + path.sep)
  );
  if (!insideAllowed) return null;
  if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) return null;
  return candidate;
}

function redactPotentialPii(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email-redacted]')
    .replace(/\b\d{10,13}\b/g, '[number-redacted]')
    .replace(/\bH360-\d{4}-\d{4}\b/gi, '[student-id-redacted]')
    .slice(0, 2000);
}

/**
 * Shared stateless Express API app used by both:
 * - Local / AI Studio runtime (server.ts)
 * - Vercel Serverless Function (api/index.ts)
 */
export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = getGeminiClient() !== null;
    res.json({
      status: 'ok',
      runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-express',
      geminiConfigured,
      mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    });
  });

  // 1. AI Complaint Categorization (No PII sent, structured JSON)
  app.post('/api/ai/categorize-complaint', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in your server environment variables to enable live classification.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!description && !title) {
      res.status(400).json({ error: 'Please provide a complaint title or description.' });
      return;
    }

    try {
      const sanitizedText = redactPotentialPii(`Title: ${title}\nDescription: ${description}`);
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You classify student hostel complaints into exactly one category: Food, Cleanliness, Maintenance, Facilities, Security, or Other. Never make approval decisions on transfers or payments. Assign a priority (Low, Medium, High, Urgent) and a concise single-sentence rationale.',
        input: sanitizedText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                enum: ['Food', 'Cleanliness', 'Maintenance', 'Facilities', 'Security', 'Other'],
              },
              priority: {
                type: 'string',
                enum: ['Low', 'Medium', 'High', 'Urgent'],
              },
              rationale: { type: 'string' },
            },
            required: ['category', 'priority', 'rationale'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);
      res.json({
        category: parsed.category,
        priority: parsed.priority,
        rationale: parsed.rationale,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to classify complaint right now.';
      res.status(502).json({ error: message });
    }
  });

  // 2. AI Feedback Analysis (Aggregated anonymized feedback only)
  app.post('/api/ai/analyze-feedback', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in your server environment variables to enable feedback analysis.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const reviews = Array.isArray(req.body?.reviews) ? req.body.reviews.slice(0, 40) : [];
    if (reviews.length === 0) {
      res.status(400).json({ error: 'No reviews provided to analyze.' });
      return;
    }

    try {
      const anonymized = reviews.map(
        (r: { hostelName?: string; foodRating?: number; cleanlinessRating?: number; facilityRating?: number; comment?: string }) => ({
          hostel: String(r.hostelName || 'Unknown Hostel').slice(0, 80),
          foodRating: Number(r.foodRating || 0),
          cleanlinessRating: Number(r.cleanlinessRating || 0),
          facilityRating: Number(r.facilityRating || 0),
          comment: redactPotentialPii(String(r.comment || '')),
        })
      );

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a hostel operations analyst. Summarize anonymized student feedback concisely in plain language with: 1) Overall sentiment, 2) Top strengths, 3) Areas needing attention, and 4) Two concrete action suggestions. Use plain text headings without markdown code symbols or raw JSON.',
        input: JSON.stringify(anonymized),
        store: false,
      });

      res.json({ summary: interaction.output_text?.trim() || 'No summary returned.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Feedback analysis failed.';
      res.status(502).json({ error: message });
    }
  });

  // 3. AI Hostel Insights (Frequently reported complaint trends)
  app.post('/api/ai/hostel-insights', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in your server environment variables to enable hostel insights.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const complaints = Array.isArray(req.body?.complaints) ? req.body.complaints.slice(0, 50) : [];
    if (complaints.length === 0) {
      res.status(400).json({ error: 'No complaint records provided.' });
      return;
    }

    try {
      const anonymized = complaints.map(
        (c: { hostelName?: string; category?: string; status?: string; priority?: string; title?: string }) => ({
          hostel: String(c.hostelName || 'Hostel').slice(0, 80),
          category: String(c.category || 'Other').slice(0, 40),
          status: String(c.status || 'Open').slice(0, 40),
          priority: String(c.priority || 'Medium').slice(0, 20),
          issue: redactPotentialPii(String(c.title || '')),
        })
      );

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Identify frequently reported maintenance, food, cleanliness, security, and facility patterns across these anonymized hostel complaints. Give a crisp, prioritized briefing for wardens and the union leader. Do not invent numbers not present in the input.',
        input: JSON.stringify(anonymized),
        store: false,
      });

      res.json({ insights: interaction.output_text?.trim() || 'No insights returned.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate hostel insights.';
      res.status(502).json({ error: message });
    }
  });

  // 4. AI Management Report Summary
  app.post('/api/ai/management-report', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in your server environment variables to enable report summaries.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const stats = req.body?.stats;
    if (!stats || typeof stats !== 'object') {
      res.status(400).json({ error: 'Aggregate statistics are required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Write a crisp, executive management briefing summarizing the provided multi-hostel operational statistics (occupancy, transfers, complaints, and fee collection). Keep it under 220 words, structured into Overview, Key Risks, and Recommended Human Actions. Remind that transfer and financial approvals remain under human authority.',
        input: JSON.stringify(stats).slice(0, 4000),
        store: false,
      });

      res.json({ report: interaction.output_text?.trim() || 'No report generated.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Report generation failed.';
      res.status(502).json({ error: message });
    }
  });

  // 5. AI Hostel Assistant (General hostel & platform guidance, zero PII)
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured. Add GEMINI_API_KEY in your server environment variables to enable the Hostel Assistant.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const hostelSummary = Array.isArray(req.body?.hostels)
      ? req.body.hostels
          .slice(0, 10)
          .map((h: { name?: string; location?: string; facilities?: string[]; capacity?: number; occupied?: number; monthlyFee?: number }) => ({
            name: String(h.name || ''),
            location: String(h.location || ''),
            facilities: Array.isArray(h.facilities) ? h.facilities.slice(0, 10) : [],
            capacity: Number(h.capacity || 0),
            availableSeats: Math.max(0, Number(h.capacity || 0) - Number(h.occupied || 0)),
            monthlyFee: Number(h.monthlyFee || 0),
          }))
      : [];

    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are the HOSTEL 360 information assistant for a 10-hostel residential network. Answer questions clearly and concisely using only the provided hostel catalog and platform rules (permanent Student ID stays unchanged during transfers, destination warden reviews and approves transfers, human staff handle payments and approvals, complaints follow Pending -> In Progress -> Resolved). Never claim you can approve transfers, modify records, or process payments. Never ask for passwords or sensitive personal information.',
        input: JSON.stringify({
          userQuestion: redactPotentialPii(question),
          connectedHostels: hostelSummary,
        }),
        store: false,
      });

      res.json({ answer: interaction.output_text?.trim() || 'No response available.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Assistant request failed.';
      res.status(502).json({ error: message });
    }
  });

  // 6. PHP 8+ / MySQL Source & Documentation Explorer Endpoints
  app.get('/api/export/files', (_req: Request, res: Response) => {
    const files: Array<{ path: string; size: number; group: string }> = [];
    for (const extra of EXTRA_EXPORT_FILES) {
      const fullPath = path.join(ROOT_DIR, extra);
      if (fs.existsSync(fullPath)) {
        files.push({
          path: extra,
          size: fs.statSync(fullPath).size,
          group: 'Project Root',
        });
      }
    }
    files.push(...listFilesRecursive(path.join(ROOT_DIR, 'php-backend'), 'php-backend'));
    files.push(...listFilesRecursive(path.join(ROOT_DIR, 'docs'), 'docs'));
    files.sort((a, b) => a.path.localeCompare(b.path));
    res.json({ files });
  });

  app.get('/api/export/file', (req: Request, res: Response) => {
    const requestedPath = typeof req.query.path === 'string' ? req.query.path : '';
    const resolved = resolveAllowedExportPath(requestedPath);
    if (!resolved) {
      res.status(404).json({ error: 'File not found or access denied.' });
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    res.json({ path: requestedPath, content });
  });

  app.get('/api/export/download', (req: Request, res: Response) => {
    const requestedPath = typeof req.query.path === 'string' ? req.query.path : '';
    const resolved = resolveAllowedExportPath(requestedPath);
    if (!resolved) {
      res.status(404).json({ error: 'File not found or access denied.' });
      return;
    }
    const filename = path.basename(resolved);
    res.setHeader('Content-Disposition', `attachment; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.sendFile(resolved);
  });

  return app;
}
