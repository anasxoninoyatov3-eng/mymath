import { GoogleGenerativeAI } from '@google/generative-ai';
import { parseJsonLoose } from '../src/utils/aiParser';

// One key, or several separated by commas: the next one is tried when a call fails.
const GEMINI_KEYS = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '')
  .split(',').map((k) => k.trim()).filter(Boolean);
// the quick model first; a slow or missing one is given up on after a few seconds
const GEMINI_MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite,gemini-flash-latest').split(',').map((m) => m.trim()).filter(Boolean);
const GROQ_KEY = process.env.GROQ_API_KEY;

async function callGemini(prompt: string, json = false): Promise<string> {
  let lastError: unknown = new Error('Gemini key is not configured');
  const deadline = Date.now() + (json ? 40000 : 9000);
  for (const name of GEMINI_MODELS) {
    for (const key of GEMINI_KEYS) {
      const left = deadline - Date.now();
      if (left < 1000) throw lastError;
      try {
        const model = new GoogleGenerativeAI(key).getGenerativeModel({
          model: name,
          ...(json ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
        });
        return (await model.generateContent(prompt, { timeout: Math.min(left, json ? 25000 : 5000) })).response.text();
      } catch (error) {
        lastError = error;
      }
    }
  }
  throw lastError;
}

async function callPollinations(systemInstruction: string, userPrompt: string) {
  const resp = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages: [
        { role: 'system', content: (systemInstruction || '') },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  const data = await resp.json();
  return data.choices[0].message.content;
}

async function callGroq(systemInstruction: string, userPrompt: string) {
  const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: (systemInstruction || '') },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  const data = await resp.json();
  return data.choices[0].message.content;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { systemInstruction, userPrompt } = req.body;

  try {
    const text = await callGemini((systemInstruction ? systemInstruction + "\n\n" : "") + userPrompt);
    const responseData = {
      candidates: [{ content: { parts: [{ text }] } }]
    };

    res.status(200).json(responseData);
  } catch (error: any) {
    console.warn('Gemini failed, trying fallbacks:', error.message);
    
    let text = '';
    
    // Try Groq first as it's usually more reliable than Pollinations for complex prompts
    if (GROQ_KEY) {
      try {
        text = await callGroq(systemInstruction, userPrompt);
      } catch (err) {
        console.warn('Groq fallback failed:', err);
      }
    }

    // Try Pollinations if Groq failed or was skipped
    if (!text) {
      try {
        text = await callPollinations(systemInstruction, userPrompt);
      } catch (err) {
        console.warn('Pollinations fallback failed:', err);
      }
    }

    if (text) {
      const responseData = {
        candidates: [{ content: { parts: [{ text: text }] } }]
      };
      return res.status(200).json(responseData);
    }

    res.status(500).json({ 
      error: 'AI xizmati vaqtincha mavjud emas.',
      debug: {
        mainError: error.message,
        env: {
          hasGemini: GEMINI_KEYS.length > 0,
          hasGroq: !!GROQ_KEY
        }
      }
    });
  }
}
