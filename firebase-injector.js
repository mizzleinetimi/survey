// firebase-injector.js - Firebase Gemini for LLM processing (extraction, rewriting, simplification)
// Transcription is now handled by ElevenLabs Scribe v2

(function () {
  const script = document.createElement('script');
  script.type = 'module';
  script.textContent = `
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
    
    try {
      const app = initializeApp(firebaseConfig);
      console.log('Survsay [Firebase]: App initialized');
      
      const ai = getAI(app, { backend: new GoogleAIBackend() });
      const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });
      console.log('Survsay [Firebase]: Gemini model ready');
      
      window.__survsay_firebase_model = model;
      window.__survsay_firebase_ready = true;
      
      // Listen for LLM processing requests
      window.addEventListener('message', async (event) => {
        
        // Form data extraction from transcription
        if (event.data.action === 'SURVSAY_PROCESS_TEXT_FIREBASE') {
          try {
            console.log('Survsay [Firebase]: Processing form extraction request');
            const { text, schema, context } = event.data;

            const prompt = \`
              You are a highly precise assistant that fills out web forms based ONLY on the information a user provides.
              Your task is to analyze the user's speech (transcription) and fill the form fields from the provided JSON schema.

              **CRITICAL INSTRUCTIONS:**
              1.  **Be very strict.** Only fill in fields for which the user has explicitly provided a value in their speech.
              2.  **If no value is given for a field, you MUST omit it entirely from your response.** Do not include the key for that field in the output JSON.
              3.  **Do not guess or infer values.** Do not use the field's label or name as its value.
              4.  **For numeric fields, if no number is provided, do not default to 0.** Omit the field completely.

              Your response MUST be a JSON object with a single key: "structured", where the value is an object containing ONLY the filled form fields.

              ---
              Surrounding Context: \${context || 'No context provided.'}
              ---
              Transcription: "\${text}"
              ---
              Schema:
              \${JSON.stringify(schema)}
            \`;
            
            const result = await model.generateContent(prompt);
            let jsonString = result.response.text();
            console.log('Survsay [Firebase]: Extraction complete');
            
            // Clean markdown formatting if present
            if (jsonString.includes('\\\`\\\`\\\`json')) {
              const jsonMatch = jsonString.match(/\\\`\\\`\\\`json\\s*([\\s\\S]*?)\\s*\\\`\\\`\\\`/);
              if (jsonMatch) {
                jsonString = jsonMatch[1].trim();
              }
            } else if (jsonString.includes('\\\`\\\`\\\`')) {
              const jsonMatch = jsonString.match(/\\\`\\\`\\\`\\s*([\\s\\S]*?)\\s*\\\`\\\`\\\`/);
              if (jsonMatch) {
                jsonString = jsonMatch[1].trim();
              }
            }
            
            const json = JSON.parse(jsonString);

            window.postMessage({
              action: 'SURVSAY_FIREBASE_EXTRACTION_RESULT',
              result: json
            }, '*');
          } catch (error) {
            console.error('Survsay [Firebase]: Extraction failed:', error);
            window.postMessage({
              action: 'SURVSAY_FIREBASE_EXTRACTION_RESULT',
              error: error.message
            }, '*');
          }
        }
        
        // Text rewriting (for rewriter feature and simplify mode)
        if (event.data.action === 'SURVSAY_REWRITE_TEXT_FIREBASE') {
          try {
            const { text, tone, length, context, channel } = event.data;
            console.log('Survsay [Firebase]: Rewrite request - tone:', tone, 'length:', length);

            let lengthInstruction = '';
            if (length === 'shorter') {
              lengthInstruction = ' Make the text shorter.';
            } else if (length === 'longer') {
              lengthInstruction = ' Make the text longer.';
            }

            let contextHint = '';
            if (context && context.instructions) {
              contextHint = ' IMPORTANT: ' + context.instructions;
            }

            const prompt = \`Rewrite the following text in a \${tone} tone.\${lengthInstruction}\${contextHint} Return only the rewritten text, and nothing else.

Text: "\${text}"\`;

            const result = await model.generateContent(prompt);
            const rewrittenText = result.response.text();
            console.log('Survsay [Firebase]: Rewrite complete');

            window.postMessage({
              action: 'SURVSAY_FIREBASE_REWRITE_RESULT',
              result: rewrittenText,
              channel
            }, '*');
          } catch (error) {
            console.error('Survsay [Firebase]: Rewrite failed:', error);
            window.postMessage({
              action: 'SURVSAY_FIREBASE_REWRITE_RESULT',
              error: error.message,
              channel: event.data.channel
            }, '*');
          }
        }

        // Firebase availability query
        if (event.data.action === 'SURVSAY_QUERY_FIREBASE') {
          window.postMessage({
            action: 'SURVSAY_FIREBASE_READY',
            ready: true
          }, '*');
        }
      });
      
      console.log('Survsay [Firebase]: Ready for LLM processing');
      
      // Notify content script that Firebase is ready
      window.postMessage({
        action: 'SURVSAY_FIREBASE_READY',
        ready: true
      }, '*');
      
      window.dispatchEvent(new CustomEvent('survsay-firebase-ready'));
      
    } catch (error) {
      console.error('Survsay [Firebase]: Initialization failed:', error);
      window.__survsay_firebase_ready = false;
      window.dispatchEvent(new CustomEvent('survsay-firebase-failed'));
    }
  `;
  document.head.appendChild(script);
  console.log('Survsay [Firebase]: Injector loaded');

  window.addEventListener('survsay-firebase-ready', () => {
    window.__survsay_firebase_injector_complete = true;
  }, { once: true });

  window.addEventListener('survsay-firebase-failed', () => {
    window.__survsay_firebase_injector_complete = false;
  }, { once: true });
})();
