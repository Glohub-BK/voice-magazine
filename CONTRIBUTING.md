# Contributing

Thanks for helping voices feel something.

```bash
npm ci
npm run dev        # http://127.0.0.1:5181 (needs a VoiceStudio-compatible engine on :3900, or use demo mode)
npm test           # unit tests (node:test via tsx)
npm run build
```

- Keep the emotion contract in `src/emotion.ts → planEmotion` in sync with the engine; add a test for any new rule.
- New engine routes must be added to the relay allow-list in `server/engine-proxy.mjs` — destructive routes (DELETE/PUT, profile edits, history clearing) stay out.
- UI strings live in `src/i18n.tsx` (Korean and English). Please add both.
- Never commit voice recordings, model weights, `public/pins.json` or personal profile IDs.
- By contributing you agree your contribution is licensed under AGPL-3.0-only.
