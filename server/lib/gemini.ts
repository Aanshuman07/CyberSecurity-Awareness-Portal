import { getGeminiApiKey } from "./env";

const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
  "gemini-flash-latest",
] as const;

export interface GeminiCallOptions {
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

export interface GeminiCallResult {
  text: string;
  model: string;
}

/**
 * Calls the Gemini generateContent API across a prioritized list of current
 * models and returns the generated text, or null if unavailable.
 */
export async function callGemini(
  options: GeminiCallOptions,
): Promise<GeminiCallResult | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return null;
  }

  const {
    prompt,
    temperature = 0.4,
    maxOutputTokens = 1200,
    timeoutMs = 15000,
  } = options;

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature,
      topK: 40,
      topP: 0.95,
      maxOutputTokens,
    },
  };

  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        // Retry with the next model on transient overload (503), rate limit (429), or deprecated model (404)
        if (
          response.status === 404 ||
          response.status === 429 ||
          response.status === 503
        ) {
          continue;
        }
        return null;
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) {
        return { text, model };
      }
    } catch {
      continue;
    }
  }

  return null;
}
