import { createClient } from 'jsr:@supabase/supabase-js@2';
import { z } from 'npm:zod@3.24.2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  callGeminiStructuredJson,
  fetchImageAsInlineData,
  type GeminiPart,
} from '../_shared/gemini.ts';

const requestSchema = z.object({
  pinIds: z.array(z.string().uuid()).min(1, 'Select at least 1 Pin.').max(12, 'Select at most 12 Pins.'),
  boardId: z.string().uuid().optional().nullable(),
  currency: z.enum(['PKR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD']).default('PKR'),
  instructions: z.string().trim().max(600).optional(),
});

const aiPlanResponseSchema = z.object({
  title: z.string().min(3).max(160),
  project_overview: z.string().min(10).max(2000),
  difficulty: z.enum(['Beginner', 'Moderate', 'Advanced']),
  estimated_duration: z.string().min(2).max(100),
  currency: z.string().min(3).max(10),
  budget: z.object({
    min_estimate: z.number().nonnegative(),
    max_estimate: z.number().nonnegative(),
    currency: z.string().min(3).max(10),
    disclaimer: z.string().min(5),
  }),
  materials: z
    .array(
      z.object({
        name: z.string().min(1),
        quantity: z.string().min(1),
        notes: z.string().optional().default(''),
      }),
    )
    .min(1),
  shopping_checklist: z
    .array(
      z.object({
        name: z.string().min(1),
        quantity: z.string().min(1),
        estimated_price: z.number().nonnegative().nullable(),
        purchased: z.boolean().default(false),
      }),
    )
    .min(1),
  timeline: z
    .array(
      z.object({
        phase: z.string().min(1),
        duration: z.string().min(1),
        summary: z.string().min(1),
      }),
    )
    .min(1),
  tasks: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        order_index: z.number().int().nonnegative(),
        estimated_duration: z.string().min(1),
        status: z.enum(['pending', 'completed']).default('pending'),
      }),
    )
    .min(1),
  recommendations: z.array(z.string().min(1)).min(1),
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' }, 405);
  }

  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!geminiApiKey) {
    return jsonResponse(
      {
        error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.',
        code: 'AI_NOT_CONFIGURED',
      },
      503,
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header.', code: 'AUTH_ERROR' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized session.', code: 'AUTH_ERROR' }, 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.', code: 'VALIDATION_ERROR' }, 400);
  }

  const parsedReq = requestSchema.safeParse(body);
  if (!parsedReq.success) {
    return jsonResponse(
      {
        error: parsedReq.error.issues[0]?.message ?? 'Invalid request payload.',
        code: 'VALIDATION_ERROR',
      },
      400,
    );
  }

  const { pinIds, boardId, currency, instructions } = parsedReq.data;

  // Verify board access if boardId is provided (RLS enforces private board ownership)
  if (boardId) {
    const { data: board, error: boardErr } = await supabase
      .from('boards')
      .select('id, user_id, is_private')
      .eq('id', boardId)
      .maybeSingle();

    if (boardErr || !board) {
      return jsonResponse(
        { error: 'Selected Board not found or access denied.', code: 'FORBIDDEN' },
        403,
      );
    }
    if (board.is_private && board.user_id !== user.id) {
      return jsonResponse({ error: 'Access denied to private Board.', code: 'FORBIDDEN' }, 403);
    }
  }

  // Fetch selected Pins via user-scoped RLS client
  const { data: pins, error: pinsError } = await supabase
    .from('pins')
    .select('id, user_id, title, description, category, tags, image_url, image_path, is_private')
    .in('id', pinIds);

  if (pinsError || !pins || pins.length === 0) {
    return jsonResponse(
      { error: 'Selected Pins not found or inaccessible.', code: 'FORBIDDEN' },
      403,
    );
  }

  // Enforce ownership for private pins and ensure all requested IDs were accessible
  for (const pin of pins) {
    if (pin.is_private && pin.user_id !== user.id) {
      return jsonResponse({ error: 'Access denied to private Pin.', code: 'FORBIDDEN' }, 403);
    }
  }

  // Build multimodal parts: metadata + up to 6 Pin images resolved securely server-side
  const parts: GeminiPart[] = [];
  const pinSummaries: string[] = [];

  for (let i = 0; i < pins.length; i++) {
    const pin = pins[i]!;
    pinSummaries.push(
      `Pin ${i + 1}: Title="${pin.title}", Category="${pin.category}", Tags=[${(pin.tags ?? []).join(', ')}], Description="${pin.description ?? 'None'}"`,
    );

    if (i < 6) {
      let fetchUrl = pin.image_url;
      if ((pin.is_private || pin.image_url.startsWith('private://')) && pin.image_path) {
        const { data: signed } = await supabase.storage
          .from('private-pins')
          .createSignedUrl(pin.image_path, 120);
        if (signed?.signedUrl) {
          fetchUrl = signed.signedUrl;
        }
      }
      const inlineImage = await fetchImageAsInlineData(fetchUrl);
      if (inlineImage) {
        parts.push({ inlineData: inlineImage });
      }
    }
  }

  const promptText = `You are BILODA AI, an expert project & design planner.
Analyze the provided visual inspiration Pins (both images and metadata) and generate a practical, realistic, structured Action Plan in ${currency}.

Selected Pins:
${pinSummaries.join('\n')}
${instructions ? `\nUser Instructions: ${instructions}` : ''}

Rules:
1. Return ONLY valid JSON matching the exact schema below.
2. Never claim prices are verified live market prices. All costs must be realistic approximate estimates in ${currency}, and include a clear disclaimer. If a price cannot be estimated, set estimated_price to null.
3. Break tasks into clear, sequential steps with order_index starting at 0.

Required JSON Schema:
{
  "title": "string",
  "project_overview": "string",
  "difficulty": "Beginner" | "Moderate" | "Advanced",
  "estimated_duration": "string (e.g. '3-4 weeks')",
  "currency": "${currency}",
  "budget": {
    "min_estimate": number,
    "max_estimate": number,
    "currency": "${currency}",
    "disclaimer": "Approximate AI estimate only; verify local market prices before purchasing."
  },
  "materials": [{ "name": "string", "quantity": "string", "notes": "string" }],
  "shopping_checklist": [{ "name": "string", "quantity": "string", "estimated_price": number | null, "purchased": false }],
  "timeline": [{ "phase": "string", "duration": "string", "summary": "string" }],
  "tasks": [{ "title": "string", "description": "string", "order_index": 0, "estimated_duration": "string", "status": "pending" }],
  "recommendations": ["string"]
}`;

  parts.unshift({ text: promptText });

  try {
    const rawJson = await callGeminiStructuredJson(geminiApiKey, parts);
    const validated = aiPlanResponseSchema.safeParse(rawJson);

    if (!validated.success) {
      return jsonResponse(
        {
          error: 'AI response did not match the required plan structure. Please try again.',
          code: 'AI_VALIDATION_ERROR',
        },
        502,
      );
    }

    return jsonResponse({ plan: validated.data }, 200);
  } catch (err) {
    const custom = err as { status?: number; code?: string; message?: string };
    return jsonResponse(
      {
        error: custom?.message ?? 'Failed to generate AI action plan.',
        code: custom?.code ?? 'UNKNOWN_ERROR',
      },
      custom?.status ?? 500,
    );
  }
});
