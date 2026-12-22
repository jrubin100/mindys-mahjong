// Optional Gemini API Coach Connector
// Zero requirement: the app runs 100% deterministically with no API key!
// If a Gemini API key is saved in Settings, Mindy can also ask freeform questions about the live table.

const STORAGE_KEY = 'mindy_mj_gemini_key';

export function getSavedGeminiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(STORAGE_KEY, trimmed);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function askGeminiCoach(
  question: string,
  boardContext: string,
  apiKey: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const systemPrompt = [
    'You are a warm, sharp, encouraging American Mah Jongg coach sitting next to Mindy (a bright learner in her mid-70s).',
    'Keep answers super clear, concise (2 to 4 short sentences), jargon-light, and respectful.',
    'Always trust the EXACT board facts provided below—never invent tiles or break American Mah Jongg rules (e.g., Jokers are never allowed in Singles/Pairs and never passed in the Charleston).',
  ].join(' ');

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${systemPrompt}\n\nLIVE TABLE FACTS:\n${boardContext}\n\nMINDY'S QUESTION:\n${question}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 220,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini request failed (${res.status}). Check your API key in Settings.`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('No response received from Gemini.');
  }
  return text.trim();
}
