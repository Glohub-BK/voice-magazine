<p align="center">
  <img src="docs/media/banner.png" alt="Voice Magazine — give your local AI voices a face" width="100%" />
</p>

<p align="center">
  <b>An emotion-first studio for local voice cloning.</b><br/>
  8-axis emotion mixer · 13 reaction tags · role-play scene board · 100% on your machine
</p>

<p align="center">
  <a href="https://glohub-bk.github.io/voice-magazine/?lang=en"><b>▶ Live demo</b></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#한국어">한국어</a> ·
  <a href="LICENSE">AGPL-3.0</a>
</p>

---

Local voice cloning has become very good at sounding like someone. What it still does badly is sounding like someone *feeling something*. The engines can do it: IndexTTS2 takes an 8-dimensional emotion vector, OmniVoice understands `[laughter]` and `[sigh]`, and CosyVoice follows written stage directions. But those controls are spread across different screens and engines, with different rules for each.

**Voice Magazine puts them in one place.** You write a line, and it detects the language, sends the line to the most expressive engine you have installed, and shows you which emotion controls that engine will actually apply.

![Emotion Studio](docs/media/studio.png)

## Features

| | |
|---|---|
| 🎚️ **8-axis emotion mixer** | Joy, anger, sadness, fear, disgust, melancholy, surprise and calm, with one master intensity and 8 mood presets (Giddy, Furious, Heartbroken…). Drives IndexTTS2’s `emo_vector`. |
| 🧭 **Auto engine routing** | English, Japanese, Chinese, Spanish and Arabic lines go to IndexTTS2 (graded emotion). Everything else goes to your active engine with reaction tags. You can always override it. |
| 😮 **Reaction tags** | 13 native OmniVoice tags (`[laughter]`, `[sigh]`, `[surprise-wa]`…), inserted at the cursor. Tags the current engine won’t read are flagged before you render. |
| 🎭 **Role-play board** | Give each character a voice and a mood, stack the lines, record the whole scene, play it back and export one WAV. Moods turn into vectors or tags depending on the engine. |
| ✅ **What will actually apply** | A coverage panel shows which controls the chosen engine honours, so a slider never silently does nothing. |
| ⏱️ **Honest ETA** | Learns your machine’s real-time factor per engine and shows elapsed and estimated time during long CPU renders. |
| 🗝️ **Hidden menu** | Of VoiceStudio 0.5.8’s 320 API routes, 70 never appear in its UI. The safe ones are exposed here: SRT/VTT/ASS subtitles, stems, an OpenAI-compatible `/v1`, watermark detection, persona inspection and diagnostics. |
| 📋 **Copy as curl** | Turns any setup into a ready-to-run `curl` against your engine, for bots and scripts. |
| 🌗 **Made for humans** | Editorial layout, light and dark themes, Korean and English, a phone-width layout with bottom tabs, `⌘/Ctrl + Enter` to render, and a demo mode that works with no engine at all. |

<p align="center">
  <img src="docs/media/scene.png" width="64%" alt="Role-play board" />
  <img src="docs/media/mobile.png" width="22%" alt="Phone layout" />
</p>

## Quick start

