import type { AnalysisResult } from '../types';

export const CAREERPULSE_SHEETS_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbxCPm6ToWblaT_CeW1_9OSoScLO4Cp-PSn8Y3aKEpe65CDv-qklsLhwPY5QQZrZdFA/exec';

export interface AnalyzePayload {
  targetRole: string;
  jobDescription: string;
  resumeText: string;
}

export async function analyzeResumeMatch(
  payload: AnalyzePayload
): Promise<AnalysisResult> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AnalysisResult> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || `Analysis request failed (HTTP ${response.status}). Please try again.`
    );
  }

  if (
    typeof data.candidateName !== 'string' ||
    typeof data.targetRole !== 'string' ||
    typeof data.matchScore !== 'number' ||
    !Array.isArray(data.matchedSkills) ||
    !Array.isArray(data.missingSkills) ||
    typeof data.summary !== 'string'
  ) {
    throw new Error('Received an unexpected analysis response format. Please try again.');
  }

  return {
    candidateName: data.candidateName,
    targetRole: data.targetRole,
    matchScore: data.matchScore,
    matchedSkills: data.matchedSkills,
    missingSkills: data.missingSkills,
    summary: data.summary,
  };
}

export async function syncToCareerPulseDatabase(
  result: AnalysisResult
): Promise<void> {
  console.log('Sending to Google Sheets...');
  await fetch(
    'https://script.google.com/macros/s/AKfycbxCPm6ToWblaT_CeW1_9OSoScLO4Cp-PSn8Y3aKEpe65CDv-qklsLhwPY5QQZrZdFA/exec',
    {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        candidateName: result.candidateName,
        targetRole: result.targetRole,
        matchScore: result.matchScore,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills,
        summary: result.summary,
      }),
    }
  );
}
