/* ════════════════════════════════════════════════════════════════
   회사·사람 기본 정보  —  화면 코드(js/, css/)와 분리된 데이터 파일
   · 비어 있는 값("" / null / [])은 화면에 '입력 예정' 자리로 표시됩니다.
   · 사실 정보(이름·연도·숫자·기관명)는 실제 자료가 올 때까지 비워 둡니다.
   ════════════════════════════════════════════════════════════════ */
window.SITE = {
  brand: "",            // 회사명
  brandEn: "",          // 영문 표기 (선택)
  person: "",           // 대표·발표자 이름
  identity: "",         // 한 줄 정체성 (예: ○○ 기반 기획·교육 스튜디오)

  // 첫 화면 문구 — 문구 초안입니다. 자유롭게 바꾸세요. <em>…</em> 은 강조색, <br> 은 줄바꿈.
  headline: "손으로 빚던 사람이,<br>이제 <em>프로젝트</em>를 빚습니다",
  lead: "",             // 회사 소개 2~3문장: 누구와, 무엇을, 어떤 방식으로

  contact: { email: "", phone: "", address: "", links: [] },   // links: [{label:"Instagram", url:"https://…"}]
  closing: "함께 빚을 다음 프로젝트",                            // 마지막 화면 문구 (초안)

  // 금액 공개 방식: "band" = 금액대만 표시 / "exact" = 실제 금액도 표시 / "hide" = 금액 관련 표시 안 함
  showBudget: "band",

  // 사진 공개 기준: true 면 얼굴 확인이 끝난 사진(face: "none" 또는 "masked")만 화면에 나옵니다.
  photoGate: true,

  /* 대표 숫자(정량 성과)
     value 를 직접 적으면 그 값을 쓰고, null 이면 auto 규칙으로 data/projects.js 에서 자동 집계합니다.
     auto: "projects"(프로젝트 수) | "years"(활동 연수) | "clients"(협업 기관 수) | "kpi:단위"(해당 단위 KPI 합계, 예: "kpi:명") */
  stats: [
    { label: "수행 프로젝트",       unit: "건", value: null, auto: "projects" },
    { label: "활동 연수",           unit: "년", value: null, auto: "years" },
    { label: "협업 기관·기업",      unit: "곳", value: null, auto: "clients" },
    { label: "누적 교육·참여 인원", unit: "명", value: null, auto: "kpi:명" }
  ]
};

/* 이야기 — 도자기에서 강사, 다양한 경험, 회사까지.
   kind: "도자" | "강의" | "경험" | "회사"  (kind 에 따라 배경의 그릇 형상이 바뀝니다)
   장(章)은 자유롭게 추가·삭제할 수 있습니다. photo 는 선택: { src: "assets/photos/…", face: "none" } */
window.STORY = [
  { kind: "도자", when: "", title: "", text: "", points: [], lesson: "", photo: "" },
  { kind: "도자", when: "", title: "", text: "", points: [], lesson: "", photo: "" },
  { kind: "강의", when: "", title: "", text: "", points: [], lesson: "", photo: "" },
  { kind: "경험", when: "", title: "", text: "", points: [], lesson: "", photo: "" },
  { kind: "회사", when: "", title: "", text: "", points: [], lesson: "", photo: "" }
];

/* 함께 할 수 있는 일 — 제안마다 근거가 되는 프로젝트 묶음(proof)을 연결합니다.
   proof: 아카이브 조건과 같은 형식. 예) { category: ["edu"] }, { partner: ["public"], outcome: ["followup"] } */
window.OFFERS = [
  { title: "", text: "", who: "", out: "", period: "", proof: { category: ["edu"] } },
  { title: "", text: "", who: "", out: "", period: "", proof: { category: ["exhibit"] } },
  { title: "", text: "", who: "", out: "", period: "", proof: { category: ["brand"] } },
  { title: "", text: "", who: "", out: "", period: "", proof: { category: ["local"] } }
];

/* 이 사람과(개인) / 이 회사와(조직) 하면 좋은 일 */
window.FIT = {
  person: [],    // 예: "강연·특강", "심사·자문" …
  company: []    // 예: "용역·공동 기획" …
};