1. **Install the engine.** [VoiceStudio](https://github.com/debpalash/VoiceStudio) is free and AGPL-3.0. Run it once so the local API is up at `http://127.0.0.1:3900`.
2. **Optional: unlock the 8-axis mixer.** In VoiceStudio, go to *Settings → Models → IndexTTS2 → Install* (about 9 GB).
3. **Run Voice Magazine:**

```bash
git clone https://github.com/Glohub-BK/voice-magazine.git
cd voice-magazine
npm ci
npm run build && npm start      # → http://127.0.0.1:5181
```

There's no engine on this computer? `npm run dev` and click **Explore without an engine**, or open the [live demo](https://glohub-bk.github.io/voice-magazine/?lang=en).

### Keep big models off your system drive

On a Mac with a small internal disk, link the engine and model folders to an external drive **before** installing IndexTTS2. VoiceStudio's installer then keeps the virtualenv, uv cache and Python on the same volume:

```bash
mkdir -p /Volumes/External/voicestudio/engines
ln -s /Volumes/External/voicestudio/engines "$HOME/Library/Application Support/OmniVoice/engines"
# Hugging Face weights
mkdir -p /Volumes/External/huggingface-hub && ln -s /Volumes/External/huggingface-hub ~/.cache/huggingface/hub
```

### Pin your favourite voices

Copy `public/pins.example.json` to `public/pins.json` (git-ignored) and list profile IDs from your engine:

```json
[{ "id": "a1b2c3d4", "role": "Narrator · documentary", "note": "warm, low" }]
```

## Engine matrix

| Engine | Reaction tags | Written direction | 8-axis vector + intensity | Languages for emotion | Apple Silicon |
|---|---|---|---|---|---|
| OmniVoice (default) | 13 | – | – | 600+ (tags) | MPS · ~4× real time |
| IndexTTS 2.5 | – | text emotion + α | ✅ | zh · en · ja · es · ar | CPU fallback · ~40× real time |
| CosyVoice 3 / VoxCPM2 | 2 / – | ✅ | – | engine-dependent | – |

Real-time factors were measured on an M-series Mac on 2026-11-27. The app learns yours as you render.

## How it works

```
Browser ──► Voice Magazine relay (127.0.0.1:5181) ──► VoiceStudio engine (127.0.0.1:3900)
              • loopback Host only (blocks DNS rebinding)
              • same-origin only, strips Origin/Referer/Cookie
              • allow-list of routes; no DELETE/PUT, no profile edits, no history wipe
```

The engine rejects unknown browser origins on purpose. Instead of loosening that, a tiny relay (`server/engine-proxy.mjs`) forwards an explicit allow-list. The emotion contract mirrors the engine exactly: a vector and a text description are mutually exclusive, and `emo_alpha` only applies to text. See `src/emotion.ts → planEmotion`.

### Reverse-engineered with REA

The feature map comes from analysing the shipped VoiceStudio 0.5.8 app with [REA](https://github.com/morluto/rea). Its static application graph was compared with the engine's live OpenAPI, which turned up 70 routes and several emotion controls that no screen uses. No VoiceStudio source was copied: Voice Magazine is an independent client of its public HTTP API.

## Roadmap

- [ ] Per-line emotion timeline inside a single long take
- [ ] Emotion reference audio (`emo_audio`): "say it like this clip"
- [ ] Character cards for the RP board (avatar + default voice + default mood)
- [ ] Batch render from CSV / SillyTavern export
- [ ] PWA install and offline shell

Ideas and PRs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Responsible use

Only clone your own voice, or voices you have explicit permission to use. Voice Magazine ships **no voices and no model weights**. Model licences apply as published: OmniVoice weights are CC-BY-NC, and IndexTTS2 is under the bilibili Model Use License. Both default to non-commercial use in this setup.

## License

Voice Magazine is free software under the **GNU AGPL-3.0-only**. If you modify it and offer it to others, including over a network, you must publish your full source under the same licence. It is not affiliated with VoiceStudio or any model author. The mascot and illustrations are © ITbaeng9. UI type is [Pretendard](https://github.com/orioncactus/pretendard) (SIL OFL 1.1), bundled locally, so no font CDN is contacted.

---

## 한국어

**Voice Magazine은 내 컴퓨터의 음성 복제 엔진에 감정을 입히는 무료 오픈소스 스튜디오입니다.**

- **8축 감정 믹서:** 기쁨·분노·슬픔·두려움·혐오·우울·놀람·평온을 섞고, 전체 세기 하나와 무드 프리셋 8종으로 조절합니다(IndexTTS2).
- **자동 엔진 연결:** 영어·일본어·중국어·스페인어·아랍어 대사는 IndexTTS2로, 한국어 대사는 OmniVoice로 보내 반응 태그 13종과 연출을 씁니다.
- **RP 대사 보드:** 캐릭터마다 목소리와 감정을 정해 장면 전체를 녹음하고, WAV 한 개로 이어 받습니다.
- **반영 범위 표시:** 고른 엔진이 실제로 적용하는 설정만 초록색으로 표시합니다.
- **숨은 메뉴:** VoiceStudio 화면에는 없는 API 70개 중 안전한 기능을 엽니다. 자막·스템, OpenAI 호환 API, 워터마크 검사 등입니다.
- **사용 환경:** 한/영 전환, 라이트/다크 테마, 휴대폰 화면, 엔진 없이 둘러보는 데모 모드를 지원합니다.

### 시작하기

1. [VoiceStudio](https://github.com/debpalash/VoiceStudio)(무료)를 설치하고 실행합니다.
2. 8축 감정을 쓰려면 VoiceStudio의 *설정 → 모델*에서 IndexTTS2를 설치합니다(약 9GB). 내장 디스크가 작으면 위의 *Keep big models off your system drive*처럼 외장 드라이브로 먼저 연결하세요.
3. 아래 명령을 실행한 뒤 `http://127.0.0.1:5181`을 엽니다.

```bash
npm ci && npm run build && npm start
```

> 한국어 대사는 현재 IndexTTS 2.5가 지원하지 않습니다. 그래서 OmniVoice 반응 태그와 연출로 표현합니다. 영어·일본어 등 지원 언어 대사에서는 8축 믹서가 자동으로 켜집니다.

본인 목소리나 허락받은 목소리만 복제하세요. 이 저장소에는 음성 파일과 모델 가중치가 들어 있지 않습니다.
