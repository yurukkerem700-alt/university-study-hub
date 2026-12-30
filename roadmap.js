/* Notora — Ders haritası ve hazır ders notları.
   Öğrenci alan ve sınıf seçer; her konu için özet, örnek, kendini sına ve ilerleme alır.
   Yol Haritası sayfasında ayrıca 4 yılın genel bakışı ve tarihli kişisel çalışma planı vardır.
   app.js'teki db, $, $$, escapeHtml, showToast, openModal kullanılır. */
const PATH_KEY = "notora_path";
const DONE_KEY = "notora_done_topics";
const PLAN_KEY = "notora_study_plans"; // alan adı -> plan ayarları
const NOTE_FILES = ["part1", "part2", "part3", "part4", "part5", "part6", "part7"];
let readyNotes = null;
let openTopic = null;
let roadmapView = "genel"; // genel | plan | notlar
const catalogByDomain = {};
// Katalogda sıra alanı yok; id sırası mantıksız kalan konular için düzeltme (64 "Değişkenler", 42 "Koşullar"dan önce).
const TOPIC_ORDER = { 64: 41 };

function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* depolama kapalı olabilir */ }
}

function loadReadyNotes() {
  readyNotes ||= Promise.all(
    NOTE_FILES.map((name) => fetch("data/notes/" + name + ".json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})))
  ).then((parts) => Object.assign({}, ...parts));
  return readyNotes;
}

function currentPath() {
  const domains = [...$("#roadmapDomain").options].map((o) => o.value);
  const saved = readJson(PATH_KEY, {});
  return {
    domain: domains.includes(saved.domain) ? saved.domain : "Niksar MYO Bilgisayar Programcılığı",
    year: [1, 2, 3, 4].includes(saved.year) ? saved.year : 2,
  };
}

function setPath(change) {
  if (change.year) roadmapView = "notlar";
  writeJson(PATH_KEY, { ...currentPath(), ...change });
  renderRoadmap();
}

// Alanın bütün sınıflarındaki konular; sıra: sınıf, dönem, id. Hata olursa null.
async function loadDomain(domain) {
  if (catalogByDomain[domain]) return catalogByDomain[domain];
  const result = await db.from("study_catalog").select("*").eq("domain", domain).order("year_level", { ascending: true });
  if (result.error) return null;
  const rows = [...(result.data || [])].sort((a, b) => a.year_level - b.year_level || a.semester - b.semester || (TOPIC_ORDER[a.id] || a.id) - (TOPIC_ORDER[b.id] || b.id));
  return (catalogByDomain[domain] = rows);
}

async function renderRoadmap() {
  const { domain, year } = currentPath();
  $$(".path-domain").forEach((select) => (select.value = domain));
  $$(".year-tab").forEach((tab) => tab.classList.toggle("active", Number(tab.dataset.year) === year));

  const [all, notes] = await Promise.all([loadDomain(domain), loadReadyNotes()]);
  const now = currentPath();
  if (now.domain !== domain || now.year !== year) return;

  const items = (all || []).filter((item) => item.year_level === year);
  const done = readJson(DONE_KEY, {});
  const count = items.filter((item) => done[item.id]).length;
  const next = items.find((item) => !done[item.id]);

  const progress = items.length
    ? '<div class="path-progress"><b>' + count + " / " + items.length + " konu tamamlandı</b>" +
      '<progress max="' + items.length + '" value="' + count + '"></progress>' +
      "<span>" + (next ? "Sıradaki: " + escapeHtml(next.subject + " — " + next.topic) : "Bu sınıfın bütün konularını tamamladın.") + "</span></div>"
    : "";

  const cards = items.map((item) => {
    const note = notes[item.id];
    return (
      '<article class="path-card' + (done[item.id] ? " done" : "") + '">' +
      "<small>" + item.semester + ". dönem · " + escapeHtml(item.level) + (done[item.id] ? " · ✓ tamamlandı" : "") + "</small>" +
      "<h3>" + escapeHtml(item.subject) + "</h3><b>" + escapeHtml(item.topic) + "</b>" +
      "<p>" + escapeHtml(note?.ozet || item.skill || "") + "</p>" +
      '<button class="primary-btn" type="button" data-topic="' + item.id + '">' + (note ? "Ders notunu aç" : "Konuyu aç") + "</button>" +
      "</article>"
    );
  }).join("");

  const empty = !all ? "Konular yüklenemedi. İnternet bağlantını kontrol et." : "Bu alan ve sınıf için henüz konu yok.";
  $$(".path-board").forEach((board) => {
    board.innerHTML = items.length ? progress + '<div class="path-grid">' + cards + "</div>" : '<div class="loading">' + empty + "</div>";
    // Ana sayfa uzamasın: ilk 9 konu görünür, gerisi düğmeyle açılır.
    if (items.length > 9 && board.closest("#pageHome")) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "secondary-btn show-all";
      const label = () => (more.textContent = board.classList.contains("all") ? "Daha az göster" : "Tüm konuları göster (" + items.length + ")");
      more.addEventListener("click", () => { board.classList.toggle("all"); label(); });
      label();
      board.append(more);
    }
    board.items = items;
  });
  renderPlanner(domain, all);
}

/* ---------- Genel bakış ve çalışma planı (yalnız Yol Haritası sayfası) ---------- */

const pad2 = (n) => String(n).padStart(2, "0");
const isoDate = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
const parseDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const longDate = (d) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const shortDate = (d) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
const topicName = (item) => item.subject + " — " + item.topic;

// Konuları haftalara dağıtır. Tam sayılarla çalışır: her konu "cost" birim, her hafta "cap" birim.
function buildSchedule(rows, plan) {
  const skip = new Set(plan.skip);
  const list = rows.filter((item) => !skip.has(item.id));
  const byHours = plan.mode === "hours";
  const cost = byHours ? plan.topicHours : 4;
  const cap = byHours ? plan.weekHours : Math.round(plan.pace * 4);
  const start = parseDate(plan.start);
  const today = parseDate(isoDate(new Date()));
  const weeks = [];
  const lastWeek = {};
  list.forEach((item, i) => {
    const from = i * cost;
    const to = from + cost;
    for (let w = Math.floor(from / cap); w * cap < to; w++) {
      weeks[w] ||= [];
      weeks[w].push({ item, hours: byHours ? Math.min(to, (w + 1) * cap) - Math.max(from, w * cap) : 0 });
      lastWeek[item.id] = w;
    }
  });
  // Aynı içerikteki ardışık haftaları tek blokta topla.
  const blocks = [];
  weeks.forEach((entries, w) => {
    const key = entries.map((e) => e.item.id + ":" + e.hours).join(",");
    const prev = blocks[blocks.length - 1];
    if (prev && prev.key === key) prev.last = w;
    else blocks.push({ key, first: w, last: w, entries });
  });
  blocks.forEach((b) => {
    b.from = addDays(start, b.first * 7);
    b.to = addDays(start, b.last * 7 + 6);
    b.current = today >= b.from && today <= b.to;
    b.past = b.to < today;
    b.label = (b.first === b.last ? b.first + 1 + ". hafta" : b.first + 1 + "–" + (b.last + 1) + ". haftalar");
  });
  return {
    list, blocks, lastWeek, start, today,
    weekCount: weeks.length,
    finish: weeks.length ? addDays(start, weeks.length * 7 - 1) : null,
    endOf: (id) => addDays(start, lastWeek[id] * 7 + 6),
    startOfTopic: (id) => addDays(start, weeks.findIndex((w) => w.some((e) => e.item.id === id)) * 7),
  };
}

const readPlan = (domain) => readJson(PLAN_KEY, {})[domain] || null;

function paceText(plan) {
  if (plan.mode === "hours") return "haftada " + plan.weekHours + " saat (konu başına " + plan.topicHours + " saat)";
  return plan.pace >= 1 ? "haftada " + plan.pace + " konu" : Math.round(1 / plan.pace) + " haftada 1 konu";
}

const progressBar = (count, total, label) =>
  '<progress max="' + (total || 1) + '" value="' + count + '" aria-label="' + escapeHtml(label) + '"></progress>';

function topicRow(item, done, extra) {
  return '<li class="rm-item' + (done[item.id] ? " done" : "") + '">' +
    '<input type="checkbox" data-done="' + item.id + '"' + (done[item.id] ? " checked" : "") +
    ' aria-label="Tamamlandı: ' + escapeHtml(topicName(item)) + '">' +
    '<button type="button" class="rm-open" data-rm-topic="' + item.id + '"><b>' + escapeHtml(item.subject) + "</b> " +
    escapeHtml(item.topic) + (extra ? "<small>" + extra + "</small>" : "") + "</button></li>";
}

function overviewHtml(domain, rows, done) {
  const count = rows.filter((r) => done[r.id]).length;
  const next = rows.find((r) => !done[r.id]);
  const plan = readPlan(domain);
  const schedule = plan && buildSchedule(rows, plan);
  const when = (item) => (schedule && item.id in schedule.lastWeek && !done[item.id]
    ? "Planda: " + shortDate(schedule.startOfTopic(item.id)) + " haftası" : "");

  const years = [1, 2, 3, 4].map((year) => {
    const inYear = rows.filter((r) => r.year_level === year);
    const semesters = [1, 2].map((semester) => {
      const list = inYear.filter((r) => r.semester === semester);
      const n = list.filter((r) => done[r.id]).length;
      const title = year + ". sınıf " + semester + ". dönem";
      return '<div class="rm-semester"><h4>' + semester + ". dönem <span>" + (list.length ? n + " / " + list.length : "konu yok") + "</span></h4>" +
        (list.length
          ? progressBar(n, list.length, title + " ilerlemesi") + "<ul>" + list.map((r) => topicRow(r, done, when(r))).join("") + "</ul>"
          : '<p class="rm-muted">Katalogda bu dönem için henüz konu yok.</p>') + "</div>";
    }).join("");
    const n = inYear.filter((r) => done[r.id]).length;
    return '<section class="rm-year"><h3>' + year + ". sınıf <span>" + n + " / " + inYear.length + " konu</span></h3>" +
      '<div class="rm-semesters">' + semesters + "</div></section>";
  }).join("");

  return '<div class="rm-summary"><b>' + count + " / " + rows.length + " konu tamamlandı (%" + Math.round((count / rows.length) * 100) + ")</b>" +
    progressBar(count, rows.length, "Genel ilerleme") +
    "<span>" + (next ? "Sıradaki: " + escapeHtml(topicName(next)) : "Katalogdaki bütün konuları tamamladın.") + "</span></div>" +
    '<p class="rm-muted">Katalogda ' + escapeHtml(domain) + " alanı için 4 yılda toplam " + rows.length +
    " konu var. Bu, okulunun ders planının tamamı değil; ana konuların özetidir.</p>" + years;
}

function planFormHtml(plan) {
  const p = plan || { start: isoDate(new Date()), mode: "topics", pace: 1, weekHours: 6, topicHours: 4 };
  const option = (value, label, selected) => '<option value="' + value + '"' + (value === selected ? " selected" : "") + ">" + label + "</option>";
  const paces = [[0.25, "4 haftada 1 konu"], [0.5, "2 haftada 1 konu"], [1, "Haftada 1 konu"], [2, "Haftada 2 konu"], [3, "Haftada 3 konu"], [5, "Haftada 5 konu"]];
  return '<form id="rmForm" class="rm-form">' +
    '<label>Başlangıç tarihi<input type="date" name="start" required min="2020-01-01" max="2100-12-31" value="' + p.start + '"></label>' +
    "<label>Tempoyu neye göre belirleyeceksin?<select name=\"mode\">" + option("topics", "Konu sayısı", p.mode) + option("hours", "Çalışma saati", p.mode) + "</select></label>" +
    '<label data-mode="topics">Tempo<select name="pace">' + paces.map(([v, l]) => option(v, l, p.pace)).join("") + "</select></label>" +
    '<label data-mode="hours">Haftada kaç saat?<input type="number" name="weekHours" min="1" max="80" step="1" required value="' + p.weekHours + '"></label>' +
    '<label data-mode="hours">Bir konu kaç saat sürer?<input type="number" name="topicHours" min="1" max="40" step="1" required value="' + p.topicHours + '"></label>' +
    '<label class="rm-check"><input type="checkbox" name="skipDone"' + (!plan || plan.skipDone ? " checked" : "") + "> Tamamladığım konuları plana katma</label>" +
    '<button class="primary-btn" type="submit">' + (plan ? "Planı güncelle" : "Planımı oluştur") + "</button></form>";
}

function scheduleHtml(domain, rows, done) {
  const plan = readPlan(domain);
  if (!plan) return '<p class="rm-muted">Başlangıç tarihini ve temponu seç; ' + rows.length + " konunun hangi hafta çalışılacağını ve tahmini bitiş tarihini gör. Plan yalnız bu cihazda saklanır.</p>";
  const s = buildSchedule(rows, plan);
  if (!s.list.length) return '<p class="rm-muted">Bütün konular tamamlanmış; planlanacak konu kalmadı. Tekrar planı için “Tamamladığım konuları plana katma” işaretini kaldır.</p>';

  const count = s.list.filter((r) => done[r.id]).length;
  const late = s.list.filter((r) => !done[r.id] && s.endOf(r.id) < s.today).length;
  const current = s.blocks.find((b) => b.current);
  let status;
  if (count === s.list.length) status = "Plandaki bütün konuları tamamladın.";
  else if (s.today < s.start) status = "Plan " + longDate(s.start) + " tarihinde başlıyor.";
  else if (!current) status = "Planın süresi doldu.";
  else {
    const left = current.entries.filter((e) => !done[e.item.id]);
    status = left.length ? "Bu hafta: " + left.map((e) => escapeHtml(topicName(e.item))).join(", ") : "Bu haftanın konularını bitirdin.";
  }
  const skipped = rows.length - s.list.length;

  const blocks = s.blocks.map((b) => {
    const allDone = b.entries.every((e) => done[e.item.id]);
    const overdue = b.past && b.entries.some((e) => !done[e.item.id] && s.lastWeek[e.item.id] <= b.last);
    const badge = b.current ? "Bu hafta" : allDone ? "Tamam" : overdue ? "Gecikti" : "";
    return '<section class="rm-week' + (b.current ? " current" : "") + (overdue ? " late" : "") + '"' + (b.current ? ' aria-current="date"' : "") + ">" +
      "<h4>" + b.label + " <span>" + shortDate(b.from) + " – " + shortDate(b.to) + "</span>" + (badge ? "<em>" + badge + "</em>" : "") + "</h4><ul>" +
      b.entries.map((e) => topicRow(e.item, done,
        e.item.year_level + ". sınıf · " + e.item.semester + ". dönem" + (e.hours ? " · " + (b.first === b.last ? "" : "her hafta ") + e.hours + " saat" : ""))).join("") +
      "</ul></section>";
  }).join("");

  return '<div class="rm-summary"><b>Tahmini bitiş: ' + longDate(s.finish) + "</b>" +
    "<span>" + s.list.length + " konu · " + s.weekCount + " hafta · " + paceText(plan) + "</span>" +
    progressBar(count, s.list.length, "Plan ilerlemesi") +
    "<span>" + count + " / " + s.list.length + " plan konusu tamamlandı" + (late ? " · " + late + " konu gecikti" : "") + "</span>" +
    "<span><strong>" + status + "</strong></span></div>" +
    (late ? '<p class="rm-muted">Geride kaldıysan başlangıç tarihini bugün yapıp “Planı güncelle”ye bas; kalan konular yeniden dağıtılır.</p>' : "") +
    (skipped ? '<p class="rm-muted">Daha önce tamamladığın ' + skipped + " konu plana alınmadı.</p>" : "") +
    (s.weekCount < 40 ? '<p class="rm-muted">Katalogda bu alan için ' + rows.length + " konu olduğundan plan 4 yıldan kısa sürer. Derslerinle birlikte yaymak istersen tempoyu düşür.</p>" : "") +
    '<div class="rm-actions"><button type="button" class="secondary-btn" data-plan="print">Yazdır / PDF</button>' +
    '<button type="button" class="secondary-btn" data-plan="download">Metin olarak indir</button></div>' +
    '<div class="rm-weeks">' + blocks + "</div>";
}

function planText(domain, rows) {
  const plan = readPlan(domain);
  const s = buildSchedule(rows, plan);
  const done = readJson(DONE_KEY, {});
  const lines = ["Notora çalışma planı — " + domain, "Başlangıç: " + longDate(s.start), "Tahmini bitiş: " + longDate(s.finish), "Tempo: " + paceText(plan), ""];
  s.blocks.forEach((b) => {
    lines.push(b.label + " (" + shortDate(b.from) + " – " + shortDate(b.to) + ")");
    b.entries.forEach((e) => lines.push("  [" + (done[e.item.id] ? "x" : " ") + "] " + topicName(e.item) + (e.hours ? " (" + e.hours + " saat)" : "")));
    lines.push("");
  });
  return lines.join("\r\n");
}

function downloadPlan(domain, rows) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + planText(domain, rows)], { type: "text/plain;charset=utf-8" }));
  link.download = "notora-calisma-plani.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  showToast("Plan indirildi.");
}

