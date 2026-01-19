// Survsay - service_worker.js
// Handles Firebase Gemini API calls from extension context (bypasses page CSP)

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAI, getGenerativeModel, GoogleAIBackend } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-ai.js";

const firebaseConfig = {
  apiKey: "AIzaSyCVLllZy_gnW44L5wkL9lXCeYqE2la6xRs",
  authDomain: "realtimedb-94d99.firebaseapp.com",
  databaseURL: "https://realtimedb-94d99-default-rtdb.firebaseio.com",
  projectId: "realtimedb-94d99",
  storageBucket: "realtimedb-94d99.firebasestorage.app",
  messagingSenderId: "367899135796",
  appId: "1:367899135796:web:d20432ccc0bfa4136b9f61"
};

let model = null;

async function initFirebase() {
  if (model) return model;
  
  try {
    const app = initializeApp(firebaseConfig);
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });
    console.log('Survsay [Service Worker]: Firebase Gemini initialized');
    return model;
  } catch (error) {
    console.error('Survsay [Service Worker]: Firebase init failed:', error);
    return null;
  }
}

// Initialize on startup
initFirebase();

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

async function handleExtraction(text, schema, context) {
  const m = await initFirebase();
  if (!m) throw new Error('Firebase not initialized');

  const prompt = `
    You are a highly precise assistant that fills out web forms based ONLY on the information a user provides.
    Your task is to analyze the user's speech (transcription) and fill the form fields from the provided JSON schema.

    **CRITICAL INSTRUCTIONS:**
    1.  **Be very strict.** Only fill in fields for which the user has explicitly provided a value in their speech.
    2.  **If no value is given for a field, you MUST omit it entirely from your response.** Do not include the key for that field in the output JSON.
    3.  **Do not guess or infer values.** Do not use the field's label or name as its value.
    4.  **For numeric fields, if no number is provided, do not default to 0.** Omit the field completely.

    Your response MUST be a JSON object with a single key: "structured", where the value is an object containing ONLY the filled form fields.

    ---
    Surrounding Context: ${context || 'No context provided.'}
    ---
    Transcription: "${text}"
    ---
    Schema:
    ${JSON.stringify(schema)}
  `;

  const result = await m.generateContent(prompt);
  let jsonString = result.response.text();
  
  // Clean markdown formatting
  if (jsonString.includes('```json')) {
    const match = jsonString.match(/```json\s*([\s\S]*?)\s*```/);
    if (match) jsonString = match[1].trim();
  } else if (jsonString.includes('```')) {
    const match = jsonString.match(/```\s*([\s\S]*?)\s*```/);
    if (match) jsonString = match[1].trim();
  }

  return JSON.parse(jsonString);
}

async function handleRewrite(text, tone, length, context) {
  const m = await initFirebase();
  if (!m) throw new Error('Firebase not initialized');

  let lengthInstruction = '';
  if (length === 'shorter') lengthInstruction = ' Make the text shorter.';
  else if (length === 'longer') lengthInstruction = ' Make the text longer.';

  let contextHint = '';
  if (context && context.instructions) {
    contextHint = ' IMPORTANT: ' + context.instructions;
  }

  const prompt = `Rewrite the following text in a ${tone} tone.${lengthInstruction}${contextHint} Return only the rewritten text, and nothing else.

Text: "${text}"`;

  const result = await m.generateContent(prompt);
  return result.response.text();
}

console.log('Survsay service worker loaded');
