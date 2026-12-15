import { encodeBase64 } from 'jsr:@std/encoding@1/base64';

export interface GeminiInlineImage {
  mimeType: string;
  data: string;
}

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB per image for inline Gemini input
const IMAGE_FETCH_TIMEOUT_MS = 5000;
const GEMINI_TIMEOUT_MS = 25000;

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export async function fetchImageAsInlineData(url: string): Promise<GeminiInlineImage | null> {
  if (!url || !url.startsWith('http')) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
    if (!contentType.startsWith('image/')) return null;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) return null;

    return {
      mimeType: contentType,
      data: encodeBase64(new Uint8Array(buffer)),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export interface GeminiPart {
  text?: string;
  inlineData?: GeminiInlineImage;
}

export async function callGeminiStructuredJson(
  apiKey: string,
  parts: GeminiPart[],
  modelOverride?: string,
): Promise<unknown> {
  const model = (modelOverride || Deno.env.get('GEMINI_MODEL') || DEFAULT_GEMINI_MODEL).trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    if (response.status === 429) {
      throw { status: 429, code: 'RATE_LIMITED', message: 'Gemini API rate limit reached. Please try again shortly.' };
    }

    if (!response.ok) {
      throw {
        status: 502,
        code: 'GEMINI_UPSTREAM_ERROR',
        message: `Gemini API request failed with status ${response.status}.`,
      };
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || !rawText.trim()) {
      throw {
        status: 502,
        code: 'AI_VALIDATION_ERROR',
        message: 'Gemini returned an empty response.',
      };
    }

    try {
      return JSON.parse(rawText);
    } catch {
      throw {
        status: 502,
        code: 'AI_VALIDATION_ERROR',
        message: 'Gemini returned invalid JSON.',
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw {
        status: 504,
        code: 'AI_TIMEOUT',
        message: 'AI generation timed out. Please try again with fewer Pins.',
      };
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
