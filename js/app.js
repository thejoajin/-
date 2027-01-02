/* 화면 코드 — 내용은 전부 data/*.js 에서 읽습니다. 이 파일에는 문구·프로젝트 정보를 넣지 않습니다. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SITE = window.SITE || {}, TAX = window.TAXONOMY || { dimensions: [], presets: [] };
const PROJECTS = window.PROJECTS || [], STORY = window.STORY || [], OFFERS = window.OFFERS || [], FIT = window.FIT || {};
const REAL = PROJECTS.filter(p => !p.sample), isDraft = !REAL.length;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
const wide = () => innerWidth > 900;
gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ ease: "expo.out", duration: 1 });

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const has = v => !(v == null || v === "" || (Array.isArray(v) && !v.length));
const ph = (v, hint) => has(v) ? esc(v) : `<span class="ph">${esc(hint)}</span>`;   // 비어 있으면 '입력 예정' 자리
const fmt = (n, d = 0) => Number(n).toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
let curId = null;
const byId = id => PROJECTS.find(p => p.id === id);

/* ═════════ 분류(차원) 엔진 ═════════ */
const DIMS = TAX.dimensions.filter(d => !(d.auto === "budget" && SITE.showBudget === "hide"));
const DIM = Object.fromEntries(DIMS.map(d => [d.key, d]));
/* 오늘의 자리: 고른 조건과 몇 가지가 맞는지로 모읍니다 (거르지 않고 가까운 순서로) */
const MATCH = TAX.match ? { ...TAX.match, axes: TAX.match.axes.filter(a => DIM[a.dim]), places: TAX.match.places || [] } : null;
if (MATCH) DIM.match = { key: "match", auto: "match", label: "오늘의 자리", layout: "rows", desc: TAX.match.desc };
const picks = () => MATCH ? MATCH.axes.filter(a => state.match[a.dim]) : [];
const hitsOf = p => picks().filter(a => keysOf(p, DIM[a.dim]).includes(state.match[a.dim]));
const place = () => MATCH && MATCH.places.find(x => x.key === state.match.place);
const CATS = (DIM.category && DIM.category.values) || {};
const cat = p => CATS[p.category] || { label: "", color: "#e0672f", gallery: "mosaic", note: "" };
function keysOf(p, d) {
  if (d.auto === "match") return [String(hitsOf(p).length)];
  if (d.auto === "year") return p.year != null && p.year !== "" ? [String(p.year)] : [];
  if (d.auto === "budget") {
    if (p.budgetBand) return [p.budgetBand];
    if (typeof p.budget === "number") { const b = [...d.bands].sort((a, b) => a.max - b.max).find(b => p.budget < b.max); return b ? [b.key] : []; }
    return [];
  }
  const v = p[d.key]; return has(v) ? (Array.isArray(v) ? v : [v]).map(String) : [];
}
function labelOf(d, k) {
  if (k === "_none") return "미분류";
  if (d.auto === "match") { const n = picks().length; return !n ? "전체 프로젝트" : +k === n ? (n > 1 ? `${n}가지 모두 맞음` : "조건에 맞음") : +k ? `${k}가지 맞음` : "그 밖의 프로젝트"; }
  if (d.auto === "year") return k;
  if (d.auto === "budget") return (d.bands.find(b => b.key === k) || {}).label || k;
  return (d.values && d.values[k] && d.values[k].label) || k;
}
function orderOf(d, keys) {
  let o;
  if (d.auto === "year" || d.auto === "match") o = keys.filter(k => k !== "_none").sort((a, b) => b - a);
  else { const base = d.auto === "budget" ? d.bands.map(b => b.key) : Object.keys(d.values || {}); o = base.filter(k => keys.includes(k)).concat(keys.filter(k => k !== "_none" && !base.includes(k))); }
  return keys.includes("_none") ? o.concat("_none") : o;
}
const labelsOf = (p, key) => DIM[key] ? keysOf(p, DIM[key]).map(k => labelOf(DIM[key], k)) : [];
const won = v => v >= 10000 ? `${fmt(v / 10000, v % 10000 ? 1 : 0)}억 원` : `${fmt(v)}만 원`;

/* ═════════ 사진 · 표지 ═════════ */
/* 얼굴 확인이 끝난 사진(face: "none" | "masked")만 화면에 나옵니다. SITE.photoGate 를 false 로 두면 전부 보입니다. */
const photoObj = x => typeof x === "string" ? { src: x } : x;
const photoOk = o => !!(o && o.src) && !o.broken && (SITE.photoGate === false || o.face === "none" || o.face === "masked");
function photosOf(p) { const l = [], all = (p.photos || []).map(photoObj), cv = has(p.cover) ? photoObj(p.cover) : null;
  if (cv) { const same = all.find(o => o && o.src === cv.src); l.push(same ? { ...same, ...cv } : cv); }
  all.forEach(o => { if (o && o.src && !l.some(y => y.src === o.src)) l.push(o); });
  return l.filter(o => photoOk(o) && !badSrc.has(o.src)); }
const badSrc = new Set();
const imgTag = (o, alt) => `<img src="${esc(o.src)}" alt="${esc(alt)}"${has(o.focus) ? ` style="object-position:${esc(o.focus)}"` : ""} loading="lazy" decoding="async">`;
/* 사진이 없으면 분야별 무늬를 그립니다 (자리 표시) */
function art(p, i = 0) {
  const pics = photosOf(p);
  if (pics[i]) return imgTag(pics[i], pics[i].caption || `${p.title || "프로젝트"} 사진 ${i + 1}`);
  const c = cat(p).color || "#e0672f", kind = Math.max(0, Object.keys(CATS).indexOf(p.category)) % 5;
  let s = hash(p.id + ":" + i); const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let g = "";
  if (kind === 0) {           // 물레 자국 그릇
    const cx = 150 + r() * 100, h = 14 + Math.floor(r() * 6), w = .8 + r() * .5;
    for (let k = 0; k < h; k++) { const t = k / (h - 1), rad = (Math.sin(Math.pow(t, .8) * Math.PI) * 78 + 22 + (t > .85 ? 8 : 0)) * w; g += `<ellipse cx="${cx}" cy="${250 - t * 200}" rx="${rad}" ry="${rad * .16}" fill="none" stroke="${c}" stroke-width="${1 + (k % 3 === 0)}" opacity="${.35 + t * .6}"/>`; }
    g += `<circle cx="${cx + 110}" cy="${60 + r() * 40}" r="${10 + r() * 14}" fill="${c}"/>`;
  } else if (kind === 1) {    // 사람들 — 점의 격자
    for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { const on = r() > .45, rad = 6 + r() * 12; g += `<circle cx="${40 + x * 46}" cy="${44 + y * 53}" r="${rad}" fill="${on ? c : "none"}" stroke="${c}" stroke-width="1.2" opacity="${.3 + r() * .7}"/>`; }
  } else if (kind === 2) {    // 공간 — 원근선과 벽면
    const vx = 150 + r() * 100, vy = 120 + r() * 40;
    [[0, 0], [400, 0], [0, 300], [400, 300]].forEach(q => g += `<path d="M${q[0]} ${q[1]}L${vx} ${vy}" stroke="${c}" opacity=".35"/>`);
    for (let k = 1; k < 4; k++) { const f = k / 4, x0 = vx * f, y0 = vy * f, x1 = 400 - (400 - vx) * f, y1 = 300 - (300 - vy) * f; g += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="${c}" opacity="${.25 + f * .5}"/>`; }
    g += `<rect x="${40 + r() * 60}" y="${90 + r() * 30}" width="${50 + r() * 30}" height="${90 + r() * 30}" fill="${c}"/><rect x="${270 + r() * 40}" y="${70 + r() * 40}" width="60" height="44" fill="#f1ece2" opacity=".85"/>`;
  } else if (kind === 3) {    // 결과물 — 면의 겹침
    g += `<rect x="${40 + r() * 40}" y="${40 + r() * 30}" width="170" height="170" rx="${20 + r() * 60}" fill="${c}"/><circle cx="${260 + r() * 50}" cy="${160 + r() * 50}" r="${60 + r() * 30}" fill="#f1ece2" opacity=".92"/><rect x="${150 + r() * 40}" y="${170 + r() * 30}" width="120" height="84" fill="none" stroke="#f1ece2" stroke-width="1.5"/>`;
  } else {                    // 지역 — 능선
    for (let k = 0; k < 6; k++) { let d = `M0 ${300}`; const base = 110 + k * 30; for (let x = 0; x <= 400; x += 40) d += `L${x} ${base + Math.sin(x * .012 + k * 1.7 + r() * 2) * 28 - r() * 14}`; g += `<path d="${d}L400 300z" fill="${c}" opacity="${.14 + k * .13}"/>`; }
    g += `<circle cx="${290 + r() * 60}" cy="${50 + r() * 30}" r="16" fill="#f1ece2" opacity=".9"/>`;
  }
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="사진 자리"><rect width="400" height="300" fill="${i % 2 ? "#23201c" : "#1b1916"}"/>${g}</svg>`;
}

/* 파일이 없거나 깨진 사진은 깨진 그림 대신 무늬로 바꿉니다 */
document.addEventListener("error", e => { const im = e.target; if (!im || im.tagName !== "IMG") return; badSrc.add(im.getAttribute("src"));
  const host = im.closest("[data-id]"), p = byId(host && !host.closest(".sheet-next") ? host.dataset.id : curId), fig = im.closest("figure"), ch = im.closest(".chap-photo");
  if (ch) return ch.remove(); if (fig) return fig.remove(); if (p) im.outerHTML = art(p); else im.remove(); }, true);

/* ═════════ 숫자 카운트업 ═════════ */
function countTo(el, v, dur = 1.6) {
  const d = (String(v).split(".")[1] || "").length, o = { n: 0 };
  if (reduce) { el.textContent = fmt(v, d); return; }
  gsap.to(o, { n: v, duration: dur, ease: "power3.out", onUpdate: () => el.textContent = fmt(o.n, d) });
}
const kpiB = k => typeof k.value === "number"
  ? `<b><span data-count="${k.value}">0</span>${has(k.unit) ? `<small>${esc(k.unit)}</small>` : ""}</b>`
  : `<b>${ph(k.value, "—")}${has(k.unit) ? `<small>${esc(k.unit)}</small>` : ""}</b>`;
const runCounts = (root, dur) => $$("[data-count]", root).forEach(n => { if (n._done) return; n._done = 1; countTo(n, +n.dataset.count, dur); });

/* ═════════ 글자 쪼개기(단어 단위 등장) ═════════ */
function split(el) {
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) return f.appendChild(document.createTextNode(" ")); const w = document.createElement("span"); w.className = "w"; w.innerHTML = `<span class="wi">${esc(t)}</span>`; f.appendChild(w); });
      n.replaceWith(f);
    } else if (n.nodeType === 1 && n.tagName !== "BR" && !n.classList.contains("ph")) walk(n);
    else if (n.nodeType === 1 && n.classList.contains("ph")) { n.classList.add("wi"); const w = document.createElement("span"); w.className = "w"; n.replaceWith(w); w.appendChild(n); }
  });
  walk(el); return $$(".wi", el);
}

