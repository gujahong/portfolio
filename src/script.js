const PLACE_NAME = '흰 식탁보';
function ieyo(word) {
  const c = word.charCodeAt(word.length - 1);
  const hasFinal = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  return hasFinal ? '이에요' : '예요';
}
export const OPENING = {
  hello: '어, 손님이다!',
  engine: '어서 와요. 여긴 아직 아무것도 없어요. 막 켠 게임 엔진이거든요.',
  ask: '그래도 한 잔은 드려야죠. 술? 커피? 뭐가 좋으세요?',
  drinks: [
    { key: 'beer', label: '술' },
    { key: 'coffee', label: '커피' },
  ],
  serve: {
    coffee: '커피 좋죠. 여기요, 따뜻한 커피 한 잔.',
    beer: '좋아요, 오늘은 한잔해요. 여기요, 시원한 맥주 한 잔.',
  },
  call: {
    coffee: '근데 가게가 좀 휑하죠? 챗GPT, 근사한 식당 하나 부탁해!',
    beer: '근데 가게가 좀 휑하죠? 챗GPT, 근사한 식당 하나 부탁해!',
  },
  paint: '모양은 다 나왔네요. 챗GPT, 이제 색 입혀 줘!',
  placeName: PLACE_NAME,
  done: () => '짜잔. 방금 챗GPT가 그린 우리 식당이에요.',
  whoWeAre: '오늘 셰프는 둘이에요. 저 클로드는 말이랑 코드를, 챗GPT는 그림을 맡아요.',
  since: '우리 둘은 7월부터 {OWNER} 님이랑 게임을 만들어 왔어요. 오늘은 그 이야기를 코스로 내 드릴게요.',
  order: '오늘 코스는 접시 넷에 디저트 하나예요. 접시마다 이야기를 들려드릴게요.',
  orderButton: [{ key: 'menu', label: '코스로 주세요' }],
};
export const ABOUT = {
  lines: [
    { who: 'codex', text: '메뉴를 정하고 맛을 보는 분은 따로 있어요. 별로면 엎으라고도 하세요.' },
    { who: 'clawd', text: '바로 {OWNER} 님이에요. 뮤지컬을 전공했지만, 게임을 정말 좋아하는 사람이에요.' },
    { who: 'clawd', text: '저희랑 만난 지 넉 달 만에 로블록스 게임 네 개를 공개했어요. 손님도 4만 번 넘게 들렀죠.', board: { label: '로블록스 게임 4개 누적 방문', note: '12월 13일 기준' } },
    { who: 'clawd', text: '{OWNER} 님이 좋아하는 게임들을 소개해 드릴게요. 노래를 틀면 주방이 조금 바뀔 거예요.' },
  ],
  after: [
    { who: 'clawd', text: '깊게도 팠어요. 하스스톤은 전설, 쿠키런: 킹덤은 아레나 상위 0.1%, 가디언 테일즈는 아레나 약 250위였죠.' },
    { who: 'clawd', text: '스팀에서만 게임 184개를 약 4,300시간 했어요. 그러다 AI를 만나, 이제는 직접 만들어요.' },
  ],
  player: {
    hint: '▶ 재생을 누르면 시작해요',
    secretGame: '무슨 게임일까요?',
    secret: '어떤 노래일까요?',
    secretSub: '재생을 누르면 알려 드려요',
    again: '안 들리면 ▶ 한 번 더!',
    play: '▶ 재생',
    quiet: '노래 없이 보기',
    skip: '소개 건너뛰기',
  },
};
export const GAMES = [
  {
    key: 'command',
    title: '스타크래프트',
    lead: { who: 'clawd', text: '첫 번째 게임이에요. 어릴 때 이 게임으로 시작했어요.' },
    music: { embed: 'https://embed.music.apple.com/us/album/terran-one/1815478155?i=1815478457', loop: 'assets/music/loop_command.ogg' },
    lines: [
      { who: 'clawd', text: '조리 로봇 1호, 출동 준비 끝! 접시부터 나를게요.' },
      { who: 'codex', text: '소스 대포 장전 완료. 색칠할 곳만 찍어 주세요.', cue: 'paint' },
      { who: 'none', text: '소금이 부족합니다. 소금을 더 채취하십시오.', cue: 'short' },
      { who: 'none', text: '주방이 공격받고 있습니다!', cue: 'rush', play: {
        win: { who: 'clawd', text: '막았다! 손님, 지휘가 보통이 아니신데요?' },
        lose: { who: 'clawd', text: '괜찮아요! 저 벌레떼, 원래 엄청 빨라요.' } } },
    ],
  },
  {
    key: 'slash',
    title: '페르소나',
    lead: { who: 'clawd', text: '다음 게임이에요. 빈틈을 찾아내는 순간이 정말 짜릿하죠.' },
    music: { embed: 'https://embed.music.apple.com/us/album/last-surprise/1226945984?i=1226946007', loop: 'assets/music/loop_slash.ogg' },
    lines: [
      { who: 'clawd', text: '빈틈 발견! 손님, 지금 배고프시죠?' },
      { who: 'codex', text: '그 배고픔, 저희 밥도둑단이 훔쳐 갈게요!', cue: 'weak', wait: true, skill: '갓 지은 밥', tag: '약점!', hit: '9999', big: '한 입 더!' },
      { who: 'clawd', text: '한 그릇 뚝딱! 배고픔은 저희가 잘 가져갑니다.', cue: 'allout', wait: true, big: ['잘', '먹었습니다!'] },
    ],
  },
  {
    key: 'bones',
    title: '언더테일',
    lead: { who: 'clawd', text: '이번 게임은요… 잠깐 불 좀 끌게요.' },
    music: { embed: 'https://embed.music.apple.com/us/album/megalovania/6813342945?i=6813343186', loop: 'assets/music/loop_bones.ogg' },
    lines: [
      { who: 'bones', text: '* 불이 꺼졌어요. 뼈만 남은 셰프가 나타났어요!' },
      { who: 'bones', text: '배고픈 손님은 그냥 못 보내 드려요.', cue: 'flame' },
      { who: 'bones', text: '디저트까지 다 드셔야 문이 열려요.', cue: 'bones' },
      { who: 'bones', text: '* 이번에는 손님 차례예요!', cue: 'turn', play: {
        win: { who: 'bones', text: '* 이겼어요! 경험치는 0점이지만, 배는 불러요.' },
        lose: { who: 'bones', text: '* 괜찮아요. 디저트는 안 도망가요.' } } },
    ],
  },
  {
    key: 'tavern',
    title: '하스스톤',
    lead: { who: 'clawd', text: '그다음은 전설 등급까지 올라갔던 게임이에요.' },
    music: { embed: 'https://embed.music.apple.com/us/album/pull-up-a-chair-main-title/1810458724?i=1810458739', loop: 'assets/music/loop_tavern.ogg' },
    lines: [
      { who: 'codex', text: '제 턴은 끝! 클로드, 막을 카드 있어요?', cue: 'rival', wait: true },
      { who: 'clawd', text: '있죠. 마나 열\u00a0개, 전부 쓸게요!', cue: 'fire', wait: true, play: {} },
      { who: 'clawd', text: '전설 카드, {OWNER} 님 등장!', cue: 'card', wait: true },
      { who: 'codex', text: '…어? 저도 이쪽 편이네요?', cue: 'call', wait: true },
    ],
    card: { tips: [['전투의 함성', '하수인을 낼 때 발동하는 능력입니다.'], ['184 / 4300', '스팀에서 해 본 게임 184개, 게임한 시간 약 4,300시간입니다.']] },
  },
  {
    key: 'parade',
    title: '트릭컬 리바이브',
    lead: { who: 'clawd', text: '마지막 게임이에요. 이건… 말로는 설명이 안 돼요.' },
    music: { file: 'assets/music/parade_main.mp3', youtube: 'LDneCWb93Xw', loop: 'assets/music/loop_parade.ogg' },
    lines: [
      { who: 'clawd', text: '잠깐, 잠깐만요! 주방이 왜 이래요!', cue: 'wave', wait: true },
      { who: 'codex', text: '제가 그린 음식 요정들이 다 튀어나왔어요!', cue: 'wave2' },
      { who: 'clawd', text: '…이런 정신없는 맛까지, 다 좋아하는 분이에요.', cue: 'flat' },
    ],
  },
];
export const CHEFS = { clawd: '클로드', codex: '챗GPT' };
export const COURSE_UI = {
  labels: { what: '어떤 것', strength: '강점', story: '있었던 일', people: '몇 명이 즐겼나' },
  boardTitle: '오늘의 코스',
  next: '다음 접시',
  toDessert: '디저트 주세요',
};
export const COURSE = [
  {
    key: 'glossary',
    no: '코스 1',
    name: '게임 용어 백과사전',
    sub: '만들 때 꺼내 쓰는 도구 · 2026년 12월부터 사용',
    icon: 'assets/icons/web/glossary.webp',
    intro: [
      { who: 'clawd', text: '첫 번째 접시예요. 요리보다 먼저, 주방 비밀부터 보여 드릴게요.' },
    ],
    card: {
      what: '게임 용어 879개를 모은 백과사전. AI가 바로 찾아 쓰는 MCP 서버이기도 해요',
      strength: '이름 · 뜻 · 기준 숫자 · 만드는 법 · 출처를 한곳에. 실험실에서 직접 만져 볼 수 있음',
      story: [
        '모아만 두면 안 꺼내 씀 → AI가 바로 찾게 MCP 서버로 연결',
        '참고 코드를 로블록스 · Godot · Unity 세 엔진에서 같은 숫자로',
      ],
    },
    talk: [
      { who: 'clawd', text: '이건 게임을 만들 때 쓰는 양념통이에요. 게임 용어 879개를 모은 백과사전이죠.', slot: 'what' },
      { who: 'clawd', text: '{OWNER} 님은 게임 전공이 아니라서 개발자들의 말부터 몰랐어요. 그래서 이름, 뜻, 기준 숫자, 만드는 법, 출처를 같이 모았어요.', slot: 'strength' },
      { who: 'clawd', text: '그런데 모아만 두면 정작 만들 때 안 꺼내 써요. 그래서 AI가 바로 찾아볼 수 있게 MCP 서버로 만들어 Claude Code에 붙였어요.' },
      { who: 'clawd', text: '이제 「손맛이 없어」라고 말하면, AI가 히트스톱 같은 기법을 찾아 기준 숫자와 참고 코드를 읽고 게임에 넣어요.', slot: 'story1' },
      { who: 'codex', text: '참고 코드는 로블록스, Godot, Unity 세 엔진이 같은 숫자로 움직이게 맞췄어요.', slot: 'story2' },
    ],
    try: {
      who: 'clawd',
      prompt: '직접 체험해 보시겠어요?',
      button: '▶ 체험하기',
      skip: '다음에 할게요',
      back: '← 식당으로 돌아가기',
      title: '스위치를 하나씩 껐다 켜며 손맛을 비교해 보세요',
      page: 'assets/glossary/index.html',
      hash: '#lab-hit',
      after: { who: 'clawd', text: '그럼 이제 요리들을 내 드릴게요.' },
    },
  },
  {
    key: 'trampoline',
    no: '코스 2',
    name: '트램펄린 타워',
    en: 'Bounce Higher!',
    sub: '로블록스 · 점프 액션 · 2026년 10월 공개',
    icon: 'assets/icons/web/trampoline.webp',
    video: 'assets/videos/web/trampoline.mp4',
    poster: 'assets/videos/web/trampoline_poster.webp',
    intro: [
      { who: 'clawd', text: '두 번째 접시예요. 이번엔 가볍고 시원한 맛이에요.' },
    ],
    card: {
      what: '트램펄린을 밟고 튀어 올라, 길을 막는 막을 부수며 탑을 오르는 게임',
      strength: '누구나 아는 트램펄린으로 하늘까지 나는 체험. 과장된 움직임과 시원한 손맛',
      story: [
        'A/B 시험: 광장에서 시작 3.1분 vs 연습 탑에서 시작 6.4분',
        '시뮬레이션을 실제 기록에 맞춤: 10분 뒤 높이 차이 2배 → 2%',
      ],
      people: { count: 28068, unit: '번', label: '누적 방문', note: '12월 13일 기준' },
    },
    talk: [
      { who: 'clawd', text: '{OWNER} 님이 혼자 기획하고 AI와 만들어, 31일 만에 공개한 게임이에요. 트램펄린을 밟고 튀어 올라, 막을 부수며 탑을 올라요.', slot: 'what' },
      { who: 'clawd', text: '누구나 아는 트램펄린으로 하늘까지 나는 시원한 손맛이 강점이에요.', slot: 'strength' },
      { who: 'clawd', text: '공개해 보니 처음 온 손님이 금방 나갔어요. 그래서 들어오는 손님을 무작위로 둘로 나눴어요.' },
      { who: 'clawd', text: '한쪽은 컷신과 연습 탑을 먼저 보여 주고, 한쪽은 광장에서 바로 시작하는 방식을 썼죠.' },
      { who: 'clawd', text: '로블록스는 이용자 나이가 낮아요. 그래서 컷신을 보고 지나가는 걸 참을 수 있을지 확인했어요.' },
      { who: 'clawd', text: '광장 손님은 평균 3.1분, 연습 탑 손님은 6.4분 놀았어요. 그래서 이제 모두 연습 탑에서 시작해요.', slot: 'story1' },
      { who: 'codex', text: '난이도는 가상 플레이어를 돌리는 시뮬레이션으로 맞췄어요. 그런데 실제 손님 기록과 비교하니, 가상 플레이어가 두 배나 높이 올라갔어요.' },
      { who: 'codex', text: '가상 플레이어가 너무 잘했던 거예요. 보통 사람 실력으로 다시 맞추니, 10분 뒤 높이 차이가 2%로 줄었어요.', slot: 'story2' },
      { who: 'clawd', text: '손님을 더 부르려고 로블록스에 광고도 냈어요. 광고를 낼 때는 「플레이」와 「참여도」 중에서 목표를 골라야 해요.' },
      { who: 'clawd', text: '목표 하나에 약 74달러씩, 5일 동안 똑같이 써 보니 들어온 횟수가 「플레이」는 3,746번, 「참여도」는 183번이었어요. 그래서 「플레이」로 정했죠.' },
      { who: 'clawd', text: '지금까지 2만 8천 번 넘게 들러 주셨어요.', slot: 'people' },
    ],
    link: { label: '로블록스에서 열기', href: 'https://www.roblox.com/games/92994250473413' },
  },
  {
    key: 'herosquad',
    no: '코스 3',
    name: '용병 사냥단',
    en: 'Hero Squad Simulator',
    sub: '로블록스 · 수집형 RPG · 2026년 11월 공개',
    icon: 'assets/icons/web/herosquad.webp',
    intro: [
      { who: 'clawd', text: '세 번째 접시예요. 이 접시는 조금 특별해요.' },
    ],
    card: {
      what: '영웅을 뽑고 모아 키우며 조합을 짜는 로블록스 수집형 RPG',
      strength: '모바일 가챠를 잘 아는 기획. 모으기\u00a0·\u00a0키우기\u00a0·\u00a0조합\u00a0·\u00a0뽑기를 9일 만에',
      story: [
        '영웅 39명의 세기를 싸움 1만 판 시뮬레이션(4초)으로 맞춤',
        '공개 다음 날 새 손님 186명: 70%가 3분 안에 나감, 결제 0건',
      ],
      people: { count: 782, unit: '번', label: '누적 방문', note: '12월 13일 기준' },
    },
    talk: [
      { who: 'clawd', text: '{OWNER} 님은 모바일 가챠 게임을 좋아해요. 그 재미를 로블록스에서도 주고 싶었어요.', slot: 'what' },
      { who: 'clawd', text: '영웅을 모아 키우고, 조합을 짜고, 새 영웅을 뽑는 재미요. 9일 만에 공개했어요.', slot: 'strength' },
      { who: 'clawd', text: '뽑기와 돈, 저장은 전부 서버가 맡아요. 손님 컴퓨터에서 숫자를 바꿔도 소용없게요.' },
      { who: 'codex', text: '영웅 39명의 세기는 싸움 1만 판을 4초 만에 돌려 보는 도구로 맞췄어요.', slot: 'story1' },
      { who: 'clawd', text: '그런데 숫자가 차가웠어요. 새 손님 70%가 3분 안에 나가고, 결제는 0건이었죠.', slot: ['story2', 'people'] },
    ],
    link: { label: '로블록스에서 열기', href: 'https://www.roblox.com/games/71621247936744' },
    then: 'heroarmy',
    reopen: [
      { who: 'clawd', text: '로블록스 손님에게는 이 흐름이 낯설었어요. 새로 배우기엔 나이대도 어렸고요.' },
      { who: 'clawd', text: '그래서 {OWNER} 님은 기획을 엎었어요. 챗GPT, 다시 덮어 줘!', cue: 'cover' },
      { who: 'codex', text: '불 세게 올립니다!', cue: 'sizzle' },
      { who: 'clawd', text: '전에 했던 게임의 데이터와 모델링, 코드를 이용해서 빠르게 새 게임으로 만들었어요.' },
    ],
  },
  {
    key: 'heroarmy',
    no: '코스 3 · 다시',
    name: '용병 군대 키우기',
    en: 'Hero Army Simulator',
    sub: '로블록스 · 성장 시뮬레이터 · 2026년 11월 공개, 운영 중',
    icon: 'assets/icons/web/heroarmy.webp',
    video: 'assets/videos/web/heroarmy.mp4',
    poster: 'assets/videos/web/heroarmy_poster.webp',
    intro: [
      { who: 'clawd', text: '사흘 만에 다른 게임으로 탄생했어요.' },
      { who: 'codex', text: '다시, 엽니다!' },
    ],
    card: {
      what: '쓰러뜨린 영웅을 소환해 내 군대로 키우는 로블록스 게임',
      strength: '직관적인 규칙, 빠른 성장, 로블록스 다른 게임들의 익숙한 문법',
      story: [
        '튜토리얼을 단계마다 기록해 고침: 끝까지 간 사람 34% → 약 70%',
        '강화 단계를 튜토리얼에 넣음: 다음 지역 도달 24.5% → 33%',
        '최고일 때 평균 29분(상위 8%) · 결제 전환 1.5%(상위 7%)',
      ],
      people: { count: 10281, unit: '번', label: '누적 방문', note: '12월 13일 기준' },
    },
    talk: [
      { who: 'clawd', text: '규칙은 단순해요. 쓰러뜨린 영웅을 소환해서 내 군대로 키워요.', slot: 'what' },
      { who: 'clawd', text: '로블록스 손님이 이미 아는 문법을 가져왔어요. 다른 점은 하나, 나도 직접 싸워요.', slot: 'strength' },
      { who: 'clawd', text: '튜토리얼을 단계마다 기록해서, 손님이 어디서 나가는지 찾아 고쳤어요. 끝까지 가는 사람이 34%에서 약 70%로 늘었어요.', slot: 'story1' },
      { who: 'codex', text: '첫 지역에서 그만둔 81명을 보니, 76명이 훈련용 허수아비를 한 번도 강화하지 않았어요. 튜토리얼에 그 단계를 넣었죠.' },
      { who: 'codex', text: '그러자 허수아비를 쓰는 사람이 23%에서 57%로, 다음 지역에 가는 사람이 24.5%에서 33%로 늘었어요.', slot: 'story2' },
      { who: 'clawd', text: '가장 좋을 때는 평균 29분을 놀았어요. 3분 안에 나가던 앞 게임과 같은 재료로요.', slot: 'story3' },
      { who: 'codex', text: '지금도 운영 중이에요. 로블록스에서 바로 열어 볼 수 있어요.', slot: 'people' },
    ],
    link: { label: '로블록스에서 열기', href: 'https://www.roblox.com/games/140177638166067' },
  },
  {
    key: 'dubbing',
    no: '코스 4',
    name: '더빙 프로그램',
    sub: 'PC 프로그램 · 연기 수업 도구 · 2026년 11월부터 사용',
    icon: 'assets/icons/web/dubbing.webp',
    intro: [
      { who: 'clawd', text: '네 번째 접시는 게임이 아니에요. 교실에서 쓰는 프로그램이에요.' },
    ],
    card: {
      what: '원래 목소리를 지운 애니 장면에 학생 목소리를 입히는 수업용 프로그램',
      strength: '목소리 분리 AI(BS-RoFormer)와 받아쓰기\u00a0AI(Whisper)가 노래방 자막까지 자동으로',
      story: [
        '완성 영상 → 깃허브 서버 → QR 코드 → 휴대폰으로 바로 받기',
        '학교 와이파이가 기기 연결을 막음 → 깃허브로 옮김, 하루 뒤 저절로 삭제',
      ],
      people: { text: '300여 명', unit: '명', label: '직접 쓴 학생', note: '11월 17일 ~ 12월 11일 · 평일 하루 16명씩' },
    },
    talk: [
      { who: 'clawd', text: '{OWNER} 님은 학생들에게 연기를 가르쳐요. 그런데 공연 수업은 늘 기자재가 모자랐어요. 그래서 직접 만들었어요.', slot: 'what' },
      { who: 'clawd', text: '목소리 분리 AI(BS-RoFormer)가 원래 목소리만 지우고, 받아쓰기 AI(Whisper)가 낱말마다 시간을 잡아 노래방 자막을 만들어요.', slot: 'strength' },
      { who: 'clawd', text: '학생들이 역할을 나눠 한 줄씩 녹음하면, 프로그램이 배경 소리와 합쳐 mp4 영상으로 만들어요.' },
      { who: 'clawd', text: '영상은 깃허브 서버에 올리고, 그 주소를 QR 코드로 바꿔 화면에 띄워요. 휴대폰으로 찍으면 바로 받아져요.', slot: 'story1' },
      { who: 'clawd', text: '처음엔 노트북을 서버로 썼는데, 학교 와이파이가 기기끼리 연결을 막았어요. 그래서 깃허브로 옮겼고, 영상은 하루 뒤 저절로 지워져요.', slot: 'story2' },
      { who: 'codex', text: '지금까지 300여 명이 자기 목소리가 담긴 영상을 들고 갔어요.', slot: 'people' },
    ],
  },
];
export const DESSERT = {
  key: 'blackhole',
  no: '디저트',
  name: 'SHIPGRAVE',
  sub: 'PC · 1인칭 생존 · 제작 · 2026년 11월부터 개발 중',
  icon: 'assets/icons/web/blackhole.webp',
  video: 'assets/videos/web/blackhole.mp4',
  poster: 'assets/videos/web/blackhole_poster.webp',
  intro: [
    { who: 'clawd', text: '마지막은 디저트예요.' },
    { who: 'codex', text: '지금도 주방에서 만들고 있는 요리예요.' },
  ],
  card: {
    what: '블랙홀 속 부서진 배들 사이에서 살아남는 1인칭 생존 · 제작 게임',
    strength: '옛 게임의 향수(하프라이프 · 시스템\u00a0쇼크) + 분위기 · 탐험 · 내 배 고치기',
    story: [
      '9일 동안 방향 네 개: 거북 등 기지 → 우주선 → 고물상 → 배 무덤',
      'Godot에서 Unity로: 중간 층을 먼저 만들고 C# 약 2만 3천 줄을 옮김',
    ],
    people: { text: '만드는 중', unit: '명', label: '지금', note: '2026년 11월부터 · 혼자 기획' },
  },
  talk: [
    { who: 'clawd', text: '{OWNER} 님이 혼자 기획하고 AI와 만들고 있는 PC 게임이에요. 블랙홀 속 배 무덤에서 살아남아요.', slot: 'what' },
    { who: 'clawd', text: '하프라이프, 시스템 쇼크 같은 옛 게임의 향을 담았어요. 분위기와 탐험이 맛이에요.', slot: 'strength' },
    { who: 'clawd', text: '9일 동안 큰 방향 네 개를 거쳤어요. 방향마다 프로토타입을 만들어 해 보고 골랐죠.', slot: 'story1' },
    { who: 'codex', text: '블랙홀은 그림이 아니에요. 화면의 점마다 빛을 쏘고, 그 빛이 중력에 휘는 길을 물리 식으로 따라가서 그려요.' },
    { who: 'codex', text: '엔진은 Godot에서 Unity로 옮겼어요. 좌표와 숫자를 그대로 쓰게 해 주는 중간 층을 먼저 만들고, 그 위에 약 2만 3천 줄을 C#으로 옮겼죠.', slot: ['story2', 'people'] },
    { who: 'clawd', text: '아직 초반이라서 보여 드릴 게 많이 없어요. 죄송해요.' },
  ],
  receipt: { text: '만드는 중' },
};
export const CLOSING = {
  who: 'clawd',
  ask: '오늘 코스, 즐거우셨나요?',
  answer: '네, 즐거웠어요',
  face: '^_^',
};
export const RECEIPT = {
  title: '오늘의 코스',
  sub: '{OWNER} 포트폴리오',
  making: '만드는 중',
  totalLabel: '로블록스 게임 4개 누적 방문',
  unit: '번',
  note: '코스 밖 게임까지 모두 더함 · 12월 13일 기준',
  others: [
    { key: 'onebite', name: '한입만 RPG (코스 밖)', count: 4068, unit: '번' },
  ],
  seal: ['계산', '완료'],
  lines: {
    start: '그럼 오늘 코스, 영수증 뽑아 드릴게요.',
    total: '계산 끝! 오늘 접시들, 이만큼 즐겨 주셨어요.',
    totalCount: '코스에 없던 한입만 RPG까지, 직접 만든 로블록스 게임 네 개에 손님이 {TOTAL}번 들렀어요.',
    dubbing: '더빙 프로그램은 학생 300여 명이 직접 썼고요.',
    dessert: 'SHIPGRAVE는 지금도 열심히 만들고 있어요.',
    end: '오늘 숫자, 기억해 주세요.',
  },
};
export const ENDING = {
  talks: {
    count: 18114,
    label: '{OWNER} 님이 AI에게 건넨 말',
    unit: '번',
    note: '2026년 7월 27일 ~ 12월 14일 · 141일',
    lines: [
      { who: 'clawd', text: '마지막으로 숫자 하나만 더요. {OWNER} 님이 7월부터 지금까지 저희에게 건넨 말이에요.' },
      { who: 'codex', text: '약 1만 8천 번. 하루 평균 120번이 넘어요. 깨어 있는 동안 8분에 한 번꼴이죠.' },
      { who: 'clawd', text: '그것도 회사를 다니면서요. 이 정도로 게임 만들기에 진심인 분이에요.' },
    ],
  },
  thanks: '오늘 코스는 여기까지예요. 와 주셔서 고마워요.',
  codexWho: 'codex',
  codex: '저도 고마워요. 또 오세요!',
  again: '처음부터 다시 볼까요?',
  againButton: [{ key: 'again', label: '↺ 처음부터 다시' }],
};
