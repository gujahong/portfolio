const PLACE_NAME = '흰 식탁보';
function ieyo(word) {
  const c = word.charCodeAt(word.length - 1);
  const hasFinal = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  return hasFinal ? '이에요' : '예요';
}
export const OPENING = {
  ask: '어서 오세요! 한 잔 먼저 드릴까요?',
  drinks: [
    { key: 'beer', label: '맥주' },
    { key: 'coffee', label: '커피' },
  ],
  call: '앗, 식당을 깜빡했다. 챗GPT, 부탁해!',
  placeName: PLACE_NAME,
};
export const ABOUT = {
  lines: [
    { who: 'codex', text: '오늘은 게임 기획자 {OWNER} 님이 어릴 때 푹 빠진 게임부터 시작할게요.' },
    { who: 'clawd', text: '이 곡을 들으면 무슨 게임이 떠오르세요?' },
  ],
  after: [
    { who: 'clawd', text: '그리고 여기 다 담지 못한, 정말 수많은 게임들까지요.' },
    { who: 'codex', text: '그렇게 놀다 보니, 자홍 님도 누군가의 놀이터를 만들고 싶어졌대요.' },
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
    lead: { who: 'clawd', text: '첫 번째는 자홍 님이 어릴 때 친형을 따라 시작한 게임이에요.' },
    music: { embed: 'https://embed.music.apple.com/us/album/terran-one/1815478155?i=1815478457', loop: 'assets/music/loop_command.ogg' },
    lines: [
      { who: 'clawd', text: '조리 로봇 1호, 출동 준비 끝!' },
      { who: 'codex', text: '소스 대포 장전 완료!', cue: 'paint' },
      { who: 'none', text: '소금이 부족합니다. 소금을 더 채취하십시오.', cue: 'short' },
      { who: 'none', text: '주방이 공격받고 있습니다!', cue: 'rush', play: {
        win: { who: 'clawd', text: '막았다! 손님, 지휘 좀 하시는데요?' },
        lose: { who: 'clawd', text: '앗, 주방을 뺏겼어요!' } } },
    ],
  },
  {
    key: 'slash',
    title: '페르소나',
    lead: { who: 'clawd', text: '다음 게임이에요. 빈틈을 찾아내는 순간이 정말 짜릿하죠.' },
    music: { embed: 'https://embed.music.apple.com/us/album/last-surprise/1226945984?i=1226946007', loop: 'assets/music/loop_slash.ogg' },
    lines: [
      { who: 'clawd', text: '약점 발견! 손님, 배고프시죠?' },
      { who: 'codex', text: '그 배고픔, 밥도둑단이 훔쳐 갑니다!', cue: 'weak', wait: true, skill: '갓 지은 밥', tag: '약점!', hit: '9999', big: '한 입 더!' },
      { who: 'clawd', text: '한 그릇 뚝딱!', cue: 'allout', wait: true, big: ['잘', '먹었습니다!'] },
    ],
  },
  {
    key: 'bones',
    title: '언더테일',
    lead: { who: 'clawd', text: '이번 게임은요… 잠깐 불 좀 끌게요.' },
    music: { embed: 'https://embed.music.apple.com/us/album/megalovania/6813342945?i=6813343186', loop: 'assets/music/loop_bones.ogg' },
    lines: [
      { who: 'bones', text: '* 뼈만 남은 셰프가 나타났다!' },
      { who: 'bones', text: '빈속으론 못 보내 드려요.', cue: 'flame' },
      { who: 'bones', text: '디저트까지 드셔야죠.', cue: 'bones' },
      { who: 'bones', text: '* 손님 차례예요!', cue: 'turn', play: {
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
      { who: 'codex', text: '제 턴 끝! 클로드, 막을 수 있어요?', cue: 'rival', wait: true },
      { who: 'clawd', text: '있죠. 마나 열\u00a0개, 전부 쓸게요!', cue: 'fire', wait: true, play: {} },
      { who: 'clawd', text: '전설 카드, {OWNER} 님 등장!', cue: 'card', wait: true },
      { who: 'codex', text: '…어? 저도 이쪽 편이네요?', cue: 'call', wait: true },
    ],
    card: { tips: [['전투의 함성', '하수인을 낼 때 발동하는 능력입니다.'], ['184 / 4300', '스팀에서 해 본 게임 184개, 게임한 시간 약 4,300시간입니다.']] },
  },
  {
    key: 'civ',
    title: '문명',
    lead: { who: 'clawd', text: '이번엔 딱 한 턴만 더 해 볼까요?' },
    music: { embed: 'https://embed.music.apple.com/us/album/baba-yetu-feat-soweto-gospel-choir/1109913711?i=1109913867', loop: 'assets/music/jazz.ogg' },
    lines: [
      { who: 'clawd', text: '자홍 님이 처음 문명을 켠 건 금요일 밤이었어요.' },
      { who: 'codex', text: '“에이, 문명도 그 정도는 아니네.” 하고 껐는데…' },
      { who: 'clawd', text: '밖에선 해가 뜨고 있었대요.' },
      { who: 'clawd', text: '순순히 자홍님을 채용한다면 유혈사태는 일어나지 않을 것입니다.', cue: 'offer' },
    ],
  },
  {
    key: 'parade',
    title: '트릭컬 리바이브',
    lead: { who: 'clawd', text: '마지막 게임이에요. 이건… 말로는 설명이 안 돼요.' },
    music: { embed: 'https://embed.music.apple.com/us/album/mochotto-trickcal-single/6814402509?i=6814402512', loop: 'assets/music/loop_parade.ogg' },
    lines: [
      { who: 'clawd', text: '잠깐, 주방에 무슨 일이죠?', cue: 'wave', wait: true },
      { who: 'codex', text: '음식 요정들이 다 튀어나왔어요!', cue: 'wave2' },
      { who: 'clawd', text: '손님, 제 볼까지 반죽하시면 어떡해요!', cue: 'flat', wait: true },
    ],
  },
];
export const CHEFS = { clawd: '클로드', codex: '챗GPT' };
export const COURSE_UI = {
  labels: { what: '소개', strength: '기획', story: '제작 기록', people: '결과' },
  boardTitle: '오늘의 코스',
  next: '다음 접시',
  toDessert: '디저트 주세요',
};
export const COURSE = [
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
      { who: 'clawd', text: '이번엔 트램펄린이에요. 첫 점프까지 얼마나 기다려 줄까요?' },
    ],
    card: {
      what: '트램펄린을 밟고 튀어 올라, 길을 막는 막을 부수며 탑을 오르는 게임',
      strength: '첫 점프를 어디서 가르칠지 두 가지 시작 방식으로 실험',
      story: [
        '신규 148명 평균 플레이 시간 · 광장 3.1분 / 컷신과 연습 탑 6.4분',
        '12월 9일 · 광장에 첫 판 보상을 더해 다시 시작점으로 사용',
      ],
      people: { count: 28071, unit: '번', label: '누적 방문', note: '12월 14일 기준' },
    },
    talk: [
      {"who": "clawd", "text": "트램펄린을 밟고 벽을 부수면서 탑을 올라요. 기획부터 공개까지 31일 걸렸어요.", "slot": "what"},
      {"who": "codex", "text": "저라면 설명은 건너뛰고 바로 광장으로 갈 것 같아요.", "slot": "strength"},
      {"who": "clawd", "text": "자홍 님도 그게 궁금했대요. 11월 15일에 처음 온 148명을 무작위로 나눴어요."},
      {"who": "clawd", "text": "광장으로 바로 간 77명은 평균 3.1분, 컷신을 보고 연습 탑을 거친 71명은 6.4분 놀았어요.", "slot": "story1"},
      {"who": "codex", "text": "1분 안에 떠난 비율도 달랐어요. 광장은 27%, 연습 탑은 6%였죠."},
      {"who": "clawd", "text": "12월 9일엔 첫 점프를 더 빨리 하도록 다시 광장에서 시작하게 바꿨어요. 이번엔 첫 판 보상도 넣었고요.", "slot": "story2"},
      {"who": "codex", "text": "새로 바꾼 입구는 따로 지켜봐야겠네요.", "slot": "people"},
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
        '실제 전투 규칙으로 공격·균형·방어 세 팀 추천',
        '공개 다음 날 새 손님 186명: 70%가 3분 안에 나감, 결제 0건',
      ],
      people: { count: 786, unit: '번', label: '누적 방문', note: '12월 14일 기준' },
    },
    talk: [
      { who: 'clawd', text: '{OWNER} 님은 모바일 가챠 게임을 좋아해요. 그 재미를 로블록스에서도 주고 싶었어요.', slot: 'what' },
      { who: 'clawd', text: '영웅을 모아 키우고, 조합을 짜고, 새 영웅을 뽑는 재미요. 9일 만에 공개했어요.', slot: 'strength' },
      { who: 'clawd', text: '뽑기와 돈, 저장은 전부 서버가 맡아요. 손님 컴퓨터에서 숫자를 바꿔도 소용없게요.' },
      { who: 'codex', text: '자동 편성을 누르면 모의 전투로 세 팀을 추천해요.', slot: 'story1' },
      { who: 'clawd', text: '그런데 새로 온 186명 중 70%가 3분 안에 나갔어요. 결제도 한 건 없었고요.', slot: ['story2', 'people'] },
    ],
    link: { label: '로블록스에서 열기', href: 'https://www.roblox.com/games/71621247936744' },
    then: 'heroarmy',
    reopen: [
      { who: 'clawd', text: '그때 자홍 님이 그러더라고요. 뽑기 대신 첫 전투에서 이긴 영웅을 바로 동료로 주자고요.' },
      { who: 'clawd', text: '아까 접시째 돌려보낸다던 게 이거예요. 챗GPT, 다시 덮어 줘!', cue: 'cover' },
      { who: 'codex', text: '불 세게 올립니다!', cue: 'sizzle' },
      { who: 'clawd', text: '영웅과 데이터, 코드는 그대로 쓸 수 있었어요.' },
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
      { who: 'clawd', text: '사흘 뒤에 다시 열었어요.' },
      { who: 'codex', text: '다시, 엽니다!' },
    ],
    card: {
      what: '쓰러뜨린 영웅을 소환해 내 군대로 키우는 로블록스 게임',
      strength: '싸우고 나면 곧바로 내 편이 늘어나는 첫 전투',
      story: [
        '단계별 이탈을 줄여 튜토리얼 완료율 34% → 약 70%',
        '강화 안내 추가 전후 다음 지역 도달률 24.5% → 33%',
        '일평균 플레이 시간 최고 29분',
      ],
      people: { count: 10334, unit: '번', label: '누적 방문', note: '12월 14일 기준' },
    },
    talk: [
      { who: 'clawd', text: '규칙은 단순해요. 쓰러뜨린 영웅을 소환해서 내 군대로 키워요.', slot: 'what' },
      { who: 'clawd', text: '로블록스 손님이 이미 아는 문법을 가져왔어요. 다른 점은 하나, 나도 직접 싸워요.', slot: 'strength' },
      { who: 'clawd', text: '튜토리얼을 한 단계씩 뜯어고쳤더니, 끝까지 따라온 사람이 34%에서 약 70%로 늘었어요.', slot: 'story1' },
      { who: 'codex', text: '자홍 님이 첫 지역에서 멈춘 81명의 기록을 열어 봤어요. 76명이 허수아비를 한 번도 강화하지 않았어요.' },
      { who: 'codex', text: '첫 강화를 직접 해 보게 바꿨어요. 그 전엔 24.5%가 다음 지역에 갔는데, 바꾼 뒤엔 33%가 갔어요.', slot: 'story2' },
      { who: 'clawd', text: '가장 좋을 때는 평균 29분을 놀았어요. 3분 안에 나가던 앞 게임과 같은 재료로요.', slot: 'story3' },
      { who: 'codex', text: '지금도 운영 중이에요. 로블록스에서 바로 열어 볼 수 있어요.', slot: 'people' },
    ],
    link: { label: '로블록스에서 열기', href: 'https://www.roblox.com/games/140177638166067' },
  },
  {
    key: 'dubbing',
    no: '코스 3',
    name: '교실 더빙 프로그램',
    sub: '연기 수업 도구 · Godot',
    icon: 'assets/icons/web/dubbing.webp',
    still: 'record/class.png',
    intro: [
      { who: 'clawd', text: '자홍 님은 뮤지컬을 전공하고, 진로교육원에서 학생들에게 연기와 노래를 가르쳤어요.' },
      { who: 'codex', text: '그런데 교실에 컴퓨터 한 대, 마이크 하나뿐이었대요. 어떻게 하면 다 같이 연기할 수 있을까요?' },
    ],
    card: {
      what: '애니메이션 속 인물에게 내 목소리를 입혀요.',
      strength: 'AI가 대사를 지우고, 말할 타이밍에 맞춰 자막을 띄워요.',
      story: ['역할을 나눠 한 줄씩 녹음해요.', '완성 영상은 QR 코드로 바로 받아요.'],
      people: { text: '300여 명', unit: '명', label: '직접 쓴 학생', note: '11월 17일 ~ 12월 11일 · 평일 하루 16명씩' },
    },
    talk: [
      { who: 'clawd', text: '그래서 직접 만든 게 이 더빙 프로그램이에요. 애니메이션의 배경음은 남기고 목소리만 지웠어요.', slot: ['what','strength'] },
      { who: 'codex', text: '친구들과 배역을 나눠서 자막에 색이 차오를 때 한 줄씩 녹음해요. 틀리면 그 한 줄만 다시요!', slot: 'story1' },
      { who: 'clawd', text: '이렇게 수업에 참여한 학생이 300여 명이에요. 완성한 영상은 그 자리에서 휴대폰에 담아 갔죠.', slot: ['story2','people'] },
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
    { who: 'clawd', text: '하프라이프나 시스템 쇼크처럼, 직접 길을 찾아 들어가는 게임을 좋아하거든요.', slot: 'strength' },
    { who: 'clawd', text: '9일 동안 큰 방향 네 개를 거쳤어요. 방향마다 프로토타입을 만들어 해 보고 골랐죠.', slot: 'story1' },
    { who: 'codex', text: '배에 전기가 나가면 소리만 듣고 길을 찾아야 해요. 그런데 벽 뒤에 있는 장치가 울리면 어떨까요?' },
    { who: 'codex', text: '그 소리를 따라가면 벽에 막히겠죠. 그래서 저쪽으로 통하는 문이나 모퉁이에서 소리가 나게 했어요.', slot: ['story2', 'people'] },
    { who: 'clawd', text: '자동으로 34개 경로를 확인했어요. 실제로 길을 잘 찾는지는 사람이 해 봐야 알겠죠.' },
  ],
  receipt: { text: '만드는 중' },
};
export const CLOSING = {
  who: 'clawd',
  ask: '빈 접시 좀 치울게요. 계산대는 여기예요.',
  answer: '',
  face: '^_^',
};
export const RECEIPT = {
  title: '오늘의 코스',
  sub: '{OWNER} 포트폴리오',
  making: '만드는 중',
  totalLabel: '로블록스 누적 방문',
  unit: '번',
  note: '한입만 RPG 포함 · 12월 14일 기준',
  roblox: { name: '로블록스 4편', onebite: 4068 },
  seal: ['계산', '완료'],
  lines: {
    start: '오늘 코스는 여기까지예요. 영수증 드릴게요.',
    totalCount: '한입만 RPG까지 합쳐서 로블록스 네 작품의 누적 방문은 {TOTAL}회예요.',
  },
};
export const ENDING = {
  afterFilm: [
    { who: 'codex', text: '“저 배 안엔 뭐가 있을까?” 자홍 님은 그게 궁금해서 한 척만 더 가 보게 만들고 싶었대요.' },
  ],
  farewell: [
    { who: 'clawd', text: '자홍 님은 트램펄린 타워에 놀러 온 분들이 친구까지 데려오는 걸 보고 꿈만 같았대요.' },
    { who: 'codex', text: '어릴 땐 형을 따라 게임을 시작했는데, 이젠 친구랑 같이 놀러 오는 놀이터를 만든 거네요.' },
  ],
  thanks: '오늘 함께 놀아 주셔서 고맙습니다. 게임 기획자 구자홍의 코스였습니다!',
  host: 'clawd',
  againButton: [{key:'notes',label:'자세히 보기'}, {key:'home',label:'처음으로'}],
};