/* ═════════ 기본 문구 채우기 ═════════ */
document.title = has(SITE.brand) ? `${SITE.brand} · 회사 소개` : "회사 소개 · 아카이브";
$("#brand").innerHTML = ph(SITE.brand, "회사명");
$("#heroEyebrow").innerHTML = ph(SITE.identity, "한 줄 정체성 · 입력 예정");
$("#heroTitle").innerHTML = has(SITE.headline) ? SITE.headline : `<span class="ph">첫 화면 문구 · 입력 예정</span>`;
$("#heroLead").innerHTML = ph(SITE.lead, "회사 소개 2~3문장 — 누구와, 무엇을, 어떤 방식으로 하는지 · 입력 예정");
$("#ctaTitle").innerHTML = ph(SITE.closing, "마지막 문구 · 입력 예정");
$("#footBrand").innerHTML = `© ${ph(SITE.brand, "회사명")}`;
$("#draftPill").hidden = !isDraft; $("#draftPill").addEventListener("click", e => e.currentTarget.hidden = true);
{
  const c = SITE.contact || {}, rows = [["EMAIL", c.email, c.email && `mailto:${c.email}`], ["PHONE", c.phone, c.phone && `tel:${String(c.phone).replace(/[^\d+]/g, "")}`], ["ADDRESS", c.address]];
  $("#ctaRows").innerHTML = rows.map(([k, v, href]) => `<div><small>${k}</small>${href ? `<a href="${esc(href)}">${esc(v)}</a>` : `<span>${ph(v, "입력 예정")}</span>`}</div>`).join("")
    + `<div><small>LINKS</small>${(c.links || []).length ? c.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("<br>") : `<span class="ph">입력 예정</span>`}</div>`;
}

/* 띠 자막: 분류 이름들이 흐릅니다 */
{
  const items = Object.values(CATS).map(c => `<span style="--c:${c.color}">${esc(c.label)}</span>`).join("");
  $(".marquee-track").innerHTML = items ? items.repeat(6) : ""; if (!items) $("#marquee").remove();
}

/* ═════════ 대표 숫자 (정량) ═════════ */
function statValue(s) {
  if (s.value != null && s.value !== "") return s.value;
  if (!REAL.length || !s.auto) return null;
  if (s.auto === "projects") return REAL.length;
  if (s.auto === "years") { const ys = REAL.map(p => +p.year).filter(Boolean); return ys.length ? new Date().getFullYear() - Math.min(...ys) + 1 : null; }
  if (s.auto === "clients") { const n = new Set(REAL.map(p => p.client).filter(has)).size; return n || null; }
  if (s.auto.startsWith("kpi:")) { const u = s.auto.slice(4); let t = 0; REAL.forEach(p => (p.kpis || []).forEach(k => { if (k.unit === u && typeof k.value === "number") t += k.value; })); return +t.toFixed(2) || null; }
  return null;
}
const statsHTML = () => (SITE.stats || []).map(s => { const v = statValue(s);
  const len = v == null ? 0 : typeof v === "number" ? fmt(v).length : String(v).length;
  return `<div class="stat"${len > 4 ? ` style="--fit:${(4.4 / len).toFixed(2)}"` : ""}><div class="stat-n${v == null ? " empty" : ""}">${typeof v === "number" ? `<span data-count="${v}">0</span>` : `<span>${v == null ? "—" : esc(v)}</span>`}<small>${esc(s.unit || "")}</small></div><div class="stat-l">${esc(s.label)}</div></div>`; }).join("");
$("#stats").innerHTML = statsHTML();

/* ═════════ 현장의 말 (정성) ═════════ */
{
  const qs = REAL.filter(p => p.quote && has(p.quote.text));
  const card = p => `<button class="voice" data-id="${esc(p.id)}" data-cursor="보기"><q>${esc(p.quote.text)}</q><cite style="--c:${cat(p).color}"><i></i>${esc([p.quote.by, p.title].filter(has).join(" — "))}</cite></button>`;
  const ghost = t => `<div class="voice ghost">${t}</div>`;
  const ghosts = ["담당자·참여자의 한마디가 입력되면 이곳에 흐릅니다", "정성 성과 · 입력 예정", "현장의 말 · 입력 예정", "프로젝트마다 한 문장씩 — 누르면 해당 프로젝트로 이동합니다"];
  const fill = a => { let o = []; while (o.length < 8) o = o.concat(a); return o.join(""); };
  const rows = qs.length ? (qs.length > 5 ? [qs.filter((_, i) => i % 2 === 0), qs.filter((_, i) => i % 2)] : [qs]).map(r => fill(r.map(card))) : [fill(ghosts.map(ghost)), fill(ghosts.slice().reverse().map(ghost))];
  $("#voices").innerHTML = rows.map(r => `<div class="voices-row">${r}${r}</div>`).join("");
  $("#voices").addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) openDetail(b.dataset.id, b); });
}

/* ═════════ 이야기 ═════════ */
const KIND = {
  "도자": { label: "도자기", shapes: ["lump", "vase"], text: "흙을 처음 만진 계기, 배운 곳, 작업의 방향 · 입력 예정" },
  "강의": { label: "강사", shapes: ["many"], text: "강의를 시작한 계기와 대상, 출강 기관·과목 · 입력 예정" },
  "경험": { label: "다양한 경험", shapes: ["orbit"], text: "기획·운영 등 영역을 넓힌 경험 · 입력 예정" },
  "회사": { label: "회사", shapes: ["bowl"], text: "회사를 세운 이유와 지금 하는 일 · 입력 예정" }
};
{
  const seen = {};
  $("#storyList").innerHTML = STORY.map((s, i) => { const k = KIND[s.kind] || { label: s.kind || "", shapes: ["moon"], text: "내용 · 입력 예정" }; const n = seen[s.kind] = (seen[s.kind] || 0) + 1; s._shape = k.shapes[(n - 1) % k.shapes.length]; s._label = k.label;
    return `<article class="chap" data-i="${i}">
      <div class="chap-when" data-r>${ph(s.when, "연도 · 입력 예정")}</div>
      <div class="chap-tag" data-r><i></i>${esc(k.label)}</div>
      <h3 data-r>${ph(s.title, `${k.label} 이야기 — 제목 입력 예정`)}</h3>
      <p class="chap-text" data-r>${ph(s.text, k.text)}</p>
      <ul data-r>${(has(s.points) ? s.points : [null]).map(x => `<li>${ph(x, "주요 이력 · 입력 예정")}</li>`).join("")}</ul>
      <div class="chap-lesson" data-r><b>남긴 것</b><span>${ph(s.lesson, "이 시기가 지금의 일에 남긴 것 · 입력 예정")}</span></div>
      ${photoOk(photoObj(s.photo)) ? `<div class="chap-photo" data-r>${imgTag(photoObj(s.photo), s.photo.caption || s.title || "")}</div>` : ""}
    </article>`; }).join("");
  $("#storyTotal").textContent = String(STORY.length).padStart(2, "0");
}

