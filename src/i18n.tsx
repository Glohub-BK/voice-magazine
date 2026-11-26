import { createContext, useContext, type ReactNode } from 'react';

export type Locale = 'ko' | 'en';

const ko = {
  'nav.cover': '커버', 'nav.studio': '감정 스튜디오', 'nav.scene': 'RP 대사 보드', 'nav.shelf': '음성 서가', 'nav.hidden': '숨은 메뉴', 'nav.archive': '발행 기록',
  'nav.studio.short': '감정', 'nav.scene.short': '대사', 'nav.shelf.short': '서가', 'nav.hidden.short': '숨은', 'nav.archive.short': '기록',
  'led.checking': '엔진 확인 중', 'led.off': '엔진 없음 · 다시 시도', 'led.demo': '데모 모드',
  'cover.kicker': '창간호 특집 · EMOTION ISSUE', 'cover.title1': '목소리에', 'cover.title2': '표정을 입히는 법',
  'cover.lede': '내 컴퓨터에서 도는 음성 복제 엔진에 감정을 더하는 무료 스튜디오입니다. 8축 감정 믹서, 반응 태그 13종, 여러 캐릭터가 주고받는 RP 대사 보드를 지원합니다. 음성은 클라우드로 보내지 않습니다.',
  'cover.cta.studio': '감정 스튜디오 열기', 'cover.cta.scene': 'RP 대사 보드', 'cover.cta.demo': '엔진 없이 둘러보기',
  'stat.voices': '등록 음성', 'stat.tags': '반응 태그', 'stat.engines': '사용 가능 엔진', 'stat.hidden': '숨은 API',
  'cover.pins': '고정 음성', 'cover.pins.empty': '`public/pins.json`에 자주 쓰는 음성 ID를 넣으면 여기에 고정됩니다.',
  'cover.how': '3단계로 시작', 'cover.step1': 'VoiceStudio(무료·AGPL)를 설치하고 실행합니다.', 'cover.step2': '`npm start`로 Voice Magazine을 엽니다.', 'cover.step3': '목소리를 고르고 감정을 섞어 발행합니다.',
  'cover.vs': 'VoiceStudio와 무엇이 다른가요?',
  'studio.kicker': '01 · EMOTION STUDIO', 'studio.title': '감정 스튜디오',
  'studio.lede': '대사의 언어를 감지해 가장 표현력 있는 엔진으로 자동 연결합니다. 영어·일본어·중국어 대사는 8축 감정 믹서를, 한국어 대사는 반응 태그와 연출을 사용합니다.',
  'studio.voice': '목소리', 'studio.search': '음성 검색', 'studio.script': '대사', 'studio.tags': '반응 태그', 'studio.tags.hint': '커서 위치에 들어갑니다',
  'studio.mixer': '감정 믹서', 'studio.mixer.sub': '8축 · IndexTTS2', 'studio.intensity': '전체 세기', 'studio.moods': '무드 프리셋', 'studio.reset': '초기화',
  'studio.direction': '연출', 'studio.recipes': '감정 레시피', 'studio.speed': '속도', 'studio.master': '마스터링', 'studio.seed': '시드', 'studio.random': '무작위',
  'studio.go': '이 목소리로 발행', 'studio.busy': '녹음 중…', 'studio.cancel': '취소', 'studio.takes': '이번 세션 테이크', 'studio.save': 'WAV 저장', 'studio.copyCurl': 'curl 복사', 'studio.copied': '복사됨',
  'studio.route': '자동 엔진', 'studio.manual': '직접 선택', 'studio.coverage': '반영 범위',
  'studio.locked.lang': '이 엔진의 감정 믹서는 {langs} 대사에서 작동합니다.', 'studio.locked.engine': 'IndexTTS2를 설치하면 열립니다 (VoiceStudio → 모델).',
  'studio.slow': 'IndexTTS2는 Apple Silicon에서 CPU로 실행되어 한 문장에 수십 초가 걸릴 수 있습니다.',
  'scene.kicker': '02 · ROLE-PLAY BOARD', 'scene.title': 'RP 대사 보드', 'scene.lede': '캐릭터마다 목소리와 감정을 정해 대사를 쌓고, 한 번에 녹음해 장면 하나로 이어 듣습니다.',
  'scene.add': '대사 추가', 'scene.renderAll': '장면 전체 녹음', 'scene.play': '장면 재생', 'scene.export': '장면 WAV 저장', 'scene.line': '대사', 'scene.mood': '감정', 'scene.none': '기본', 'scene.remove': '삭제', 'scene.gap': '대사 간격',
  'shelf.kicker': '03 · VOICE SHELF', 'shelf.title': '음성 서가', 'shelf.lede': '로컬 엔진에 등록된 음성을 출처와 분류별로 보고, 참조 녹음을 들은 뒤 바로 가져갑니다.',
  'shelf.all': '전체', 'shelf.allSections': '모든 분류', 'shelf.listen': '참조 듣기', 'shelf.use': '이 목소리로 쓰기', 'shelf.pack': '.ovsvoice 팩', 'shelf.search': '이름 · 문장 · ID 검색',
  'hidden.kicker': '04 · HIDDEN MENU', 'hidden.title': '숨은 메뉴', 'hidden.lede': 'VoiceStudio 0.5.8의 API 320개 중 데스크톱 화면이 부르지 않는 70개를 REA로 찾았습니다. 읽기와 내려받기 기능만 열었습니다.',
  'hidden.open': '열어보기',
  'archive.kicker': '05 · ARCHIVE', 'archive.title': '발행 기록', 'archive.lede': '엔진에 저장된 생성 이력입니다. 여기서는 지우지 않습니다.', 'archive.listen': '듣기', 'archive.more': '더 보기', 'archive.empty': '아직 기록이 없습니다.',
  'demo.banner': '데모 모드입니다. 화면은 모두 둘러볼 수 있고, 실제 녹음은 VoiceStudio를 설치한 컴퓨터에서 됩니다.', 'demo.install': '설치 안내',
  'down.title': '로컬 엔진에 연결할 수 없습니다', 'down.body': 'VoiceStudio를 실행한 뒤 다시 시도하세요. 기본 주소는 http://127.0.0.1:3900 입니다.',
  'colophon.1': 'Voice Magazine은 VoiceStudio(AGPL-3.0) 호환 로컬 엔진을 위한 무료 오픈소스 화면입니다. VoiceStudio와 제휴하지 않은 독립 프로젝트입니다.',
  'colophon.2': '모델 가중치는 각자의 라이선스를 따릅니다. OmniVoice(CC-BY-NC)와 IndexTTS2(bilibili) 모두 비상업적 이용이 기본입니다. 본인이나 허락받은 목소리만 복제하세요.',
};

