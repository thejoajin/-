# 자료 넣는 곳

사이트의 모든 내용은 이 폴더의 파일에서 나옵니다. 화면 코드(`index.html`, `css/`, `js/`)는 고치지 않습니다.

| 파일 | 내용 |
|---|---|
| `site.js` | 회사명·소개 문구·연락처·대표 숫자, 이야기(도자기→강사→경험→회사), 함께 할 일 |
| `projects.js` | 프로젝트 목록. 형식 설명이 파일 맨 위 주석에 있습니다 |
| `taxonomy.js` | 묶는 기준(연도·항목·성격유형·금액대·성과·역할·함께한 곳)과 상황별 프리셋 |
| `sample.js` | 예시 자리. `projects.js`가 비어 있을 때만 쓰이며, 손댈 필요 없습니다 |

## 원칙

- **모르는 값은 비워 둡니다.** `""`, `null`, `[]` 또는 항목 자체를 생략하면 화면에 점선 ‘입력 예정’ 자리로 표시됩니다. 지어내지 않습니다.
- 프로젝트의 필수 값은 `id`, `title`, `year` 세 가지입니다.
- 사진은 `assets/photos/<프로젝트 id>/` 에 넣고 `cover`, `photos` 에 경로를 적습니다. 가로 1600px 안팎의 JPG/WebP 권장.
- **공개용 사진은 얼굴을 가립니다.** 원본은 그대로 두고 사본에서 가린 뒤 `face: "masked"`, 알아볼 얼굴이 없으면 `face: "none"`을 적습니다. 이 표시가 없는 사진은 화면에 나오지 않습니다.
- 자료를 넣은 뒤 `node tools/check-data.mjs`를 돌리면 빠진 사진, 잘못된 분류 값, 얼굴 확인이 안 된 사진을 알려 줍니다.
- 금액은 `budget`(만 원 단위 숫자)로 넣습니다. 화면에는 기본적으로 금액대만 보입니다(`site.js`의 `showBudget`).
- 분류 값(`category`, `type`, `role`, `partner`, `outcome`)은 `taxonomy.js`에 있는 key를 씁니다. 맞는 분류가 없으면 `taxonomy.js`에 먼저 추가합니다.

## 상황별 링크

아카이브 화면은 주소에 상태가 담깁니다. 미팅마다 링크를 미리 만들어 둘 수 있습니다.

```
index.html?v=outcome&f=partner:public        성과별로 묶고, 공공기관 프로젝트만
index.html?v=budget&f=category:edu,exhibit   금액대별로 묶고, 교육·전시만
index.html?v=year&ft=1                       연도별, 대표 프로젝트만
index.html?v=match&m=partner:public;category:edu;place:table   공공기관과 교육 이야기를 하는 미팅(6건)
```

`m` 오늘의 자리(`기준:값;…`, `place`는 자리) · `v` 묶는 기준 · `f` 조건(`기준:값,값;기준:값`) · `q` 검색어 · `ft=1` 대표만