/* ═════════ 대표 프로젝트 ═════════ */
const sortP = (a, b) => (b.year || 0) - (a.year || 0) || (!!b.featured - !!a.featured) || PROJECTS.indexOf(a) - PROJECTS.indexOf(b);
{
  let list = PROJECTS.filter(p => p.featured); if (!list.length) list = [...PROJECTS].sort(sortP).slice(0, 5);
  $("#featTrack").innerHTML = list.map((p, i) => { const k = (p.kpis || [])[0], c = cat(p);
    return `<button class="fp" data-id="${esc(p.id)}" data-cursor="보기">
      <div class="fp-pic"><span class="fp-no">${String(i + 1).padStart(2, "0")}</span>${has(c.label) ? `<span class="fp-cat" style="--c:${c.color}"><i></i>${esc(c.label)}</span>` : ""}<div>${art(p)}</div></div>
      <div class="fp-meta"><div><h3>${ph(p.title, "프로젝트명 · 입력 예정")}</h3><p class="fp-sub">${[p.year, has(p.client) ? esc(p.client) : `<span class="ph">발주·협업 기관</span>`].filter(has).join(" · ")}</p></div>
      <div class="fp-kpi">${k ? `${kpiB(k)}<span>${esc(k.label || "")}</span>` : `<span class="ph">대표 성과 · 입력 예정</span>`}</div></div>
    </button>`; }).join("") + `<div class="fp-end"><p>전체 프로젝트는<br>아카이브에서<br>기준별로 모아 봅니다</p><a class="btn btn-solid magnetic" href="#archive" data-go="#archive"><span>아카이브로</span><b>↘</b></a></div>`;
  $("#featTrack").addEventListener("click", e => { const b = e.target.closest(".fp"); if (b) openDetail(b.dataset.id, $(".fp-pic", b)); });
}

/* ═════════ 아카이브 ═════════ */
const state = { view: DIMS[0] ? DIMS[0].key : "", filters: {}, q: "", featured: false, match: {} };
function readURL() {
  const u = new URLSearchParams(location.search);
  if (DIM[u.get("v")]) state.view = u.get("v");
  (u.get("f") || "").split(";").forEach(s => { const [k, v] = s.split(":"); if (DIM[k] && v) state.filters[k] = v.split(","); });
  if (MATCH) (u.get("m") || "").split(";").forEach(s => { const [k, v] = s.split(":"); if (v && (k === "place" ? MATCH.places.some(x => x.key === v) : MATCH.axes.some(a => a.dim === k))) state.match[k] = v; });
  state.q = u.get("q") || ""; state.featured = u.get("ft") === "1";
}
function writeURL() {
  const u = new URLSearchParams(); u.set("v", state.view);
  const f = Object.entries(state.filters).filter(([, v]) => v.length).map(([k, v]) => `${k}:${v.join(",")}`).join(";");
  if (f) u.set("f", f); const m = Object.entries(state.match).filter(([, v]) => v).map(([k, v]) => `${k}:${v}`).join(";"); if (m) u.set("m", m); if (state.q) u.set("q", state.q); if (state.featured) u.set("ft", "1");
  try { history.replaceState(null, "", location.pathname + "?" + u.toString().replace(/%3A/g, ":").replace(/%2C/g, ",").replace(/%3B/g, ";")); } catch (e) {}
}
readURL();
const matches = (p, filters) => Object.entries(filters).every(([k, vals]) => !vals.length || !DIM[k] || keysOf(p, DIM[k]).some(v => vals.includes(v)));
const hay = p => [p.title, p.client, p.summary, p.year, p.period, ...(p.tags || []), ...DIMS.flatMap(d => labelsOf(p, d.key))].filter(has).join(" ").toLowerCase();
function visible() { const q = state.q.trim().toLowerCase(); return PROJECTS.filter(p => (!state.featured || p.featured) && matches(p, state.filters) && (!q || hay(p).includes(q))); }
function groupsOf(list) {
  const d = DIM[state.view], m = new Map();
  list.forEach(p => { const k = keysOf(p, d)[0] || "_none"; (m.get(k) || m.set(k, []).get(k)).push(p); });
  return orderOf(d, [...m.keys()]).map(k => { const items = m.get(k).sort(sortP), ys = items.map(p => p.year).filter(Boolean);
    let sub = `${items.length}건`; if (d.auto !== "year" && ys.length) { const a = Math.min(...ys), b = Math.max(...ys); sub += ` · ${a === b ? a : a + "–" + b}`; }
    if (SITE.showBudget === "exact") { const t = items.reduce((s, p) => s + (typeof p.budget === "number" ? p.budget : 0), 0); if (t) sub += ` · 합계 ${won(t)}`; }
    return { key: k, label: labelOf(d, k), color: d.values && d.values[k] && d.values[k].color, sub, items }; });
}

const stage = $("#stage"), cards = new Map(); let labels = [], arrTL = null;
PROJECTS.forEach(p => {
  const el = document.createElement("button"), k = (p.kpis || [])[0], c = cat(p);
  el.className = "card"; el.type = "button"; el.dataset.id = p.id; el.dataset.cursor = "보기"; el.style.setProperty("--c", c.color || "#e0672f");
  el.innerHTML = `<div class="card-cover">${art(p)}${p.year ? `<span class="card-yr">${esc(p.year)}</span>` : ""}${p.sample ? `<span class="card-s">예시 자리</span>` : ""}</div>
    <div class="card-body"><div class="card-t">${ph(p.title, "프로젝트명 · 입력 예정")}</div><div class="card-c">${[has(p.client) ? esc(p.client) : "", esc(c.label)].filter(Boolean).join(" · ")}</div>
    <div class="card-m" hidden></div>
    ${k && has(k.value) ? `<div class="card-k"><b>${typeof k.value === "number" ? fmt(k.value, (String(k.value).split(".")[1] || "").length) : esc(k.value)}</b>${esc((k.unit || "") + " " + (k.label || ""))}</div>` : ""}</div>`;
  el._on = false; stage.appendChild(el); cards.set(p.id, el);
});
stage.addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openDetail(c.dataset.id, c); });

/* 위치 계산 → { pos: Map(id → {x,y,w,h,compact,rot}), labs, H } */
function compute(list) {
  const W = stage.clientWidth, d = DIM[state.view], gs = groupsOf(list), pos = new Map(), labs = []; let H = 0;
  if (d.layout === "rows") {
    const narrow = W < 760, lx = narrow ? 0 : Math.min(320, W * .24), gap = 16, cols = Math.max(narrow ? 2 : 1, Math.floor((W - lx + gap) / 250)), w = (W - lx - gap * (cols - 1)) / cols, h = w * (narrow ? 1.42 : 1.14); let y = 18;
    gs.forEach(g => { labs.push({ x: 0, y, w: W, name: g.label, sub: g.sub, color: g.color, cls: "big" + (d.auto === "year" ? "" : " txt"), line: true, maxw: narrow ? W : lx - 24 });
      if (narrow) y += d.auto === "year" ? 104 : 84;
      g.items.forEach((p, i) => pos.set(p.id, { x: lx + (i % cols) * (w + gap), y: y + Math.floor(i / cols) * (h + gap), w, h }));
      y += Math.max(Math.ceil(g.items.length / cols) * (h + gap), narrow ? 0 : 130) + 50; });
    H = y - 30;
  } else {
    const cc = W < 680 ? 1 : W < 1150 ? 2 : 3, cg = clamp(W * .035, 24, 56), cw = (W - cg * (cc - 1)) / cc, inner = cw < 330 ? 3 : cw < 560 ? 3 : 4, tg = 8, tw = (cw - tg * (inner - 1)) / inner, th = tw * .86, colY = Array(cc).fill(18);
    gs.forEach(g => { const c = colY.indexOf(Math.min(...colY)), x0 = c * (cw + cg), y0 = colY[c];
      labs.push({ x: x0, y: y0, w: cw, name: g.label, sub: g.sub, color: g.color, cls: "", line: true, maxw: cw });
      g.items.forEach((p, i) => pos.set(p.id, { x: x0 + (i % inner) * (tw + tg), y: y0 + 74 + Math.floor(i / inner) * (th + tg), w: tw, h: th, compact: true, rot: ((hash(p.id) % 5) - 2) * .5 }));
      colY[c] += 74 + Math.ceil(g.items.length / inner) * (th + tg) + 54; });
    H = Math.max(...colY) - 30;
  }
  return { pos, labs, H: Math.max(H, 160), order: gs.flatMap(g => g.items.map(p => p.id)) };
}
function makeLabels(labs, delay) {
  labs.forEach((l, i) => { const el = document.createElement("div"); el.className = "glabel " + l.cls; el.style.maxWidth = l.maxw + "px";
    el.innerHTML = `${l.line ? `<i class="glabel-line" style="width:${l.w}px"></i>` : ""}<div class="glabel-n">${l.color ? `<i style="background:${l.color}"></i>` : ""}<span>${esc(l.name)}</span></div><div class="glabel-s">${esc(l.sub)}</div>`;
    stage.appendChild(el); labels.push(el); gsap.set(el, { x: l.x, y: l.y });
    if (reduce) return;
    gsap.from(el.children, { opacity: 0, y: 26, duration: .9, stagger: .06, delay: delay + i * .05 });
    if (l.line) gsap.fromTo(el.firstElementChild, { scaleX: 0, opacity: 1, y: 0 }, { scaleX: 1, duration: 1.2, ease: "expo.inOut", delay: delay + i * .05, overwrite: true }); });
}
function markHits() { const on = state.view === "match" && picks().length; cards.forEach((el, id) => { const m = $(".card-m", el), h = on ? hitsOf(byId(id)) : []; m.hidden = !h.length; m.textContent = h.map(a => labelOf(DIM[a.dim], state.match[a.dim])).join(" · "); }); }
function setCompact(L) { markHits(); cards.forEach((el, id) => { const t = L.pos.get(id); if (t) el.classList.toggle("compact", !!t.compact); }); }