type Key = keyof typeof ko;

const en: Record<Key, string> = {
  'nav.cover': 'Cover', 'nav.studio': 'Emotion Studio', 'nav.scene': 'RP Board', 'nav.shelf': 'Voice Shelf', 'nav.hidden': 'Hidden Menu', 'nav.archive': 'Archive',
  'nav.studio.short': 'Emotion', 'nav.scene.short': 'Scene', 'nav.shelf.short': 'Voices', 'nav.hidden.short': 'Hidden', 'nav.archive.short': 'Archive',
  'led.checking': 'Checking engine', 'led.off': 'No engine · retry', 'led.demo': 'Demo mode',
  'cover.kicker': 'Issue 01 · THE EMOTION ISSUE', 'cover.title1': 'Give your voices', 'cover.title2': 'a face.',
  'cover.lede': 'A free studio that adds emotion to the voice-cloning engine running on your own machine: an 8-axis emotion mixer, 13 reaction tags, and a role-play board where characters talk to each other. Nothing leaves your computer.',
  'cover.cta.studio': 'Open Emotion Studio', 'cover.cta.scene': 'Role-play Board', 'cover.cta.demo': 'Explore without an engine',
  'stat.voices': 'Voices', 'stat.tags': 'Reaction tags', 'stat.engines': 'Engines ready', 'stat.hidden': 'Hidden APIs',
  'cover.pins': 'Pinned voices', 'cover.pins.empty': 'Put your favourite profile IDs in `public/pins.json` to pin them here.',
  'cover.how': 'Start in 3 steps', 'cover.step1': 'Install and run VoiceStudio (free, AGPL).', 'cover.step2': 'Open Voice Magazine with `npm start`.', 'cover.step3': 'Pick a voice, mix an emotion, publish.',
  'cover.vs': 'How is this different from VoiceStudio?',
  'studio.kicker': '01 · EMOTION STUDIO', 'studio.title': 'Emotion Studio',
  'studio.lede': 'Detects the language of your line and routes it to the most expressive engine. English, Japanese and Chinese lines get the 8-axis emotion mixer; other languages use reaction tags and direction.',
  'studio.voice': 'Voice', 'studio.search': 'Search voices', 'studio.script': 'Line', 'studio.tags': 'Reaction tags', 'studio.tags.hint': 'Inserted at the cursor',
  'studio.mixer': 'Emotion mixer', 'studio.mixer.sub': '8 axes · IndexTTS2', 'studio.intensity': 'Intensity', 'studio.moods': 'Mood presets', 'studio.reset': 'Reset',
  'studio.direction': 'Direction', 'studio.recipes': 'Emotion recipes', 'studio.speed': 'Speed', 'studio.master': 'Mastering', 'studio.seed': 'Seed', 'studio.random': 'random',
  'studio.go': 'Publish in this voice', 'studio.busy': 'Recording…', 'studio.cancel': 'Cancel', 'studio.takes': 'Takes this session', 'studio.save': 'Save WAV', 'studio.copyCurl': 'Copy curl', 'studio.copied': 'Copied',
  'studio.route': 'Auto engine', 'studio.manual': 'Manual', 'studio.coverage': 'What this engine applies',
  'studio.locked.lang': 'This engine’s mixer works on {langs} lines.', 'studio.locked.engine': 'Install IndexTTS2 to unlock (VoiceStudio → Models).',
  'studio.slow': 'On Apple Silicon IndexTTS2 runs on the CPU; a sentence can take tens of seconds.',
  'scene.kicker': '02 · ROLE-PLAY BOARD', 'scene.title': 'Role-play Board', 'scene.lede': 'Give every character a voice and a mood, stack the lines, record them in one go and hear the scene stitched together.',
  'scene.add': 'Add line', 'scene.renderAll': 'Record whole scene', 'scene.play': 'Play scene', 'scene.export': 'Save scene WAV', 'scene.line': 'Line', 'scene.mood': 'Mood', 'scene.none': 'Neutral', 'scene.remove': 'Remove', 'scene.gap': 'Gap',
  'shelf.kicker': '03 · VOICE SHELF', 'shelf.title': 'Voice Shelf', 'shelf.lede': 'Browse the voices registered in your local engine by source and section, listen to the reference, and take one to the studio.',
  'shelf.all': 'All', 'shelf.allSections': 'All sections', 'shelf.listen': 'Listen', 'shelf.use': 'Use this voice', 'shelf.pack': '.ovsvoice pack', 'shelf.search': 'Search name · line · ID',
  'hidden.kicker': '04 · HIDDEN MENU', 'hidden.title': 'Hidden Menu', 'hidden.lede': 'Out of VoiceStudio 0.5.8’s 320 API routes, REA found 70 that the desktop UI never calls. The read-only and download ones are open here.',
  'hidden.open': 'Open',
  'archive.kicker': '05 · ARCHIVE', 'archive.title': 'Archive', 'archive.lede': 'Generation history stored by your engine. Nothing is deleted from here.', 'archive.listen': 'Listen', 'archive.more': 'More', 'archive.empty': 'Nothing here yet.',
  'demo.banner': 'Demo mode: every screen works, but recording requires VoiceStudio running on your computer.', 'demo.install': 'Setup guide',
  'down.title': 'Can’t reach your local engine', 'down.body': 'Start VoiceStudio and try again. The default address is http://127.0.0.1:3900.',
  'colophon.1': 'Voice Magazine is a free, open-source front-end for VoiceStudio-compatible local engines (AGPL-3.0). It is an independent project, not affiliated with VoiceStudio.',
  'colophon.2': 'Model weights keep their own licences; OmniVoice (CC-BY-NC) and IndexTTS2 (bilibili) default to non-commercial use. Only clone your own voice or voices you have permission to use.',
};

export const DICT: Record<Locale, Record<Key, string>> = { ko, en };
export type TKey = Key;

const Ctx = createContext<Locale>('ko');
export const LocaleProvider = ({ locale, children }: { locale: Locale; children: ReactNode }) => <Ctx.Provider value={locale}>{children}</Ctx.Provider>;

export function useT() {
  const locale = useContext(Ctx);
  return (key: Key, vars?: Record<string, string>) => {
    let s = DICT[locale][key] ?? DICT.ko[key];
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };
}
export const useLocale = () => useContext(Ctx);

export function initialLocale(): Locale {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ko' || q === 'en') return q;
  try {
    const saved = localStorage.getItem('voice-magazine.locale');
    if (saved === 'ko' || saved === 'en') return saved;
  } catch { /* ignore */ }
  return navigator.language?.startsWith('ko') ? 'ko' : 'en';
}