// Yazdırırken sayfanın geri kalanını gizlemek için planın kopyası body'ye eklenir.
function printPlan(domain, rows) {
  let sheet = $("#rmPrint");
  if (!sheet) {
    sheet = document.createElement("pre");
    sheet.id = "rmPrint";
    document.body.appendChild(sheet);
  }
  sheet.textContent = planText(domain, rows);
  document.body.classList.add("rm-printing");
  window.addEventListener("afterprint", () => document.body.classList.remove("rm-printing"), { once: true });
  window.print();
}

function syncPlanMode(form) {
  form.querySelectorAll("[data-mode]").forEach((label) => {
    const active = label.dataset.mode === form.elements.mode.value;
    label.hidden = !active;
    label.querySelector("input,select").disabled = !active;
  });
}

function renderPlanner(domain, rows) {
  const root = $("#rmRoot");
  if (!root) return;
  const page = $("#pageRoadmap");
  page.querySelectorAll("[data-view]").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === roadmapView);
    tab.setAttribute("aria-pressed", String(tab.dataset.view === roadmapView));
  });
  page.querySelector(".year-tabs").hidden = roadmapView !== "notlar";
  page.querySelector(".path-board").hidden = roadmapView !== "notlar";
  root.hidden = roadmapView === "notlar";
  if (root.hidden) return;

  // Yeniden çizimde odak kaybolmasın.
  const focused = root.contains(document.activeElement) ? document.activeElement.dataset.done : null;
  root.items = rows || [];
  root.domain = domain;
  if (!rows || !rows.length) {
    root.innerHTML = '<div class="loading">' + (rows ? "Bu alan için katalogda henüz konu yok; plan oluşturulamıyor." : "Konular yüklenemedi. İnternet bağlantını kontrol et.") + "</div>";
    return;
  }
  const done = readJson(DONE_KEY, {});
  if (roadmapView === "genel") root.innerHTML = overviewHtml(domain, rows, done);
  else {
    root.innerHTML = planFormHtml(readPlan(domain)) + scheduleHtml(domain, rows, done);
    syncPlanMode($("#rmForm"));
  }
  if (focused) root.querySelector('[data-done="' + focused + '"]')?.focus({ preventScroll: true });
}