/* 모였다가(gather) → 새 기준으로 흩어지기 */
function arrange(gather) {
  const list = visible(), L = compute(list), W = stage.clientWidth, d = DIM[state.view];
  if (arrTL) arrTL.kill();
  labels.forEach(l => { gsap.killTweensOf([l, ...l.children]); gather && !reduce ? gsap.to(l, { opacity: 0, duration: .25, onComplete: () => l.remove() }) : l.remove(); }); labels = [];
  $("#arcEmpty").hidden = list.length > 0;
  updateBar(list.length, d);
  const r0 = stage.getBoundingClientRect(), top = r0.top - focusDelta, inView = top < innerHeight * .9 && r0.bottom - focusDelta > innerHeight * .1; focusDelta = 0;
  const done = () => { ScrollTrigger.refresh(); };

  if (reduce || !gather || !inView) {
    const dur = reduce || gather === 0 ? 0 : .8;
    setCompact(L);
    cards.forEach((el, id) => { const t = L.pos.get(id);
      if (!t) { el._on = false; el.tabIndex = -1; el.style.pointerEvents = "none"; gsap.to(el, { scale: .6, opacity: 0, duration: dur * .5, overwrite: true }); return; }
      if (!el._on) gsap.set(el, { x: t.x, y: t.y + 40, width: t.w, height: t.h, scale: .8, opacity: 0 });
      el._on = true; el.tabIndex = 0; el.style.pointerEvents = ""; el.style.zIndex = "";
      gsap.to(el, { x: t.x, y: t.y, width: t.w, height: t.h, rotation: t.rot || 0, scale: 1, opacity: 1, duration: dur, overwrite: true }); });
    gsap.to(stage, { height: L.H, duration: dur, overwrite: true, onComplete: done });
    makeLabels(L.labs, dur * .3);
    return;
  }

  const tl = arrTL = gsap.timeline({ onComplete: done });
  const cx = W / 2, cy = clamp((Math.max(top, 0) + innerHeight) / 2 - top, 150, Math.max(150, stage.offsetHeight - 150)); let n = 0;
  cards.forEach((el, id) => {
    const t = L.pos.get(id);
    if (!t) { if (el._on) tl.to(el, { scale: 0, opacity: 0, duration: .4, ease: "power2.in", overwrite: true }, 0); el._on = false; el.tabIndex = -1; el.style.pointerEvents = "none"; return; }
    const a = n * 2.39996, rr = 8 + Math.sqrt(n) * 17, bw = el.offsetWidth || t.w, bh = el.offsetHeight || t.h, px = cx - bw / 2 + Math.cos(a) * rr, py = cy - bh / 2 + Math.sin(a) * rr * .7, rot = ((hash(id + state.view) % 60) - 30);
    if (!el._on) gsap.set(el, { x: px, y: py, width: t.w, height: t.h, scale: 0, opacity: 0, rotation: rot });
    el._on = true; el.tabIndex = 0; el.style.pointerEvents = ""; el.style.zIndex = 10 + n; n++;
    tl.to(el, { x: px, y: py, scale: clamp(150 / bw, .3, .62), opacity: 1, rotation: rot, duration: .62, ease: "power3.inOut", overwrite: true }, (hash(id) % 100) / 100 * .16);
  });
  tl.add(() => { setCompact(L); makeLabels(L.labs, .15); }, .8);
  tl.to(stage, { height: L.H, duration: 1, ease: "expo.inOut" }, .55);
  L.order.forEach((id, i) => { const el = cards.get(id), t = L.pos.get(id);
    tl.to(el, { x: t.x, y: t.y, width: t.w, height: t.h, scale: 1, rotation: t.rot || 0, duration: 1.1, ease: "expo.out", onComplete: () => el.style.zIndex = "" }, .82 + i * (.5 / Math.max(L.order.length, 12))); });
}

/* 도구 막대 */
const tabs = $("#tabs"), pill = $("#tabsPill");
tabs.insertAdjacentHTML("beforeend", DIMS.map(d => `<button role="tab" data-v="${d.key}" data-cursor="모으기">${esc(d.label)}</button>`).join(""));
$("#presets").innerHTML = (TAX.presets || []).map((p, i) => `<button class="chip" data-i="${i}" data-cursor="모으기">${esc(p.label)}</button>`).join("");
const countFor = (d, k) => PROJECTS.filter(p => keysOf(p, d).includes(k)).length;
$("#filters").innerHTML = DIMS.map(d => { const keys = orderOf(d, [...new Set(PROJECTS.flatMap(p => keysOf(p, d)))]);
  return keys.length ? `<div class="fl" data-k="${d.key}"><button type="button" aria-expanded="false">${esc(d.label.replace(/별$/, ""))}<em hidden></em></button><div class="fl-pop">${keys.map(k => `<button class="chip" data-val="${esc(k)}" aria-pressed="false">${esc(labelOf(d, k))}<small>${countFor(d, k)}</small></button>`).join("")}</div></div>` : ""; }).join("")
  + (PROJECTS.some(p => p.featured) ? `<button class="chip" id="ftChip" aria-pressed="false">대표 프로젝트만</button>` : "");
