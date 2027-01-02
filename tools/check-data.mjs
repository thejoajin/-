// data/ 점검: node tools/check-data.mjs   (파일을 고치지 않고 알려 주기만 합니다)
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const w = {}; vm.createContext(Object.assign(w, { window: w }));
for (const f of ["site", "taxonomy", "projects"]) vm.runInContext(fs.readFileSync(path.join(root, "data", f + ".js"), "utf8"), w, { filename: f + ".js" });
const errors = [], warns = [], P = w.PROJECTS || [], D = w.TAXONOMY.dimensions, seen = new Set(), has = v => v != null && v !== "" && !(Array.isArray(v) && !v.length);
const photo = (x, at) => { const o = typeof x === "string" ? { src: x } : x; if (!o || !o.src) return errors.push(`${at}: 사진 경로(src)가 없습니다`);
  const f = path.join(root, o.src); if (!fs.existsSync(f)) errors.push(`${at}: 파일이 없습니다 — ${o.src}`);
  else if (fs.statSync(f).size > 1.5e6) warns.push(`${at}: 1.5MB가 넘습니다 — ${o.src}`);
  if (!["none", "masked"].includes(o.face)) warns.push(`${at}: 얼굴 확인 표시(face)가 없어 화면에 나오지 않습니다 — ${o.src}`); };
P.forEach((p, i) => { const at = p.id || `${i + 1}번째 프로젝트`;
  for (const k of ["id", "title", "year"]) if (!has(p[k])) errors.push(`${at}: ${k} 값이 없습니다`);
  if (seen.has(p.id)) errors.push(`${at}: id가 겹칩니다`); seen.add(p.id);
  if (has(p.year) && !/^\d{4}$/.test(String(p.year))) errors.push(`${at}: year는 네 자리 숫자여야 합니다 (${p.year})`);
  if (has(p.budget) && typeof p.budget !== "number") errors.push(`${at}: budget은 만 원 단위 숫자여야 합니다 (${p.budget})`);
  for (const d of D) { if (d.auto === "budget") { if (has(p.budgetBand) && !d.bands.some(b => b.key === p.budgetBand)) errors.push(`${at}: 없는 금액대입니다 (${p.budgetBand})`); continue; }
    if (d.auto) continue; if (!has(p[d.key])) { warns.push(`${at}: ${d.label.replace(/별$/, "")}(${d.key})이 비어 '미분류'로 모입니다`); continue; }
    for (const v of [].concat(p[d.key])) if (!d.values[v]) errors.push(`${at}: ${d.key}에 없는 값입니다 (${v})`); }
  (p.kpis || []).forEach(k => { if (has(k.value) && typeof k.value !== "number") warns.push(`${at}: 성과 '${k.label || ""}'의 value가 숫자가 아니라 합계와 카운트업에서 빠집니다`); });
  if (has(p.cover)) photo(p.cover, at); (p.photos || []).forEach(x => photo(x, at)); });
(w.STORY || []).forEach((s, i) => has(s.photo) && photo(s.photo, `이야기 ${i + 1}장`));
console.log(`프로젝트 ${P.length}건 · 고칠 것 ${errors.length} · 확인할 것 ${warns.length}`);
errors.forEach(e => console.log("✗ " + e)); warns.forEach(e => console.log("△ " + e));
process.exit(errors.length ? 1 : 0);