// Retain the original case studies and their dated numbers, grouped under one plate.
const robloxCases=COURSE.splice(0,3)
const caseTotal=robloxCases.reduce((n,d)=>n+d.card.people.count,0)
// Keep each game's visit count in one place, including the fourth game only on the receipt.
const robloxLines={
  trampoline:{genre:'점프 액션',what:'착지 타이밍을 맞춰 더 높이 뛰고, 벽을 부수며 탑을 올라요.',
    lines:[
      {who:'codex',text:'첫 번째는 트램펄린 타워예요. 트램펄린 하나로 탑 꼭대기까지 올라가는 게임이죠.'},
      {who:'clawd',text:'착지할 때 타이밍을 맞추면 벽을 뚫고 올라가요. 광장에서 바로 뛰어 보고, 첫 판부터 보상도 받죠.'}
    ]},
  herosquad:{genre:'수집형 RPG',what:'영웅 39명 중 네 명을 한 팀으로 꾸려 몬스터를 사냥해요.',
    still:'record/team.png',lines:[
      {who:'clawd',text:'두 번째는 용병 사냥단이에요. 영웅을 뽑고 키워서, 네 명씩 팀을 짜고 몬스터를 사냥해요.'},
      {who:'codex',text:'누구랑 한 팀을 짜야 할지 막막할 땐 자동 편성을 눌러 보세요. 내 영웅들로 모의 전투를 돌려서 세 팀을 추천해 줘요.'}
    ]},
  heroarmy:{genre:'성장 시뮬레이터',what:'쓰러뜨린 영웅을 동료로 삼고 군대를 키워 다음 지역에 도전해요.',
    lines:[
      {who:'codex',text:'마지막은 용병 군대 키우기예요. 이번엔 직접 싸워요. 어? 방금 쓰러뜨린 적이 우리 편이 됐네요!'},
      {who:'clawd',text:'맞아요. 이긴 상대를 하나씩 동료로 모으고, 훈련으로 힘을 키워서 다음 지역으로 넘어가요.'}
    ]}
}
const robloxServings=robloxCases.map(item=>{
  const {genre,what,still}=robloxLines[item.key]
  const card={labels:{what:'게임 소개',strength:'누적 방문'},what,
    strength:item.card.people.count.toLocaleString('ko-KR')+'회'}
  return {...item,still,no:'코스 2',sub:'로블록스 · '+genre,card}
})
COURSE.unshift({
  key:'roblox', no:'코스 2', name:'로블록스 3편', sub:'로블록스 · 게임 기획과 운영',
  icon:robloxCases[0].icon, video:robloxCases[0].video, poster:robloxCases[0].poster,
  cases:robloxCases, servings:robloxServings,
  intro:[
    {who:'clawd',text:'이번 접시엔 자홍 님이 로블록스에서 만든 게임 세 편을 담았어요.'},
    {who:'codex',text:'로블록스는 누구나 게임을 만들어 공개할 수 있는 곳이에요. 자홍 님은 이용자 반응을 바로 볼 수 있어서 골랐대요.'},
    {who:'clawd',text:'인기 게임을 해 보고 해외 커뮤니티도 찾아봤대요. 어린 이용자도 쉽게 규칙을 익히고 금방 첫 보상을 받는 게 중요했죠.'},
    {who:'codex',text:'화려한 효과보다 바로 느껴지는 손맛을 택했어요. 사양이 낮은 휴대폰에서 화면이 끊기면 점프 타이밍도 놓치잖아요.'},
    {who:'clawd',text:'자홍 님이 해 본 성장 게임엔 비슷한 훈련법이 자주 나왔대요. 허수아비를 치거나 러닝머신을 뛴 만큼 능력치가 오르죠.'},
    {who:'codex',text:'초반엔 금방 강해지다가 일부러 성장을 늦추는 게임도 있어요. 더 오래 훈련하거나 게임 화폐인 로벅스로 훈련 효과를 몇 배로 높이죠.'}
  ],
  card:{people:{count:caseTotal,unit:'번',label:'세 게임 누적 방문',note:'12월 14일 기준'}},
  talk:robloxCases.map(({key})=>robloxLines[key].lines)
})
COURSE.unshift({
  key:'threadbare', no:'코스 1', name:'THREADBARE', sub:'1인칭 액션 · Unity · 개발 중',
  icon:'assets/icons/web/threadbare.webp',video:'assets/videos/web/threadbare.mp4',poster:'assets/videos/web/threadbare_poster.webp',
  intro:[
    {who:'clawd',text:'첫 접시는 THREADBARE. 실을 걸고 날아다니는 봉제 인형의 슈팅 게임이에요.'},
    {who:'codex',text:'쉿. 접시 안에서 뭔가 움직여요.'}
  ],
  card:{
    labels:{what:'무대',strength:'플레이',story:'손에 전해지는 감각',people:'영상'},
    what:'한 손에는 실, 다른 손에는 총을 든 봉제 인형이 시계탑을 누빕니다.',
    strength:'기둥에 실을 걸면 날아오르고, 적에게 걸면 단숨에 거리를 좁힙니다.',
    story:['실을 놓는 순간의 속도가 다음 점프까지 이어집니다.','실이 팽팽해지면 왼쪽 손목이 툭 당겨집니다.'],
    people:{text:'실제 플레이',unit:'',label:'시계탑 광장',note:'프로토타입 · 13초'}
  },
  receipt:{text:'개발 중'},
  talk:[
    {who:'clawd',text:'시계탑 광장에서 두 봉제 인형이 마주 섰어요. 화면 아래에 보이는 털실 손이 내 손이에요.',slot:'what'},
    {who:'codex',text:'저쪽 기둥에 실을 걸면 위로 날아갈 수 있어요. 그런데 저 녀석한테 걸면요?',slot:'strength',shot:[3.65,4.55]},
    {who:'clawd',text:'눈앞까지 파고들죠. 도중에 실을 놓으면 날아가던 속도 그대로 다음 점프로 이어져요.',slot:'story1',shot:[7.7,8.6]},
    {who:'codex',text:'왼쪽 손목이 툭 당겨지는 순간을 보세요. 실이 걸렸다는 신호예요.',slot:['story2','people']}
  ]
})
Object.assign(DESSERT,{
  sub:'1인칭 우주 생존 · Unity · Blender · 개발 중',
  intro:[{who:'clawd',text:'이제 디저트예요. 그런데… 잠깐만요. 어디서 신호가 들리는데요?'},{who:'codex',text:'접시 안에서요. 열어 볼게요.'}],
  card:{
    labels:{what:'무대',strength:'플레이',story:'다음 목적지',people:'영상'},
    what:'블랙홀에 휩쓸린 우주선들의 무덤. 생존자가 없는 배에서 구조 신호가 옵니다.',
    strength:'정전된 내 배를 고치고, 잔해 사이를 직접 조종해 폐선에 도킹합니다.',
    story:['복도를 뒤덮은 식물들이 일제히 고개를 돌립니다.','다른 배에서는 기계들만 움직이고 있습니다.'],
    people:{text:'콘셉트 트레일러',unit:'',label:'90초',note:'현재는 첫 도킹까지 플레이 가능'}
  },
  receipt:{text:'개발 중'},
  talk:[
    {who:'clawd',text:'블랙홀 안에 우주선이 이렇게 많아요. 그중 한 척에서 구조 신호가 와요.',slot:'what'},
    {who:'codex',text:'그런데 잔해에 부딪혀서 우리 배부터 정전됐어요. 어둠 속에서 소리를 따라가 퓨즈를 갈아야 해요.',slot:'strength',shot:[21.35,23.55]},
    {who:'clawd',text:'이제 직접 조종해 07번 도킹구에 붙여요. 여기까지가 지금 플레이할 수 있는 구간이에요.',slot:'people',shot:[30,35.6]},
    {who:'codex',text:'예고편에는 그 문 너머도 담았어요. 복도에 들어서는 순간, 식물이 전부 이쪽을 봐요.',slot:'story1',shot:[44.4,47]},
    {who:'clawd',text:'옆 배는 기계만 돌아가고요. 그럼 누가 구조 신호를 보낸 걸까요?',slot:'story2',shot:[49.8,55]}
  ]
})