if (MATCH) {
  const sel = (k, label, opts) => `<label class="pick"><small>${esc(label)}</small><select data-k="${k}"><option value="">상관없음</option>${opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("")}</select></label>`;
  $("#match").innerHTML = MATCH.axes.map(a => { const d = DIM[a.dim], keys = d.auto === "budget" ? d.bands.map(b => b.key) : d.auto === "year" ? orderOf(d, [...new Set(PROJECTS.flatMap(p => keysOf(p, d)))]) : Object.keys(d.values || {}); return sel(a.dim, a.label, keys.filter(k => !(a.skip || []).includes(k)).map(k => [k, labelOf(d, k)])); }).join("")
    + (MATCH.places.length ? sel("place", "자리", MATCH.places.map(x => [x.key, x.label])).replace("상관없음", "정하지 않음") : "");
  $("#match").addEventListener("change", e => { const s = e.target.closest("select"); if (!s) return; const match = { ...state.match, [s.dataset.k]: s.value };
    if (s.dataset.k === "place") { state.match = match; return updateBar(visible().length, DIM[state.view]); }
    const any = Object.entries(match).some(([k, v]) => k !== "place" && v);
    apply({ match, view: any ? "match" : DIMS[0].key });
    if (any && stage.getBoundingClientRect().top > innerHeight * .8) { const g = groupsOf(visible())[0]; if (g) toast(+g.key ? `${g.label} · ${g.items.length}건` : "맞는 프로젝트가 아직 없습니다"); } });
} else $("#matchRow").remove();
const normF = f => JSON.stringify(Object.entries(f || {}).filter(([, v]) => v && v.length).map(([k, v]) => [k, [...v].sort()]).sort());
function updateBar(n, d) {
  $$("button", tabs).forEach(b => b.setAttribute("aria-selected", b.dataset.v === state.view));
  const act = $(`button[data-v="${state.view}"]`, tabs); pill.style.opacity = act ? 1 : 0; if (act) Object.assign(pill.style, { left: act.offsetLeft + "px", top: act.offsetTop + "px", width: act.offsetWidth + "px", height: act.offsetHeight + "px" });
  $$("#presets .chip").forEach(b => { const p = TAX.presets[b.dataset.i]; b.setAttribute("aria-pressed", p.view === state.view && normF(p.filters) === normF(state.filters) && !!p.featured === state.featured && !state.q); });
  $$("#filters .fl").forEach(fl => { const sel = state.filters[fl.dataset.k] || []; fl.classList.toggle("has", sel.length > 0); const em = $("em", fl); em.hidden = !sel.length; em.textContent = sel.length; $$(".chip", fl).forEach(c => c.setAttribute("aria-pressed", sel.includes(c.dataset.val))); });
  const ft = $("#ftChip"); if (ft) ft.setAttribute("aria-pressed", state.featured);
  const any = normF(state.filters) !== "[]" || state.q || state.featured; $("#resetBtn").hidden = !any && !Object.values(state.match).some(Boolean);
  $$("#match select").forEach(s => { s.value = state.match[s.dataset.k] || ""; s.parentElement.classList.toggle("has", !!s.value); });
  $("#match").classList.toggle("on", state.view === "match");
  const nEl = $("#arcN"), o = { v: +nEl.textContent || 0 }; gsap.to(o, { v: n, duration: reduce ? 0 : .8, ease: "power2.out", onUpdate: () => nEl.textContent = Math.round(o.v) });
  $("#arcDesc").textContent = `건${any ? ` / 전체 ${PROJECTS.length}건` : ""} — ${d.label}로 묶음. ${d.desc || ""}`;
  if ($("#q").value !== state.q) $("#q").value = state.q;
  writeURL();
}
/* 기준을 바꿀 때 카드 무대가 화면에 잘 보이도록 도구 막대를 화면 위쪽에 맞춥니다 */
let focusDelta = 0;
function focusStage() {
  if (state.view === "match" && !wide()) return;      // 휴대폰에서는 이어서 고를 수 있게 그 자리에 둡니다
  const b = $(state.view === "match" ? "#matchRow" : ".arc-bar").getBoundingClientRect(), s = stage.getBoundingClientRect(), d = b.top - 84;
  if (overlay.classList.contains("on") || (s.top < innerHeight * .46 && b.top > 0) || Math.abs(d) < 30) return;
  focusDelta = d;
  if (lenis) lenis.scrollTo(scrollY + d, { duration: .8, force: true }); else scrollTo(0, scrollY + d);
}
function apply(patch, gather = true) { Object.assign(state, patch); if (gather) focusStage(); arrange(gather); }
tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b && b.dataset.v !== state.view) apply({ view: b.dataset.v }); });
$("#presets").addEventListener("click", e => { const b = e.target.closest(".chip"); if (!b) return; const p = TAX.presets[b.dataset.i]; apply({ view: DIM[p.view] ? p.view : state.view, filters: JSON.parse(JSON.stringify(p.filters || {})), featured: !!p.featured, q: "" }); });
$("#filters").addEventListener("click", e => {
  if (e.target.closest("#ftChip")) return apply({ featured: !state.featured });
  const fl = e.target.closest(".fl"); if (!fl) return; const chip = e.target.closest(".fl-pop .chip");
  if (chip) { const k = fl.dataset.k, cur = new Set(state.filters[k] || []); cur.has(chip.dataset.val) ? cur.delete(chip.dataset.val) : cur.add(chip.dataset.val); return apply({ filters: { ...state.filters, [k]: [...cur] } }); }
  const open = !fl.classList.contains("open"); $$("#filters .fl").forEach(x => { x.classList.remove("open"); x.firstElementChild.setAttribute("aria-expanded", "false"); }); if (open) { fl.classList.add("open"); fl.firstElementChild.setAttribute("aria-expanded", "true"); }
});
document.addEventListener("click", e => { if (!e.target.closest(".fl")) $$("#filters .fl.open").forEach(x => x.classList.remove("open")); });
let qT; $("#q").addEventListener("input", e => { clearTimeout(qT); qT = setTimeout(() => apply({ q: e.target.value }, false), 180); });
$("#resetBtn").addEventListener("click", () => apply({ filters: {}, q: "", featured: false, match: {}, view: state.view === "match" ? DIMS[0].key : state.view }));
$("#copyBtn").addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href); toast("이 화면의 링크를 복사했습니다"); } catch (e) { toast("주소창의 주소를 복사해 쓰세요"); } });
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2200); }

/* ═════════ 함께 할 일 ═════════ */
$("#offers").innerHTML = OFFERS.map((o, i) => { const n = PROJECTS.filter(p => matches(p, o.proof || {})).length;
  return `<div class="offer" data-r><div class="offer-no">${String(i + 1).padStart(2, "0")}</div>
    <div><h3>${ph(o.title, `제안 ${i + 1} · 입력 예정`)}</h3><p class="offer-text">${ph(o.text, "어떤 문제를 어떻게 풀어 주는지 · 입력 예정")}</p></div>
    <dl><dt>맞는 곳</dt><dd>${ph(o.who, "입력 예정")}</dd><dt>결과물</dt><dd>${ph(o.out, "입력 예정")}</dd><dt>기간</dt><dd>${ph(o.period, "입력 예정")}</dd></dl>
    <button class="btn magnetic" data-i="${i}" data-cursor="모으기"><span>근거 프로젝트 ${n}건</span><b>↗</b></button></div>`; }).join("");
$("#offers").addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (!b) return;
  Object.assign(state, { filters: JSON.parse(JSON.stringify(OFFERS[b.dataset.i].proof || {})), q: "", featured: false }); arrange(0);
  go("#archive", regather); });
