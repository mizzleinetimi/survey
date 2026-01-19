// elevenlabs.js - ElevenLabs Scribe v2 transcription module

/**
 * Transcribe audio using ElevenLabs Scribe v2 API
 * @param {Blob} audioBlob - The audio blob to transcribe
 * @param {string} apiKey - ElevenLabs API key
 * @param {string} languageCode - Optional language code (e.g., 'eng', 'spa')
 * @returns {Promise<string|null>} - Transcribed text or null on failure
 */
async function transcribeWithElevenLabs(audioBlob, apiKey, languageCode = null) {
  if (!apiKey) {
    console.warn('Survsay [ElevenLabs]: No API key provided');
    return null;
  }

  console.log('Survsay [ElevenLabs]: Starting transcription, blob size:', audioBlob.size);

  try {
    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.webm');
    formData.append('model_id', 'scribe_v2');
    
    if (languageCode) {
      formData.append('language_code', languageCode);
    }

    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Survsay [ElevenLabs]: API error:', response.status, errorText);
      return null;
    }

    const result = await response.json();
    console.log('Survsay [ElevenLabs]: Transcription complete:', result.text?.substring(0, 100) + '...');
    
    return result.text || null;
  } catch (error) {
    console.error('Survsay [ElevenLabs]: Transcription failed:', error);
    return null;
  }
}

// Export for use in content script
if (typeof window !== 'undefined') {
  window.survsayElevenLabs = { transcribeWithElevenLabs };
}
