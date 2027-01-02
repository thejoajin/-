/* ════════════════════════════════════════════════════════════════
   분류 체계 — 프로젝트를 '무엇으로 묶어 볼 수 있는지' 정의합니다.
   · 아래 분류 값들은 제안안입니다. 실제 자료에 맞게 이름·항목을 바꾸면 화면 전체가 따라옵니다.
   · 새 기준을 추가하려면 dimensions 에 한 덩어리를 더하고, 프로젝트에 같은 key 의 값을 넣으면 됩니다.
   layout: "rows"(큰 제목 + 가로 줄) | "cells"(묶음 칸에 모임)
   multi : true 면 한 프로젝트가 여러 값을 가질 수 있음 (첫 값 기준으로 모이고, 조건 검색은 전부 대상)
   ════════════════════════════════════════════════════════════════ */
window.TAXONOMY = {
  dimensions: [
    { key: "year", label: "연도별", layout: "rows", auto: "year",
      desc: "최근부터 거슬러 올라가는 연표입니다." },

    { key: "category", label: "항목별", layout: "cells",
      desc: "분야가 같은 프로젝트끼리 모았습니다.",
      // gallery = 그 분야 사진을 보여 주는 방식: quiet(여백 큰 컷) | contact(컨택트 시트) | wide(파노라마) | mosaic(모자이크) | strip(필름 스트립)
      values: {
        craft:   { label: "도자·공예",     color: "#d2622e", gallery: "quiet",   note: "여백이 많은 큰 컷으로 작품의 결을 보여 줍니다" },
        edu:     { label: "교육·강의",     color: "#5b7cfa", gallery: "contact", note: "현장의 여러 순간을 컨택트 시트처럼 모아 보여 줍니다" },
        exhibit: { label: "전시·공간",     color: "#4fa98a", gallery: "wide",    note: "공간 전체가 보이는 넓은 컷으로 보여 줍니다" },
        brand:   { label: "브랜딩·콘텐츠", color: "#b565a7", gallery: "mosaic",  note: "결과물을 모자이크로 한눈에 보여 줍니다" },
        local:   { label: "지역·행사",     color: "#d6a136", gallery: "strip",   note: "시간 흐름대로 넘겨 보는 필름 스트립입니다" }
      } },

    { key: "type", label: "성격유형별", layout: "cells",
      desc: "일이 어떻게 시작되고 진행됐는지 — 사업의 성격 기준입니다.",
      values: {
        commission: { label: "용역·수주" },
        own:        { label: "자체 기획" },
        collab:     { label: "협업·공동 기획" },
        grant:      { label: "지원사업·공모" },
        talk:       { label: "강연·출강" }
      } },

    { key: "budget", label: "금액대별", layout: "rows", auto: "budget",
      desc: "사업 규모 기준입니다. 비슷한 예산의 사례를 바로 찾을 수 있습니다.",
      // 프로젝트의 budget(만 원 단위 숫자)이 max 미만이면 그 구간에 들어갑니다. 구간은 자유롭게 조정하세요.
      bands: [
        { key: "b5", label: "1억 원 이상",      max: Infinity },
        { key: "b4", label: "5천만 ~ 1억 원",   max: 10000 },
        { key: "b3", label: "2천만 ~ 5천만 원", max: 5000 },
        { key: "b2", label: "5백만 ~ 2천만 원", max: 2000 },
        { key: "b1", label: "5백만 원 미만",    max: 500 }
      ] },

    { key: "outcome", label: "성과별", layout: "cells", multi: true,
      desc: "어떤 종류의 성과를 냈는지 기준입니다. 상대가 원하는 결과와 같은 사례를 보여 줄 때 씁니다.",
      values: {
        award:    { label: "수상·선정" },
        followup: { label: "후속 사업 연결" },
        reach:    { label: "참여·관객 규모" },
        revenue:  { label: "매출·판매" },
        press:    { label: "언론·콘텐츠 확산" },
        rating:   { label: "만족도·평가" }
      } },

    { key: "role", label: "역할별", layout: "cells", multi: true,
      desc: "그 프로젝트에서 실제로 맡은 일 기준입니다.",
      values: {
        plan:  { label: "기획·총괄" },
        teach: { label: "강의·교육 설계" },
        make:  { label: "제작·디자인" },
        run:   { label: "운영·실행" }
      } },

    { key: "partner", label: "함께한 곳별", layout: "cells",
      desc: "누구와 일했는지 기준입니다. 비슷한 기관이라면 여기서 사례를 찾으세요.",
      values: {
        public:  { label: "공공기관·지자체" },
        corp:    { label: "기업·브랜드" },
        school:  { label: "학교·교육기관" },
        culture: { label: "문화예술 단체" },
        self:    { label: "자체 프로젝트" }
      } }
  ],

  /* 오늘의 자리 — 만나는 분·찾는 일·바라는 결과·예산을 고르면, 맞는 조건이 많은 프로젝트부터 모입니다.
     axes : dim 은 위 dimensions 의 key, skip 은 고르기에서 뺄 값
     places: 자리의 길이. limit 은 발표 모드에 담을 프로젝트 수 (없으면 전부) */
  match: {
    desc: "고른 조건과 많이 맞는 프로젝트부터 보여 줍니다.",
    axes: [
      { dim: "partner",  label: "만나는 분", skip: ["self"] },
      { dim: "category", label: "찾는 일" },
      { dim: "outcome",  label: "바라는 결과" },
      { dim: "budget",   label: "예산" }
    ],
    places: [
      { key: "hello", label: "짧은 인사 · 3건", limit: 3 },
      { key: "table", label: "미팅 · 6건",      limit: 6 },
      { key: "stage", label: "발표장 · 전체" }
    ]
  },

  /* 상황별 보기 — 미팅·소개 자리에 맞춰 한 번에 모이는 프리셋.
     view: 묶는 기준(key) / filters: 조건 / featured: true 면 대표 프로젝트만
     주소창의 ?v=…&f=… 로도 같은 화면을 바로 열 수 있어, 상황별 링크를 미리 만들어 둘 수 있습니다. */
  presets: [
    { label: "첫 만남 · 한눈에",     view: "category", filters: {}, featured: true },
    { label: "공공기관·지자체 미팅", view: "outcome",  filters: { partner: ["public"] } },
    { label: "기업·브랜드 제안",     view: "category", filters: { partner: ["corp"] } },
    { label: "강의·교육 섭외",       view: "year",     filters: { category: ["edu"] } },
    { label: "지원사업·심사 발표",   view: "outcome",  filters: {} },
    { label: "예산 규모 협의",       view: "budget",   filters: {} }
  ]
};