function savePlan(form, domain) {
  const data = new FormData(form);
  const done = readJson(DONE_KEY, {});
  const skipDone = data.has("skipDone");
  const old = readPlan(domain) || {};
  const plan = {
    start: data.get("start"),
    mode: data.get("mode"),
    pace: Number(data.get("pace") ?? old.pace ?? 1),
    weekHours: Number(data.get("weekHours") ?? old.weekHours ?? 6),
    topicHours: Number(data.get("topicHours") ?? old.topicHours ?? 4),
    skipDone,
    skip: skipDone ? (catalogByDomain[domain] || []).filter((r) => done[r.id]).map((r) => r.id) : [],
  };
  const plans = readJson(PLAN_KEY, {});
  plans[domain] = plan;
  writeJson(PLAN_KEY, plans);
  showToast(readPlan(domain) ? "Plan kaydedildi." : "Plan bu cihaza kaydedilemedi.");
  renderRoadmap();
}

function setupPlanner() {
  const panel = $("#pageRoadmap .roadmap-panel");
  if (!panel) return;
  const controls = panel.querySelector(".roadmap-controls");
  controls.insertAdjacentHTML("beforebegin",
    '<div class="rm-tabs" role="group" aria-label="Görünüm">' +
    [["genel", "4 yıllık genel bakış"], ["plan", "Çalışma planım"], ["notlar", "Ders notları"]]
      .map(([view, label]) => '<button type="button" class="rm-tab" data-view="' + view + '">' + label + "</button>").join("") +
    "</div>");
  controls.insertAdjacentHTML("afterend", '<div id="rmRoot"></div>');

  const root = $("#rmRoot");
  panel.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-view]");
    if (tab) { roadmapView = tab.dataset.view; renderRoadmap(); return; }
    const topic = event.target.closest("[data-rm-topic]");
    if (topic) {
      const item = root.items.find((row) => row.id === Number(topic.dataset.rmTopic));
      if (item) showTopic(item);
      return;
    }
    const action = event.target.closest("[data-plan]")?.dataset.plan;
    if (action === "print") printPlan(root.domain, root.items);
    if (action === "download") downloadPlan(root.domain, root.items);
  });
  root.addEventListener("change", (event) => {
    if (event.target.name === "mode") syncPlanMode(event.target.form);
    if (event.target.dataset.done) setDone(Number(event.target.dataset.done), event.target.checked);
  });
  root.addEventListener("submit", (event) => {
    event.preventDefault();
    savePlan(event.target, root.domain);
  });
}

