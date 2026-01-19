// Survsay - service_worker.js
// Handles Gemini API calls from extension context (bypasses page CSP)

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

async function getGeminiApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ geminiApiKey: '' }, (settings) => {
      resolve(settings.geminiApiKey);
    });
  });
}

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'PING') {
    sendResponse({ ok: true });
    return;
  }

  if (msg.type === 'EXTRACT_FORM_DATA') {
    handleExtraction(msg.text, msg.schema, msg.context)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (msg.type === 'REWRITE_TEXT') {
    handleRewrite(msg.text, msg.tone, msg.length, msg.context)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function callGemini(prompt) {
  const apiKey = await getGeminiApiKey();
  if (!apiKey) {
    throw new Error('Gemini API key not configured. Add it in extension settings.');
  }

  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }]
    })
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Survsay [Gemini]: API error:', error);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function handleExtraction(text, schema, context) {
  const prompt = `You are a highly precise assistant that fills out web forms based ONLY on the information a user provides.
Your task is to analyze the user's speech (transcription) and fill the form fields from the provided JSON schema.

**CRITICAL INSTRUCTIONS:**
1. **Be very strict.** Only fill in fields for which the user has explicitly provided a value in their speech.
2. **If no value is given for a field, you MUST omit it entirely from your response.** Do not include the key for that field in the output JSON.
3. **Do not guess or infer values.** Do not use the field's label or name as its value.
4. **For numeric fields, if no number is provided, do not default to 0.** Omit the field completely.

Your response MUST be a JSON object with a single key: "structured", where the value is an object containing ONLY the filled form fields.

---
Surrounding Context: ${context || 'No context provided.'}
---
Transcription: "${text}"
---
Schema:
${JSON.stringify(schema)}`;

  const result = await callGemini(prompt);
  
  // Clean markdown formatting
  let jsonString = result;
  if (jsonString.includes('```json')) {
    const match = jsonString.match(/```json\s*([\s\S]*?)\s*```/);
    if (match) jsonString = match[1].trim();
  } else if (jsonString.includes('```')) {
    const match = jsonString.match(/```\s*([\s\S]*?)\s*```/);
    if (match) jsonString = match[1].trim();
  }

  console.log('Survsay [Gemini]: Extraction result:', jsonString.substring(0, 100));
  return JSON.parse(jsonString);
}

async function handleRewrite(text, tone, length, context) {
  let lengthInstruction = '';
  if (length === 'shorter') lengthInstruction = ' Make the text shorter.';
  else if (length === 'longer') lengthInstruction = ' Make the text longer.';

  let contextHint = '';
  if (context && context.instructions) {
    contextHint = ' IMPORTANT: ' + context.instructions;
  }

  const prompt = `Rewrite the following text in a ${tone} tone.${lengthInstruction}${contextHint} Return only the rewritten text, and nothing else.

Text: "${text}"`;

  const result = await callGemini(prompt);
  console.log('Survsay [Gemini]: Rewrite complete');
  return result;
}

console.log('Survsay service worker loaded');
