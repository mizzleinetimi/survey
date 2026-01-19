# Survsay — Chrome Extension

Survsay is a privacy-conscious Chrome Extension that helps users fill web forms using their voice. It uses ElevenLabs Scribe v2 for fast, accurate transcription and Firebase Gemini for intelligent form field extraction.

## Features

- **Voice-to-Form Filling**: Click the mic, speak your information naturally, and watch fields auto-fill
- **Simplify Mode**: Rewrites confusing form labels into plain, friendly language (accessibility feature)
- **Smart Text Rewriting**: Improves your written responses with AI-powered tone and clarity adjustments
- **90+ Language Support**: ElevenLabs Scribe v2 supports transcription in over 90 languages

## Requirements

- Chrome browser (any recent version)
- ElevenLabs API key (get one free at [elevenlabs.io](https://elevenlabs.io))

## How It Works

1. **ElevenLabs Scribe v2** — Transcribes your voice recording with state-of-the-art accuracy (~150ms latency)
2. **Firebase Gemini** — Extracts structured data from the transcription and maps it to form fields
3. **DOM Manipulation** — Automatically fills form fields with visual feedback

## Installation

1. Clone or download this repository
2. Go to `chrome://extensions` in Chrome
3. Enable "Developer Mode" (top right)
4. Click "Load unpacked" and select this folder
5. Click the Survsay icon and enter your ElevenLabs API key

## Usage

1. Navigate to any page with a form
2. Hover over the form to reveal the Survsay mic button
3. Click the mic and speak your information (e.g., "My name is John Smith, email john@example.com, phone 555-1234")
4. Click again to stop recording
5. Watch as fields auto-fill with a satisfying glow animation

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    TRANSCRIPTION                            │
│  Layer 1: ElevenLabs Scribe v2 (fast, accurate STT)        │
│  Layer 2: Web Speech API (offline fallback)                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
                      [transcript text]
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    LLM PROCESSING                           │
│  Firebase Gemini 2.5 Flash                                  │
│  • Form data extraction (transcript → JSON)                 │
│  • Text rewriting (tone/length adjustment)                  │
│  • Label simplification (accessibility)                     │
└─────────────────────────────────────────────────────────────┘
```

## Files

- `manifest.json` — Extension manifest (MV3)
- `content_script.js` — Main logic: mic buttons, recording, form filling, rewriter
- `elevenlabs.js` — ElevenLabs Scribe v2 transcription module
- `firebase-injector.js` — Firebase Gemini for LLM processing
- `popup.html/js` — Settings UI (API key, mic position, language, etc.)
- `service_worker.js` — Background worker for health checks

## Settings

- **ElevenLabs API Key**: Required for voice transcription
- **Mic Position**: Where the floating mic appears relative to forms
- **Language**: Transcription language (English, Spanish, etc.)
- **Simplify Mode**: Makes form labels easier to read
- **Rewriter Tone/Length**: Customize how text gets rewritten

## Privacy

- Audio is sent to ElevenLabs for transcription (not stored)
- Transcribed text is processed by Firebase Gemini for form extraction
- No data is stored on external servers beyond processing
- Web Speech API fallback works entirely offline

## License

MIT