function setDone(id, value) {
  const done = readJson(DONE_KEY, {});
  if (value) done[id] = true;
  else delete done[id];
  writeJson(DONE_KEY, done);
  renderRoadmap();
}

// Konu için güvenilir kaynaklar: kayıtlı kurum kaynakları ve konu adıyla hazır arama bağlantıları.
async function topicSources(item) {
  const domain = item.domain || currentPath().domain;
  const math = /matematik|kalkülüs|cebir/i.test(item.subject);
  const { data } = await db.from("knowledge_resources").select("*").eq("domain", math ? "Matematik" : domain.includes("Bilgisayar") ? "Bilgisayar" : domain).limit(3);
  const term = encodeURIComponent(item.topic);
  const links = (data || []).map((r) => [r.title, r.source_url]);
  links.push(["DergiPark'ta bu konuyu ara (Türkçe akademik makale)", "https://dergipark.org.tr/tr/search?q=" + term]);
  links.push(["Khan Academy'de bu konuyu ara (ücretsiz ders)", "https://tr.khanacademy.org/search?page_search_query=" + term]);
  if (domain === "Hukuk") links.push(["Mevzuat Bilgi Sistemi (resmî kanun metinleri)", "https://www.mevzuat.gov.tr/"]);
  return "<h4>Güvenilir kaynaklardan çalış</h4><ul>" + links.map(([title, url]) =>
    '<li><a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer"><u>' + escapeHtml(title) + "</u> ↗</a></li>").join("") + "</ul>";
}