const fitCol = (k, t, list) => `<div data-r><h4>${k}<b>${t}</b></h4>${has(list) ? `<ul>${list.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<ul><li><span class="ph">입력 예정</span></li></ul>`}</div>`;
$("#fit").innerHTML = fitCol("개인으로", "이 사람과", FIT.person) + fitCol("조직으로", "이 회사와", FIT.company);

/* ═════════ 프로젝트 상세 ═════════ */
const overlay = $("#overlay"), sheet = $("#sheet"); let lastFocus;
function openDetail(id, fromEl) {
  const p = byId(id); if (!p) return; const c = cat(p), pics = photosOf(p), list = visible(), ord = groupsOf(list.includes(p) ? list : PROJECTS).flatMap(g => g.items), ix = ord.indexOf(p);
  const prev = ord[ix - 1], next = ord[ix + 1], rel = PROJECTS.filter(o => o.category === p.category && o !== p).sort(sortP).slice(0, 4);
  if (!overlay.classList.contains("on")) lastFocus = document.activeElement; curId = id;
  const fact = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : "";
  const bud = SITE.showBudget === "hide" ? "" : SITE.showBudget === "exact" && typeof p.budget === "number" ? won(p.budget) : labelsOf(p, "budget").map(esc).join("");
  const galN = pics.length ? pics.length : p.sample ? 6 : 0;
  sheet.innerHTML = `
    <button class="sheet-x" aria-label="닫기" data-cursor="닫기">✕</button>
    <div class="sheet-top"><div class="sheet-art">${art(p)}</div>
      <div class="sheet-head"><p class="eyebrow">${[p.year, has(p.client) ? esc(p.client) : ""].filter(has).join(" · ")}</p><h2>${ph(p.title, "프로젝트명 · 입력 예정")}</h2></div></div>
    <div class="sheet-in">
      <div class="sheet-intro">
        <dl class="facts" data-a>${fact("기간", esc(p.period || p.year || ""))}${fact("발주·협업", has(p.client) ? esc(p.client) : `<span class="ph">입력 예정</span>`)}${fact("항목", has(c.label) ? `<i style="background:${c.color}"></i>${esc(c.label)}` : "")}${fact("성격", labelsOf(p, "type").map(esc).join(", "))}${fact("역할", labelsOf(p, "role").map(esc).join(", "))}${fact("함께한 곳", labelsOf(p, "partner").map(esc).join(", "))}${fact("성과 유형", labelsOf(p, "outcome").map(esc).join(", "))}${fact("금액대", bud)}</dl>
        <div data-a><p class="sheet-sum">${ph(p.summary, "무엇을, 왜, 어떻게 했는지 2~3문장 · 입력 예정")}</p>${has(p.tags) ? `<div class="tags">${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}
        ${has(p.links) ? `<div class="links">${p.links.map(l => `<a class="btn btn-ink" href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><b>↗</b></a>`).join("")}</div>` : ""}</div>
      </div>
      <h4 style="margin-top:clamp(40px,7vh,80px)">정량 성과</h4>
      ${has(p.kpis) ? `<div class="kpis" style="margin-top:0">${p.kpis.map(k => `<div class="kpi">${kpiB(k)}<span>${esc(k.label || "")}</span></div>`).join("")}</div>` : `<span class="ph-block" style="margin-bottom:clamp(40px,7vh,80px)">숫자로 말할 수 있는 성과(참여 인원·만족도·매출·조회 등)가 입력되면 큰 숫자로 표시됩니다</span>`}
      <div class="two">
        <div><h4>정성 성과</h4>${has(p.quals) ? `<ul class="quals">${p.quals.map(q => `<li>${esc(q)}</li>`).join("")}</ul>` : `<span class="ph-block">후속 사업 연결·참여자 변화 같은 숫자 밖의 성과 · 입력 예정</span>`}</div>
        <div><h4>현장의 말</h4>${p.quote && has(p.quote.text) ? `<blockquote>${esc(p.quote.text)}${has(p.quote.by) ? `<cite>${esc(p.quote.by)}</cite>` : ""}</blockquote>` : `<span class="ph-block">담당자·참여자 한마디 · 입력 예정</span>`}</div>
      </div>
      <h4 class="gal-h">사진${has(c.note) ? ` — ${esc(c.note)}` : ""}</h4>
      ${galN ? `<div class="gal ${esc(c.gallery || "mosaic")}">${Array.from({ length: galN }, (_, i) => `<figure${pics[i] ? ` data-zoom="${i}" tabindex="0" role="button" aria-label="사진 크게 보기" data-cursor="크게"` : ""}>${art(p, i)}${pics[i] && has(pics[i].caption) ? `<figcaption>${esc(pics[i].caption)}</figcaption>` : ""}</figure>`).join("")}</div>` : `<span class="ph-block">사진 · 입력 예정</span>`}
      ${rel.length ? `<h4 class="gal-h">같은 항목의 프로젝트</h4><div class="rel">${rel.map(o => `<button data-id="${esc(o.id)}"><span class="rel-pic">${art(o)}</span><span><b>${ph(o.title, "입력 예정")}</b><small>${[o.year, esc(o.client)].filter(has).join(" · ")}</small></span></button>`).join("")}</div>` : ""}
      <div class="sheet-next">${prev ? `<button data-id="${esc(prev.id)}"><small>← 이전</small>${ph(prev.title, "프로젝트 · 입력 예정")}</button>` : "<span></span>"}${next ? `<button data-id="${esc(next.id)}"><small>다음 →</small>${ph(next.title, "프로젝트 · 입력 예정")}</button>` : "<span></span>"}</div>
    </div>`;
  const first = !overlay.classList.contains("on");
  overlay.classList.add("on"); overlay.scrollTop = 0; lenis && lenis.stop(); document.documentElement.style.overflow = "hidden";
  $(".sheet-x", sheet).focus({ preventScroll: true });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { runCounts(e.target); io.unobserve(e.target); } }), { root: overlay, threshold: .3 });
  $$(".kpis", sheet).forEach(k => io.observe(k));
  if (reduce) return;
  gsap.killTweensOf(sheet);
  const r = first && fromEl ? fromEl.getBoundingClientRect() : null;
  if (r) gsap.fromTo(sheet, { clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${Math.max(sheet.offsetHeight - r.bottom, 0)}px ${r.left}px round 18px)`, opacity: 1, y: 0 }, { clipPath: `inset(0px 0px 0px 0px round 0px)`, duration: .95, ease: "expo.inOut", clearProps: "clipPath" });
  else gsap.fromTo(sheet, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .7 });
  gsap.fromTo($(".sheet-art", sheet), { scale: 1.25 }, { scale: 1, duration: 1.8, ease: "expo.out" });
  gsap.from(split($(".sheet-head h2", sheet)), { yPercent: 115, duration: 1.1, stagger: .05, delay: r ? .5 : .2 });
  gsap.from($$(".sheet-head .eyebrow,[data-a]", sheet), { opacity: 0, y: 30, duration: 1, stagger: .1, delay: r ? .65 : .3 });
}
/* 사진 크게 보기 */
const zoom = $("#zoom"); let zPics = [], zI = 0, zFrom;
function zoomShow(i, dir) { zI = (i + zPics.length) % zPics.length; const o = zPics[zI];
  $("img", zoom).src = o.src; $("img", zoom).alt = o.caption || "사진"; $("p", zoom).innerHTML = `<b>${zI + 1} / ${zPics.length}</b>${esc(o.caption || "")}`;
  if (!reduce) gsap.fromTo($("img", zoom), { opacity: 0, x: dir * 60, scale: dir ? 1 : .94 }, { opacity: 1, x: 0, scale: 1, duration: .6, overwrite: true }); }
function zoomOpen(fig) { zPics = photosOf(byId(curId)); zFrom = fig; zoom.classList.toggle("one", zPics.length < 2); zoom.classList.add("on"); zoomShow(+fig.dataset.zoom, 0); $(".zoom-x", zoom).focus({ preventScroll: true }); }
function zoomClose() { zoom.classList.remove("on"); $("img", zoom).removeAttribute("src"); zFrom && zFrom.focus({ preventScroll: true }); }
zoom.addEventListener("click", e => { const b = e.target.closest("[data-z]"); b ? zoomShow(zI + +b.dataset.z, +b.dataset.z) : zoomClose(); });
overlay.addEventListener("click", e => { const f = e.target.closest("[data-zoom]"); if (f) zoomOpen(f); });
overlay.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-zoom]")) { e.preventDefault(); zoomOpen(e.target); } });
function closeDetail() {
  if (!overlay.classList.contains("on")) return;
  const end = () => { overlay.classList.remove("on"); sheet.innerHTML = ""; gsap.set(sheet, { clearProps: "all" }); document.documentElement.style.overflow = ""; lenis && lenis.start(); lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true }); };
  reduce ? end() : gsap.to(sheet, { opacity: 0, y: 50, duration: .4, ease: "power2.in", onComplete: end });
}
overlay.addEventListener("click", e => { if (e.target.closest(".sheet-x")) return closeDetail(); const b = e.target.closest("button[data-id]"); if (b) openDetail(b.dataset.id); });
overlay.addEventListener("scroll", () => { const t = $(".sheet-art", sheet); if (t && !reduce) t.style.translate = `0 ${overlay.scrollTop * .25}px`; }, { passive: true });

