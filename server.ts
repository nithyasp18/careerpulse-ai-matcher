import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AnalyzeRequestBody {
  targetRole?: unknown;
  jobDescription?: unknown;
  resumeText?: unknown;
}

interface AnalysisResult {
  candidateName: string;
  targetRole: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
}

const MAX_INPUT_CHARS = 60_000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in the Settings > Secrets panel.'
    );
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

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }
  return cleaned;
}

function normalizeAnalysisResult(
  raw: unknown,
  fallbackTargetRole: string
): AnalysisResult {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const rawName = typeof record.candidateName === 'string' ? record.candidateName.trim() : '';
  const candidateName = rawName.length > 0 ? rawName : 'Candidate';

  const rawRole = typeof record.targetRole === 'string' ? record.targetRole.trim() : '';
  const targetRole =
    rawRole.length > 0 ? rawRole : fallbackTargetRole || 'Target Role';

  const numericScore = Number(record.matchScore);
  const matchScore = Number.isFinite(numericScore)
    ? Math.round(Math.min(100, Math.max(0, numericScore)))
    : 0;

  const matchedSkills = normalizeStringArray(record.matchedSkills);
  const missingSkills = normalizeStringArray(record.missingSkills);

  const rawSummary = typeof record.summary === 'string' ? record.summary.trim() : '';
  const summary =
    rawSummary.length > 0
      ? rawSummary
      : 'Analysis completed. Review the matched skills and missing keyword gaps to strengthen alignment with the target role.';

  return {
    candidateName,
    targetRole,
    matchScore,
    matchedSkills,
    missingSkills,
    summary,
  };
}

function isRetryableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes('503') ||
    message.includes('500') ||
    message.includes('UNAVAILABLE') ||
    message.includes('overloaded') ||
    message.includes('ETIMEDOUT') ||
    message.includes('ECONNRESET')
  );
}

async function generateMatchAnalysis(
  targetRole: string,
  jobDescription: string,
  resumeText: string
): Promise<AnalysisResult> {
  const ai = getGeminiClient();

  const prompt = [
    'Analyze the following candidate resume against the target job role and job description.',
    '',
    `Target Job Role (user-provided): ${targetRole || '(Not specified — infer the exact role title from the Job Description)'}`,
    '',
    '=== JOB DESCRIPTION ===',
    jobDescription,
    '',
    '=== CANDIDATE RESUME ===',
    resumeText,
  ].join('\n');

  const systemInstruction = [
    'You are CareerPulse, an executive technical recruiter and ATS resume evaluation analyst.',
    'Evaluate the candidate resume objectively against the target job role and job description.',
    'Rules:',
    '1. Extract the candidate full name from the resume. If no name is found, return exactly "Candidate".',
    '2. Use the entered target job role if provided; otherwise infer a crisp, accurate job title from the job description.',
    '3. Compute an honest, calibrated matchScore from 0 to 100 based on core technical skills, domain alignment, seniority/experience relevance, and keyword coverage.',
    '4. matchedSkills: list specific, concrete skills, tools, frameworks, or domain competencies present in BOTH the resume and the job description (concise labels, 1-4 words each).',
    '5. missingSkills: list important skills, technologies, certifications, or keywords requested in the job description that are missing or under-evidenced in the resume (concise labels, 1-4 words each).',
    '6. summary: write 2 to 3 crisp, executive-ready sentences explaining the match score and the top actionable improvements the candidate should make.',
  ].join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              candidateName: {
                type: Type.STRING,
                description:
                  "Candidate's full name extracted from the resume, or 'Candidate' if not found.",
              },
              targetRole: {
                type: Type.STRING,
                description:
                  'The entered target job role, or inferred from the job description if not provided.',
              },
              matchScore: {
                type: Type.NUMBER,
                description: 'Overall resume-to-job match score from 0 to 100.',
              },
              matchedSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Specific skills and technologies found in both the resume and job description.',
              },
              missingSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Important required skills or keyword gaps missing from the resume.',
              },
              summary: {
                type: Type.STRING,
                description:
                  '2-3 concise sentences explaining the score and top actionable improvements.',
              },
            },
            required: [
              'candidateName',
              'targetRole',
              'matchScore',
              'matchedSkills',
              'missingSkills',
              'summary',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('The AI model returned an empty response. Please try again.');
      }

      const parsed = JSON.parse(rawText) as unknown;
      return normalizeAnalysisResult(parsed, targetRole);
    } catch (err) {
      lastError = err;
      if (attempt < 2 && isRetryableError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as AnalyzeRequestBody;
      const targetRole =
        typeof body.targetRole === 'string' ? body.targetRole.trim().slice(0, 200) : '';
      const jobDescription =
        typeof body.jobDescription === 'string'
          ? body.jobDescription.trim().slice(0, MAX_INPUT_CHARS)
          : '';
      const resumeText =
        typeof body.resumeText === 'string'
          ? body.resumeText.trim().slice(0, MAX_INPUT_CHARS)
          : '';

      if (!jobDescription) {
        res.status(400).json({ error: 'Please provide a Job Description before analyzing.' });
        return;
      }
      if (!resumeText) {
        res.status(400).json({
          error: 'Please upload a resume PDF or paste your resume text before analyzing.',
        });
        return;
      }

      const result = await generateMatchAnalysis(targetRole, jobDescription, resumeText);
      res.json(result);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected analysis error.';
      const lower = message.toLowerCase();

      if (
        lower.includes('api_key_invalid') ||
        lower.includes('permission_denied') ||
        lower.includes('api key')
      ) {
        res.status(403).json({
          error:
            'Gemini API key is missing or invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (lower.includes('resource_exhausted') || lower.includes('429')) {
        res.status(429).json({
          error:
            'Gemini API rate limit reached. Please wait a moment and try again, or check your quota in Settings > Secrets.',
        });
        return;
      }

      res.status(500).json({
        error: message || 'Failed to analyze resume match. Please try again.',
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CareerPulse server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerPulse server:', err);
  process.exit(1);
});