async function showTopic(item) {
  const note = (await loadReadyNotes())[item.id];
  openTopic = { item, note };
  const sources = await topicSources(item);
  const done = readJson(DONE_KEY, {});
  $("#topicMeta").textContent = (item.domain || currentPath().domain) + " · " + item.year_level + ". sınıf · " + item.semester + ". dönem";
  $("#topicTitle").textContent = item.subject + " — " + item.topic;
  $("#topicBody").innerHTML = note
    ? "<p>" + escapeHtml(note.ozet) + "</p>" +
      "<h4>Bilmen gerekenler</h4><ul>" + note.maddeler.map((m) => "<li>" + escapeHtml(m) + "</li>").join("") + "</ul>" +
      "<h4>Örnek</h4><p>" + escapeHtml(note.ornek) + "</p>" +
      "<h4>Kendini sına</h4>" + note.sorular.map((q) => "<details><summary>" + escapeHtml(q.s) + "</summary><p>" + escapeHtml(q.c) + "</p></details>").join("") +
      '<div class="topic-goal">' + escapeHtml(note.kazanim) + "</div>" +
      '<small>Notora hazır notu: yapay zekâ ile hazırlanmıştır, ders kaynağınla karşılaştır.</small>'
    : "<p>Bu konu için henüz hazır not yok.</p>";
  $("#topicBody").insertAdjacentHTML("beforeend", sources);
  $("#topicDone").textContent = done[item.id] ? "Tamamlandı işaretini kaldır" : "Bu konuyu tamamladım";
  $("#topicSave").classList.toggle("hidden", !note);
  openModal("#topicModal");
}

