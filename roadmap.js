/* Notora — Ders haritası ve hazır ders notları.
   Öğrenci alan ve sınıf seçer; her konu için özet, örnek, kendini sına ve ilerleme alır.
   app.js'teki db, $, $$, escapeHtml, showToast, openModal kullanılır. */
const PATH_KEY = "notora_path";
const DONE_KEY = "notora_done_topics";
const NOTE_FILES = ["part1", "part2", "part3"];
let readyNotes = null;
let openTopic = null;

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
    domain: domains.includes(saved.domain) ? saved.domain : "Bilgisayar",
    year: [1, 2, 3, 4].includes(saved.year) ? saved.year : 1,
  };
}

function setPath(change) {
  writeJson(PATH_KEY, { ...currentPath(), ...change });
  renderRoadmap();
}

async function renderRoadmap() {
  const { domain, year } = currentPath();
  $$(".path-domain").forEach((select) => (select.value = domain));
  $$(".year-tab").forEach((tab) => tab.classList.toggle("active", Number(tab.dataset.year) === year));

  const [result, notes] = await Promise.all([
    db.from("study_catalog").select("*").eq("domain", domain).eq("year_level", year).order("semester", { ascending: true }),
    loadReadyNotes(),
  ]);
  const now = currentPath();
  if (now.domain !== domain || now.year !== year) return;

  const items = result.data || [];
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

  const empty = result.error ? "Konular yüklenemedi. İnternet bağlantını kontrol et." : "Bu alan ve sınıf için henüz konu yok.";
  $$(".path-board").forEach((board) => {
    board.innerHTML = items.length ? progress + '<div class="path-grid">' + cards + "</div>" : '<div class="loading">' + empty + "</div>";
    board.items = items;
  });
}

async function showTopic(item) {
  const note = (await loadReadyNotes())[item.id];
  openTopic = { item, note };
  const done = readJson(DONE_KEY, {});
  $("#topicMeta").textContent = currentPath().domain + " · " + item.year_level + ". sınıf · " + item.semester + ". dönem";
  $("#topicTitle").textContent = item.subject + " — " + item.topic;
  $("#topicBody").innerHTML = note
    ? "<p>" + escapeHtml(note.ozet) + "</p>" +
      "<h4>Bilmen gerekenler</h4><ul>" + note.maddeler.map((m) => "<li>" + escapeHtml(m) + "</li>").join("") + "</ul>" +
      "<h4>Örnek</h4><p>" + escapeHtml(note.ornek) + "</p>" +
      "<h4>Kendini sına</h4>" + note.sorular.map((q) => "<details><summary>" + escapeHtml(q.s) + "</summary><p>" + escapeHtml(q.c) + "</p></details>").join("") +
      '<div class="topic-goal">' + escapeHtml(note.kazanim) + "</div>" +
      '<small>Notora hazır notu: yapay zekâ ile hazırlanmıştır, ders kaynağınla karşılaştır.</small>'
    : "<p>Bu konu için henüz hazır not yok.</p>";
  $("#topicDone").textContent = done[item.id] ? "Tamamlandı işaretini kaldır" : "Bu konuyu tamamladım";
  $("#topicSave").classList.toggle("hidden", !note);
  openModal("#topicModal");
}

function toggleTopicDone() {
  const done = readJson(DONE_KEY, {});
  const id = openTopic.item.id;
  if (done[id]) delete done[id];
  else done[id] = true;
  writeJson(DONE_KEY, done);
  closeModals();
  renderRoadmap();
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
renderRoadmap();
