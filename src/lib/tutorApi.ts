/** Server-side AI only: no provider keys ever reach the browser. Returns null when offline. */
export async function askTutor(systemInstruction: string, userPrompt: string): Promise<string | null> {
  try {
    const res = await fetch('/api/generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction, userPrompt }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: unknown = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === 'string' && text.trim() ? text.trim() : null;
  } catch {
    return null;
  }
}

export const ONE_HINT_RULE =
  "Sen matematika ustozisan. Faqat o'zbek tilida, BITTA qisqa gap bilan mayda maslahat ber (25 so'zdan oshmasin). " +
  'Yakuniy javobni aytma. Formulalarni $...$ ichida yoz. Emoji ishlatma.';