function toggleTopicDone() {
  const id = openTopic.item.id;
  closeModals();
  setDone(id, !readJson(DONE_KEY, {})[id]);
}

async function saveTopicToNotebook() {
  const { item, note } = openTopic;
  const body = [note.ozet, "", "Bilmen gerekenler", ...note.maddeler.map((m) => "- " + m), "", "Örnek", note.ornek, "",
    "Kendini sına", ...note.sorular.map((q) => "Soru: " + q.s + "\nCevap: " + q.c)].join("\n");
  closeModals();
  await window.StudyRoom.add((item.subject + " — " + item.topic).slice(0, 120), item.subject, body);
}

$$(".path-domain").forEach((select) => {
  select.innerHTML ||= $("#roadmapDomain").innerHTML;
  select.addEventListener("change", () => setPath({ domain: select.value }));
});
$$(".year-tab").forEach((tab) => tab.addEventListener("click", () => setPath({ year: Number(tab.dataset.year) })));
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-topic]");
  if (!button) return;
  const item = button.closest(".path-board").items.find((row) => row.id === Number(button.dataset.topic));
  if (item) showTopic(item);
});
$("#topicDone").addEventListener("click", toggleTopicDone);
$("#topicSave").addEventListener("click", saveTopicToNotebook);
setupPlanner();
renderRoadmap();
