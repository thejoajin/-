/* ════════════════════════════════════════════════════════════════
   프로젝트 데이터 — 실제 자료는 이 파일에만 넣습니다. (화면 코드는 건드리지 않습니다)
   · 지금은 비어 있습니다. 비어 있는 동안에는 data/sample.js 의 '예시 자리'가 대신 보이고,
     여기에 프로젝트가 하나라도 들어오면 예시는 자동으로 사라집니다.
   · 모르는 값은 지어내지 말고 생략하거나 "" / null / [] 로 둡니다. 화면이 알아서 비워 보여 줍니다.
   · 사진은 assets/photos/<id>/ 폴더에 넣고 경로를 적습니다.

   형식 (필수는 id, title, year 뿐 — 나머지는 있는 만큼만):
   {
     id: "2024-sample-slug",            // 영문·숫자·하이픈. 사진 폴더 이름과 같게
     title: "프로젝트명",
     client: "발주·협업 기관명",
     year: 2024,                         // 묶음 기준 연도
     period: "2024.03 – 2024.11",        // 표시용 기간 (선택)

     category: "edu",                    // 항목   → data/taxonomy.js 의 category 값
     type: "commission",                 // 성격유형 → type 값
     role: ["plan", "run"],              // 역할 (여러 개 가능)
     partner: "public",                  // 함께한 곳
     outcome: ["followup", "reach"],     // 성과 유형 (여러 개 가능)
     budget: 3000,                       // 금액, 만 원 단위 숫자. 모르면 null
     budgetBand: null,                   // 금액은 못 밝히고 구간만 아는 경우 "b1"~"b5"

     summary: "무엇을, 왜, 어떻게 했는지 2~3문장",
     kpis: [                             // 정량 성과 — value 가 숫자면 화면에서 카운트업됩니다
       { value: 1200, unit: "명", label: "참여 인원" },
       { value: 4.8,  unit: "/5", label: "만족도" }
     ],
     quals: ["정성 성과 문장", "…"],     // 정성 성과
     quote: { text: "담당자·참여자 한마디", by: "이름 · 소속" },

     // 사진마다 얼굴 확인 결과를 적습니다. face 가 없으면 화면에 나오지 않습니다.
     //   "none" = 알아볼 수 있는 얼굴 없음 / "masked" = 얼굴을 가린 사본
     cover: { src: "assets/photos/2024-sample-slug/cover.jpg", face: "none" },
     photos: [                           // caption(설명), focus(잘릴 때 남길 위치, 예: "50% 20%")는 선택
       { src: "assets/photos/2024-sample-slug/01.jpg", face: "masked", caption: "현장 설명" },
       { src: "assets/photos/2024-sample-slug/02.jpg", face: "none", focus: "50% 20%" }
     ],
     tags: ["키워드"],
     links: [{ label: "기사", url: "https://…" }],
     featured: true                      // 대표 프로젝트(첫 화면 가로 스크롤·'첫 만남' 프리셋에 노출)
   }
   ════════════════════════════════════════════════════════════════ */
window.PROJECTS = [
];
