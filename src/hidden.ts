// "숨은 메뉴" — VoiceStudio 0.5.8 backend routes with no literal reference in the
// desktop renderer bundle (REA + OpenAPI diff, 70 operations). Only the read-only
// or non-destructive subset is reachable through the magazine relay.

export type HiddenKind = 'get' | 'job' | 'form' | 'direction' | 'ratefit';

export interface HiddenFeature {
  id: string; title: string; path: string; kind: HiddenKind; desc: string;
  /** Path suffixes for job-id exports, e.g. /dub/srt/{job}. */
  variants?: { label: string; path: string; download?: boolean }[];
  fileField?: string;
}

export interface HiddenSection { id: string; kicker: string; title: string; lede: string; items: HiddenFeature[]; }

export const HIDDEN_SECTIONS: HiddenSection[] = [
  {
    id: 'direct', kicker: 'DIRECTOR’S CUT', title: '연출 도구',
    lede: '데스크톱 앱 화면에는 없는 연출 분석·길이 맞춤 도구입니다. 감정 스튜디오에서도 같은 기능을 씁니다.',
    items: [
      { id: 'direction', title: '연출 문장 분석', path: '/tools/direction', kind: 'direction', desc: '“whisper it, then let the excitement build” 같은 영어 연출 지시를 감정·에너지·속도·거리감·격식 토큰으로 나눕니다.' },
      { id: 'ratefit', title: '길이 맞춤 계산', path: '/tools/rate-fit', kind: 'ratefit', desc: '대사가 주어진 초 안에 들어가도록 필요한 속도를 계산합니다. 더빙 싱크용입니다.' },
      { id: 'effects', title: '효과 프리셋 목록', path: '/engines/effects/presets', kind: 'get', desc: 'Broadcast, Cinematic, Podcast, Warm 같은 마스터링 체인 목록입니다.' },
    ],
  },
  {
    id: 'export', kicker: 'DELIVERY', title: '자막·스템 내보내기',
    lede: '더빙 작업 ID 하나로 자막 세 가지 형식, 화자별 트랙, 구간 ZIP, MP3를 바로 받습니다.',
    items: [
      { id: 'dubhist', title: '더빙 작업 목록', path: '/dub/history', kind: 'get', desc: '작업 ID를 확인합니다.' },
      {
        id: 'dubexport', title: '더빙 결과 받기', path: '/dub', kind: 'job', desc: '작업 ID를 넣고 형식을 고릅니다.',
        variants: [
          { label: 'SRT', path: '/dub/srt', download: true }, { label: 'VTT', path: '/dub/vtt', download: true },
          { label: 'ASS', path: '/dub/ass', download: true }, { label: '스템 ZIP', path: '/dub/export-stems', download: true },
          { label: '구간 ZIP', path: '/dub/export-segments', download: true }, { label: 'MP3', path: '/dub/download-mp3', download: true },
          { label: '트랙 정보', path: '/dub/tracks' }, { label: '구간 텍스트', path: '/dub/segments-text' },
        ],
      },
    ],
  },
  {
    id: 'openai', kicker: 'DEVELOPERS', title: 'OpenAI 호환 API',
    lede: '다른 앱이 OpenAI 음성 API 형식으로 이 엔진을 부를 수 있습니다. 모델·음성 목록과 지원 범위를 확인합니다.',
    items: [
      { id: 'v1models', title: '/v1/models', path: '/v1/models', kind: 'get', desc: '노출되는 모델 ID 목록' },
      { id: 'v1voices', title: '/v1/audio/voices', path: '/v1/audio/voices', kind: 'get', desc: '등록 음성이 OpenAI voice 이름으로 보이는 방식' },
      { id: 'v1caps', title: '/v1/audio/capabilities', path: '/v1/audio/capabilities', kind: 'get', desc: '형식·스트리밍·언어 지원 범위' },
      { id: 'wellknown', title: '/.well-known/voicestudio-speech', path: '/.well-known/voicestudio-speech', kind: 'get', desc: '자동 탐색용 엔진 설명' },
    ],
  },
  {
    id: 'market', kicker: 'VOICE MARKET', title: '보이스 마켓·검사',
    lede: '음성 프로필을 .ovsvoice 팩으로 꺼내고, 파일의 워터마크와 페르소나 정보를 검사합니다.',
    items: [
      { id: 'mbrowse', title: '마켓 둘러보기', path: '/marketplace/browse', kind: 'get', desc: '로컬 마켓 폴더에 있는 팩 목록' },
      { id: 'community', title: '커뮤니티 소스', path: '/community/sources', kind: 'get', desc: '공유 갤러리 소스 정보' },
      { id: 'gallerycat', title: '갤러리 분류', path: '/gallery/categories', kind: 'get', desc: '갤러리 분류 목록' },
      { id: 'watermark', title: '워터마크 검사', path: '/watermark/detect', kind: 'form', fileField: 'file', desc: '오디오 파일에 생성 워터마크가 있는지 확인합니다.' },
      { id: 'persona', title: '페르소나 파일 검사', path: '/personas/inspect', kind: 'form', fileField: 'file', desc: '.ovsvoice 같은 팩 파일의 메타데이터를 미리 봅니다.' },
    ],
  },
  {
    id: 'diag', kicker: 'BACKSTAGE', title: '진단',
    lede: '설정 화면에 노출되지 않은 엔진 상태입니다.',
    items: [
      { id: 'errors', title: '최근 오류', path: '/system/errors/recent', kind: 'get', desc: '엔진이 기록한 최근 오류' },
      { id: 'quarantine', title: '격리 상태', path: '/system/quarantine-status', kind: 'get', desc: 'macOS 다운로드 격리 속성 점검' },
      { id: 'asr', title: '받아쓰기 엔진', path: '/system/asr-backends', kind: 'get', desc: '설치된 ASR 백엔드' },
      { id: 'tooleffects', title: '효과 체인 원본', path: '/tools/effects', kind: 'get', desc: '효과별 세부 파라미터' },
    ],
  },
];

export const HIDDEN_TOTAL_FOUND = 70;
