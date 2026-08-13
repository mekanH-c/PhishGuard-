/**
 * Groq API fetch helper — uses plain fetch API without extra heavy frameworks like LangChain.
 * Utilizes the fast Groq API (llama-3.3-70b-versatile model) with JSON mode enforcing structured outputs.
 */
const callGroqAPI = async (systemPrompt, userMessage) => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || apiKey.includes('your_groq_api_key')) {
    console.warn('[Groq API] GROQ_API_KEY missing. Using agent rule fallback mode.');
    return null;
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[Groq API] Error ${response.status}:`, errText);
      return null;
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content;
    if (!rawContent) return null;

    return JSON.parse(rawContent);
  } catch (error) {
    console.error('[Groq API] Fetch error:', error.message);
    return null;
  }
};

module.exports = { callGroqAPI };