/* ═════════ 발표 모드 — 지금 보고 있는 묶음·조건 그대로 슬라이드가 됩니다 ═════════ */
const deck = $("#deck"); let slides = [], cur = 0, deckT0 = 0, deckTick, idleT;
function buildDeck() {
  /* 오늘의 자리로 모은 상태면 맞는 사례부터, 고른 자리에 맞는 수만큼만 담습니다. 조건 이름은 슬라이드에 적지 않습니다. */
  const d = DIM[state.view], isM = state.view === "match", lim = (place() || {}).limit || Infinity; let gs = groupsOf(visible()), left = lim;
  if (isM && picks().length && gs.some(g => +g.key)) gs = gs.filter(g => +g.key);
  gs = gs.map(g => { const items = g.items.slice(0, left); left -= items.length; return { ...g, items }; }).filter(g => g.items.length);
  const noCover = isM || lim !== Infinity, brand = ph(SITE.brand, "회사명");
  let h = `<section class="slide s-title"><p class="eyebrow" data-a>${brand}${has(SITE.identity) ? ` — ${esc(SITE.identity)}` : ""}</p><h2 data-a>${has(SITE.headline) ? SITE.headline : brand}</h2>${has(SITE.lead) ? `<p data-a>${esc(SITE.lead)}</p>` : ""}</section>`;
  h += `<section class="slide s-stats"><p class="eyebrow" data-a><b>Proof</b>정량 성과</p><div class="stats" data-a>${statsHTML()}</div></section>`;
  gs.forEach((g, gi) => {
    if (!noCover) h += `<section class="slide s-group"><p class="eyebrow" data-a>${esc(d.label)} · ${gi + 1} / ${gs.length}</p><h2 data-a>${esc(g.label)}</h2><p data-a>${esc(g.sub)}</p><div class="g-thumbs" data-a>${g.items.slice(0, 8).map(p => `<div>${art(p)}</div>`).join("")}</div></section>`;
    g.items.forEach(p => { const c = cat(p);
      h += `<section class="slide s-proj"><div class="s-pic"><div>${art(p)}</div></div><div class="s-txt" style="--c:${c.color}">
        <p class="eyebrow" data-a><i></i>${[p.year, esc(c.label), has(p.client) ? esc(p.client) : ""].filter(has).join(" · ")}</p><h2 data-a>${ph(p.title, "프로젝트명 · 입력 예정")}</h2>
        ${has(p.summary) ? `<p class="s-sum" data-a>${esc(p.summary)}</p>` : ""}
        ${has(p.kpis) ? `<div class="s-kp" data-a>${p.kpis.slice(0, 3).map(k => `<div>${kpiB(k)}<span>${esc(k.label || "")}</span></div>`).join("")}</div>` : ""}
        ${has(p.quals) ? `<ul data-a>${p.quals.slice(0, 3).map(q => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
        ${p.quote && has(p.quote.text) ? `<blockquote class="s-quote" data-a>${esc(p.quote.text)}${has(p.quote.by) ? `<cite>${esc(p.quote.by)}</cite>` : ""}</blockquote>` : ""}
        ${!has(p.summary) && !has(p.kpis) && !has(p.quals) ? `<p class="s-sum" data-a><span class="ph">요약·정량 성과·정성 성과 · 입력 예정</span></p>` : ""}</div></section>`; });
  });
  const offs = OFFERS.filter(o => has(o.title));
  h += `<section class="slide s-offers"><p class="eyebrow" data-a><b>Work with us</b>함께 하면 좋은 일</p><ol>${offs.length ? offs.map(o => `<li data-a>${esc(o.title)}</li>`).join("") : `<li data-a><span class="ph">제안 · 입력 예정</span></li>`}</ol></section>`;
  const c = SITE.contact || {};
  h += `<section class="slide s-title"><p class="eyebrow" data-a>${brand}</p><h2 data-a>${ph(SITE.closing, "마지막 문구 · 입력 예정")}</h2><p data-a>${[c.email, c.phone].filter(has).map(esc).join(" · ") || `<span class="ph">연락처 · 입력 예정</span>`}</p></section>`;
  deck.innerHTML = h + `<div class="deckbar"><button data-d="-1" aria-label="이전">←</button><span class="pg"></span><div class="prog"><i></i></div><span class="tm">00:00</span><button data-d="1" aria-label="다음">→</button><button data-d="x">닫기 Esc</button></div>`;
  slides = $$(".slide", deck);
}
function showSlide(i, dir) {
  const prev = slides[cur], next = slides[i]; if (!next) return;
  if (prev && prev !== next) { prev.classList.remove("cur"); prev.classList.add("out"); prev.style.zIndex = 1; gsap.killTweensOf(prev); gsap.to(prev, { scale: .96, opacity: .0, duration: reduce ? 0 : .8, ease: "power2.inOut", onComplete: () => { prev.classList.remove("out"); gsap.set(prev, { clearProps: "all" }); } }); }
  cur = i; next.classList.remove("out"); next.classList.add("cur"); next.style.zIndex = 2;
  $(".pg", deck).textContent = `${i + 1} / ${slides.length}`; $(".prog i", deck).style.transform = `scaleX(${(i + 1) / slides.length})`;
  $$("[data-count]", next).forEach(n => { n._done = 0; n.textContent = "0"; });
  if (reduce) return runCounts(next, 0);
  gsap.killTweensOf([next, ...$$("[data-a],.s-pic>div", next)]);
  gsap.fromTo(next, { clipPath: dir < 0 ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)", opacity: 1, scale: 1 }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "expo.inOut" });
  gsap.fromTo($$("[data-a]", next), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1, stagger: .09, delay: .45 });
  const pic = $(".s-pic>div", next); if (pic) gsap.fromTo(pic, { scale: 1.22, xPercent: dir < 0 ? -4 : 4 }, { scale: 1.04, xPercent: 0, duration: 7, ease: "power2.out" });
  gsap.delayedCall(.7, () => next.classList.contains("cur") && runCounts(next, 1.8));
}
function playDeck() {
  closeDetail(); buildDeck(); cur = 0; deck.classList.add("on"); deck.setAttribute("aria-hidden", "false"); lenis && lenis.stop(); document.documentElement.style.overflow = "hidden";
  showSlide(0, 1); deckT0 = Date.now(); clearInterval(deckTick);
  deckTick = setInterval(() => { const s = Math.floor((Date.now() - deckT0) / 1000); $(".tm", deck).textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }, 1000);
  deck.requestFullscreen && deck.requestFullscreen().catch(() => {});
}
function stopDeck() {
  if (!deck.classList.contains("on")) return; clearInterval(deckTick); deck.classList.remove("on", "idle"); deck.setAttribute("aria-hidden", "true"); deck.innerHTML = ""; document.documentElement.style.overflow = ""; lenis && lenis.start();
  document.fullscreenElement && document.exitFullscreen().catch(() => {});
}
const deckGo = d => { const i = clamp(cur + d, 0, slides.length - 1); if (i !== cur) showSlide(i, d); };
deck.addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (b) return b.dataset.d === "x" ? stopDeck() : deckGo(+b.dataset.d); if (e.target.closest(".deckbar")) return; deckGo(e.clientX < innerWidth * .3 ? -1 : 1); });
deck.addEventListener("pointermove", () => { deck.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => deck.classList.add("idle"), 2600); });
{ let sx = null; deck.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true }); deck.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { e.preventDefault(); deckGo(dx < 0 ? 1 : -1); } }); }
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && deck.classList.contains("on")) stopDeck(); });
$("#playTop").addEventListener("click", playDeck); $("#playArchive").addEventListener("click", playDeck);
addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA/.test((e.target.tagName || ""));
  if (zoom.classList.contains("on")) {
    if (e.key === "Escape") zoomClose(); else if (e.key === "ArrowRight") zoomShow(zI + 1, 1); else if (e.key === "ArrowLeft") zoomShow(zI - 1, -1);
  } else if (deck.classList.contains("on")) {
    if (e.key === "Escape") stopDeck();
    else if (["ArrowRight", "ArrowDown", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); deckGo(1); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); deckGo(-1); }
    else if (e.key === "Home") showSlide(0, -1); else if (e.key === "End") showSlide(slides.length - 1, 1);
  } else if (overlay.classList.contains("on")) {
    if (e.key === "Escape") closeDetail();
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const b = $$(".sheet-next button", sheet).find(x => x.textContent.includes(e.key === "ArrowRight" ? "다음" : "이전")); b && openDetail(b.dataset.id); }
  } else if (!typing && (e.key === "p" || e.key === "P" || e.key === "ㅔ") && !e.metaKey && !e.ctrlKey) playDeck();
});

/* ═════════ 부드러운 스크롤 · 이동 ═════════ */
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: .1, wheelMultiplier: 1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
function go(sel, after) {
  const el = $(sel); if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4), onComplete: after, force: true });
  else { el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); after && setTimeout(after, 600); }
}
document.addEventListener("click", e => { const a = e.target.closest("[data-go]"); if (a) { e.preventDefault(); go(a.dataset.go); } });
/* 다른 곳에서 조건을 바꾼 뒤 아카이브로 넘어왔을 때: 한 번 모였다 흩어집니다 */
function regather() { arrange(true); }

/* ═════════ 배경 그릇 ═════════ */
const V = (!reduce && window.Vessel) ? Vessel.init($("#gl")) : null;
let chShape = "";
const fitShape = () => ({ many: .74, orbit: .7 }[chShape] || 1);   // 옆으로 넓은 형태는 줄여서 글자를 가리지 않게 합니다
const SCENES = {
  hero: () => ({ x: wide() ? .5 : 0, y: wide() ? .16 : .3, scale: wide() ? .86 : 1, alpha: wide() ? .95 : .6, explode: 0 }),
  proof: () => ({ x: 0, y: 0, scale: 1.45, alpha: .42, explode: .85 }),
  storyHead: () => ({ x: wide() ? .5 : 0, y: wide() ? .42 : .2, scale: wide() ? .72 : .8, alpha: wide() ? .95 : .28, explode: 0 }),
  story: () => ({ x: wide() ? -.5 : 0, y: wide() ? .1 : .56, scale: (wide() ? .9 : .62) * fitShape(), alpha: wide() ? .95 : .28, explode: 0 }),
  featured: () => ({ alpha: 0, explode: .6 }),
  archive: () => ({ alpha: 0, explode: .6 }),
  together: () => ({ x: wide() ? .5 : 0, y: 0, scale: 1.3, alpha: .16, explode: 0 }),
  contact: () => ({ x: wide() ? .5 : 0, y: wide() ? .34 : .45, scale: wide() ? .88 : .95, alpha: wide() ? .9 : .5, explode: 0 })
};
let scene = "";
function setScene(n, dur) { if (!V || scene === n) return; scene = n; V.set(SCENES[n](), dur); if (n === "hero" || n === "contact") V.morph("moon"); if (n === "together") V.morph("orbit"); }

/* ═════════ 스크롤 연출 ═════════ */
function initMotion() {
  // 섹션별 배경 장면
  ["hero", "proof", "featured", "archive", "together", "contact"].forEach(id => ScrollTrigger.create({ trigger: "#" + id, start: "top 55%", end: "bottom 55%", onToggle: s => s.isActive && setScene(id) }));
  ScrollTrigger.create({ trigger: "#story", start: "top 55%", endTrigger: "#storyList", end: "top 30%", onToggle: s => s.isActive && setScene("storyHead") });
  ScrollTrigger.create({ trigger: "#storyList", start: "top 30%", endTrigger: "#story", end: "bottom 55%", onToggle: s => s.isActive && setScene("story") });

  // 내비
  const nav = $("#nav"), bar = $("#progress");
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: s => { bar.style.transform = `scaleX(${s.progress})`;  } });
  let lastY = scrollY; const onY = () => { const y = scrollY; if (Math.abs(y - lastY) < 4) return; nav.classList.toggle("solid", y > innerHeight * .8); nav.classList.toggle("hide", y > lastY && y > innerHeight * .6); lastY = y; };
  addEventListener("scroll", onY, { passive: true });
  $$(".nav-links a").forEach(a => ScrollTrigger.create({ trigger: a.dataset.go, start: "top 50%", end: "bottom 50%", onToggle: s => a.classList.toggle("on", s.isActive) }));

  if (reduce) { runCounts(document); return; }

  // 제목: 단어 단위로 올라오기
  $$("[data-split]").forEach(el => { const w = split(el); gsap.from(w, { yPercent: 115, duration: 1.2, stagger: .045, scrollTrigger: { trigger: el, start: "top 88%", once: true } }); });
  ScrollTrigger.batch("[data-reveal],[data-r]", { start: "top 90%", once: true, onEnter: els => gsap.from(els, { opacity: 0, y: 44, duration: 1.1, stagger: .08, clearProps: "transform" }) });

  // 첫 화면: 스크롤하면 글자가 물러납니다
  gsap.to(".hero-in", { yPercent: -12, opacity: .0, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom 20%", scrub: true } });

  // 띠 자막: 스크롤 속도에 반응
  const mq = $(".marquee-track"); if (mq) { const t = gsap.to(mq, { xPercent: -50, duration: 38, ease: "none", repeat: -1 }); ScrollTrigger.create({ onUpdate: s => { gsap.to(t, { timeScale: (s.direction < 0 ? -1 : 1) * (1 + Math.min(Math.abs(s.getVelocity()) / 400, 6)), duration: .3, overwrite: true }); } }); }
  $$(".voices-row").forEach((r, i) => gsap.fromTo(r, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 60 + i * 12, ease: "none", repeat: -1 }));

  // 대표 숫자
  $$("#stats .stat").forEach((s, i) => { gsap.from(s, { opacity: 0, y: 70, duration: 1.2, delay: i * .1, scrollTrigger: { trigger: "#stats", start: "top 82%", once: true, onEnter: () => gsap.delayedCall(i * .1, () => runCounts(s, 2.2)) } }); });

  // 이야기: 장마다 그릇의 형태가 바뀝니다
  const kindEl = $("#storyKind"), noEl = $("#storyNo"); let curCh = -1;
  const setCh = i => { if (i === curCh) return; const s = STORY[i], dir = i > curCh ? 1 : -1; curCh = i; noEl.textContent = String(i + 1).padStart(2, "0");
    const old = kindEl.firstElementChild, nu = document.createElement("span"); nu.textContent = s._label;
    if (!old || old.textContent !== s._label) { kindEl.appendChild(nu); gsap.from(nu, { yPercent: 110 * dir, duration: .9 }); if (old) gsap.to(old, { yPercent: -110 * dir, duration: .9, onComplete: () => old.remove() }); }
    chShape = s._shape; if (V && scene.startsWith("story")) { V.morph(s._shape); if (scene === "story") V.set(SCENES.story(), 1.6); } };
  $$(".chap").forEach((c, i) => ScrollTrigger.create({ trigger: c, start: "top 58%", end: "bottom 58%", onToggle: s => s.isActive && setCh(i) }));
  ScrollTrigger.create({ trigger: "#story", start: "top 55%", end: "bottom 55%", onEnter: () => V && curCh >= 0 && V.morph(STORY[curCh]._shape), onEnterBack: () => V && curCh >= 0 && V.morph(STORY[curCh]._shape) });
  gsap.to("#storyBar", { scaleX: 1, ease: "none", scrollTrigger: { trigger: "#storyList", start: "top 58%", end: "bottom 58%", scrub: true } });
  if (STORY[0]) { const nu = document.createElement("span"); nu.textContent = STORY[0]._label; kindEl.appendChild(nu); curCh = 0; chShape = STORY[0]._shape; }

  // 대표 프로젝트: 세로 스크롤이 가로 이동으로
  const track = $("#featTrack");
  gsap.matchMedia().add("(min-width: 821px)", () => {
    const dist = () => Math.max(track.scrollWidth - innerWidth, 0);
    const tw = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: "#featured", start: "top top", end: () => "+=" + dist(), pin: true, refreshPriority: 1, scrub: .7, invalidateOnRefresh: true, anticipatePin: 1 } });
    $$(".fp", track).forEach(p => { gsap.fromTo($(".fp-pic>div", p), { xPercent: -7 }, { xPercent: 7, ease: "none", scrollTrigger: { trigger: p, containerAnimation: tw, start: "left right", end: "right left", scrub: true } });
      gsap.from($(".fp-no", p), { yPercent: 80, opacity: 0, duration: 1, scrollTrigger: { trigger: p, containerAnimation: tw, start: "left 85%", toggleActions: "play none none reverse" } }); });
  });

  const fio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { runCounts(e.target); fio.unobserve(e.target); } }), { threshold: .4 });
  $$(".fp-kpi", track).forEach(k => fio.observe(k));

  // 아카이브: 처음 들어올 때 한 번 모였다 흩어집니다
  ScrollTrigger.create({ trigger: stage, start: "top 75%", once: true, onEnter: () => { cards.forEach(el => { if (el._on) gsap.set(el, { opacity: 0 }); }); arrange(true); } });

  // 연락: 큰 글자
  gsap.from("#ctaRows>*", { opacity: 0, y: 40, stagger: .08, scrollTrigger: { trigger: "#ctaRows", start: "top 92%", once: true } });
}

/* ═════════ 커서 · 자석 버튼 ═════════ */
if (fine && !reduce) {
  const c = $("#cursor"), lab = $("span", c), mx = gsap.quickTo(c, "x", { duration: .35, ease: "power3" }), my = gsap.quickTo(c, "y", { duration: .35, ease: "power3" });
  addEventListener("pointermove", e => { mx(e.clientX); my(e.clientY);
    const t = e.target.closest ? e.target.closest("[data-cursor]") : null, l = !t && e.target.closest ? e.target.closest("a,button,input") : null;
    c.classList.toggle("on", !!t); c.classList.toggle("dot", !!l); lab.textContent = t ? t.dataset.cursor : ""; }, { passive: true });
  document.addEventListener("pointermove", e => { const m = e.target.closest ? e.target.closest(".magnetic") : null;
    $$(".magnetic").forEach(el => { if (el !== m && el._mag) { el._mag = 0; gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1,.4)" }); } });
    if (m) { const r = m.getBoundingClientRect(); m._mag = 1; gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .5, ease: "power3.out" }); } }, { passive: true });
}

/* ═════════ 시작 ═════════ */
if (window.self !== window.top) $("#copyBtn").hidden = true;   // 미리보기 틀 안에서는 상황별 링크가 만들어지지 않습니다
arrange(0);
let rz, lastW = innerWidth; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== lastW) { lastW = innerWidth; arrange(0); if (V && scene) { const n = scene; scene = ""; setScene(n, .6); } } }, 180); });

function intro() {
  document.body.classList.remove("is-loading");
  initMotion();
  if (reduce) { $("#loader").remove(); return; }
  const words = split($("#heroTitle"));
  if (V) { V.set({ ...SCENES.hero(), alpha: 0, explode: 1.6, scale: 1.3 }, 0); scene = "hero"; V.set(SCENES.hero(), 2.6); }
  gsap.timeline()
    .to("#loader", { yPercent: -100, duration: 1, ease: "expo.inOut", onComplete: () => $("#loader").remove() })
    .from(words, { yPercent: 115, duration: 1.3, stagger: .06 }, .45)
    .from(".hero-eyebrow,.hero-foot>*,.hero-scroll", { opacity: 0, y: 30, duration: 1.1, stagger: .1 }, .9)
    .from("#nav>*", { opacity: 0, y: -20, duration: 1, stagger: .08 }, .8);
  ScrollTrigger.sort(); ScrollTrigger.refresh();   // 가로 이동 구간의 길이를 먼저 잰 뒤 아래 섹션 위치를 계산합니다
}
function boot() {
  if (reduce) return intro();
  const o = { n: 0 }, nEl = $("#loaderN");
  gsap.to(".loader-jar path", { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut" });
  gsap.to(o, { n: 100, duration: 1.3, ease: "power2.inOut", onUpdate: () => nEl.textContent = Math.round(o.n), onComplete: intro });
}
(document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(boot);
})();
