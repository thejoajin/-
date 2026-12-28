/* 예시 자리 — data/projects.js 가 비어 있을 때만 쓰입니다.
   내용(이름·기관·성과·금액)은 전부 비어 있고, 묶이는 모습과 움직임을 미리 볼 수 있도록
   분류 값만 임의로 배치한 빈 칸입니다. 실제 프로젝트가 들어오면 자동으로 사라집니다. */
(function () {
  if (window.PROJECTS && window.PROJECTS.length) return;
  var S = function (n, year, category, type, role, partner, outcome, band, featured) {
    return { id: "sample-" + String(n).padStart(2, "0"), sample: true, title: "", client: "", year: year,
      category: category, type: type, role: role, partner: partner, outcome: outcome, budget: null, budgetBand: band,
      summary: "", kpis: [], quals: [], quote: null, photos: [], tags: [], featured: !!featured };
  };
  window.PROJECTS = [
    S(1, 2025, "exhibit", "commission", ["plan", "run"], "public", ["reach", "followup"], "b4", 1),
    S(2, 2025, "edu", "talk", ["teach"], "school", ["rating"], "b1"),
    S(3, 2025, "brand", "collab", ["make", "plan"], "corp", ["revenue", "press"], "b3", 1),
    S(4, 2025, "local", "grant", ["plan"], "public", ["award"], "b3"),
    S(5, 2024, "local", "commission", ["run"], "public", ["reach"], "b5", 1),
    S(6, 2024, "edu", "commission", ["teach", "plan"], "public", ["rating", "followup"], "b2"),
    S(7, 2024, "craft", "own", ["make"], "self", ["revenue"], "b1"),
    S(8, 2024, "exhibit", "collab", ["plan"], "culture", ["press"], "b3", 1),
    S(9, 2023, "brand", "commission", ["plan", "make"], "corp", ["followup"], "b4"),
    S(10, 2023, "edu", "talk", ["teach"], "school", ["reach"], "b1"),
    S(11, 2023, "local", "grant", ["plan", "run"], "public", ["award", "reach"], "b4", 1),
    S(12, 2023, "craft", "collab", ["make"], "corp", ["revenue"], "b2"),
    S(13, 2022, "craft", "own", ["make"], "culture", ["award"], "b1"),
    S(14, 2022, "edu", "commission", ["teach"], "corp", ["rating"], "b2"),
    S(15, 2022, "exhibit", "commission", ["run"], "public", ["reach"], "b3"),
    S(16, 2021, "craft", "own", ["make"], "self", ["press"], "b1"),
    S(17, 2021, "edu", "talk", ["teach"], "school", ["followup"], "b1"),
    S(18, 2020, "craft", "grant", ["make"], "culture", ["award"], "b2")
  ];
})();
