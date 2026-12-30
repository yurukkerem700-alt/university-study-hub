/* Notora — Ana sayfa araması: ders konuları ve hazır notlar, kaynaklar, takvim,
   üniversite ve bölümler. Sonuçlar yazdığın yerde, ana sayfada görünür.
   app.js'teki db, cache, foldTr, hasWords, queryWords ve roadmap.js'teki showTopic kullanılır. */
(function () {
  "use strict";

  const LIMIT = 6;
  const form = $("#searchForm");
  const input = $("#searchInput");
  const clear = $("#searchClear");
  const box = $("#homeResults");
  const panel = box.closest(".home-search");
  let topics = null;
  let topicsLoad = null;
  let failed = false;
  let expanded = new Set();
  let actions = [];
  let timer = 0;

  function loadTopics() {
    topicsLoad ||= Promise.all([db.from("study_catalog").select("*").limit(2000), loadReadyNotes()])
      .then(([result, notes]) => {
        if (result.error) throw result.error;
        failed = false;
        topics = (result.data || []).map((item) => {
          const note = notes[item.id];
          return {
            item,
            note,
            title: foldTr(item.subject + " " + item.topic),
            text: foldTr([item.subject, item.topic, item.domain, item.skill, note?.ozet, ...(note?.maddeler || []),
              note?.ornek, note?.kazanim, ...(note?.sorular || []).flatMap((q) => [q.s, q.c])].join(" ")),
          };
        });
      })
      .catch((error) => {
        console.warn("Konular aranamadı:", error);
        failed = true;
        topicsLoad = null;
      });
    return topicsLoad;
  }

  // Başlığında geçen konular önce gelir.
  function matchTopics(words) {
    if (!topics) return [];
    const rank = (row) => (foldedHas(words, row.title) ? 0 : 1);
    return topics
      .filter((row) => foldedHas(words, row.text))
      .sort((a, b) => rank(a) - rank(b) || a.item.year_level - b.item.year_level || a.item.id - b.item.id);
  }

  const topicHit = ({ item, note }) => ({
    title: item.subject + " — " + item.topic,
    meta: [item.domain, item.year_level + ". sınıf", note ? "Ders notu hazır" : "Konu"].join(" · "),
    run: () => showTopic(item),
  });

  const link = (url) => () => window.open(url, "_blank", "noopener");

  function openCatalog(kind, setup) {
    document.querySelector('.catalog-tab[data-kind="' + kind + '"]').click();
    catalogState.city = "all";
    catalogState.level = "all";
    $("#catalogCity").value = "all";
    $("#catalogLevel").value = "all";
    setup();
    renderCatalog();
    window.location.hash = "#/catalog";
    window.scrollTo(0, 0);
  }

  function groups(words) {
    const isTurkey = (item) => foldTr(item?.region) === "türkiye";
    const programNames = [...new Set(cache.programs.map((program) => program.name))]
      .filter((name) => hasWords(words, name))
      .sort((a, b) => a.length - b.length || a.localeCompare(b, "tr"));

    return [
      ["topics", "Ders konuları ve notları", matchTopics(words).map(topicHit)],
      ["programs", "Bölümler ve programlar", programNames.map((name) => ({
        title: name,
        meta: "Bu bölümü okutan üniversiteleri gör",
        run: () => openCatalog("offers", () => { catalogState.q = name; $("#catalogSearch").value = name; }),
      }))],
      ["universities", "Üniversiteler", cache.universities
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => isTurkey(item) && hasWords(words, item.name, item.city))
        .map(({ item, index }) => ({
          title: item.name,
          meta: [item.city, item.type, "Bölümlerini gör"].filter(Boolean).join(" · "),
          run: () => openCatalog("universities", () => { catalogState.uni = index; }),
        }))],
      ["events", "Takvim", cache.events
        .filter((item) => hasWords(words, item.title, item.organizer, item.category))
        .map((item) => ({
          title: item.title,
          meta: [new Date(item.event_date).toLocaleDateString("tr-TR"), item.organizer, isPastEvent(item) ? "Geçmiş" : "", "Kaynağa git ↗"].filter(Boolean).join(" · "),
          run: link(item.source_url),
        }))],
      ["resources", "Kaynaklar", cache.resources
        .filter((item) => hasWords(words, item.title, item.summary, item.source_name, item.category, (item.tags || []).join(" ")))
        .map((item) => ({ title: item.title, meta: item.source_name + " · Kaynağı aç ↗", run: link(item.source_url) }))],
      ["notes", "Öğrenci notları", cache.notes
        .filter((note) => hasWords(words, note.title, note.description, note.topic, note.lecturer, note.university, note.department))
        .map((note) => ({
          title: note.title,
          meta: [note.department, note.university, note.content_type].filter(Boolean).join(" · "),
          run: () => (note.file_path ? openNoteReader(note) : showToast("Bu notta henüz dosya yok.")),
        }))],
    ];
  }

  let pending = false;

  function render() {
    const query = input.value.trim();
    const words = queryWords(query);
    const active = query.length > 0;
    clear.classList.toggle("hidden", !active);
    box.classList.toggle("hidden", !active);
    panel.classList.toggle("searching", active);
    actions = [];
    if (!active) { box.innerHTML = ""; return; }

    if (words.join("").length < 2) {
      box.innerHTML = '<p class="hit-summary">Aramak için en az 2 harf yaz.</p>';
      return;
    }

    let total = 0;
    const html = groups(words).map(([key, label, hits]) => {
      if (!hits.length) return "";
      total += hits.length;
      const shown = expanded.has(key) ? hits.slice(0, 100) : hits.slice(0, LIMIT);
      return '<div class="hit-group"><h2>' + label + " (" + hits.length + ")</h2><div class=\"hit-list\">" +
        shown.map((hit) => '<button type="button" class="hit" data-hit="' + (actions.push(hit.run) - 1) + '"><b>' +
          escapeHtml(hit.title) + "</b><small>" + escapeHtml(hit.meta) + "</small></button>").join("") +
        "</div>" + (hits.length > shown.length && !expanded.has(key)
          ? '<button type="button" class="secondary-btn hit-more" data-more="' + key + '">Daha fazla göster</button>'
          : "") + "</div>";
    }).join("");

    const status = pending
      ? '<p class="hit-summary">Aranıyor…</p>'
      : total
        ? '<p class="hit-summary">“' + escapeHtml(query) + "” için " + total + " sonuç</p>"
        : '<div class="hit-summary">“' + escapeHtml(query) + "” için sonuç bulunamadı. Daha kısa ya da farklı bir kelime dene.</div>";
    const warning = failed ? '<p class="hit-summary">Ders konuları yüklenemedi; internet bağlantını kontrol et.</p>' : "";
    box.innerHTML = status + warning + html;
  }

  function search() {
    expanded = new Set();
    if (!input.value.trim()) { pending = false; render(); return; }
    const loads = [loadTopics(), loadCatalog(), liveLoad || loadAll()];
    pending = true;
    render();
    loads.forEach((load) => Promise.resolve(load).then(render));
    Promise.allSettled(loads).then(() => { pending = false; render(); });
  }

  function reset() {
    input.value = "";
    search();
    input.focus();
  }

  form.addEventListener("submit", (event) => { event.preventDefault(); clearTimeout(timer); search(); });
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(search, 180); });
  input.addEventListener("keydown", (event) => { if (event.key === "Escape") reset(); });
  clear.addEventListener("click", reset);
  box.addEventListener("click", (event) => {
    const more = event.target.closest("[data-more]");
    if (more) { expanded.add(more.dataset.more); render(); return; }
    const hit = event.target.closest("[data-hit]");
    if (hit) actions[Number(hit.dataset.hit)]?.();
  });

  // Keşfet sayfasındaki arama da ders konularını gösterir.
  window.NotoraSearch = {
    topicCards(query) {
      if (!topics) { loadTopics().then(() => { if (topics) renderResults(); }); return []; }
      return matchTopics(queryWords(query)).slice(0, 30).map(({ item, note }) =>
        '<article class="result-card catalog-result"><div class="result-top"><span class="source-badge official">DERS KONUSU</span><span class="result-kind">' +
        escapeHtml(item.domain) + " · " + item.year_level + ". sınıf</span></div><h3>" + escapeHtml(item.subject + " — " + item.topic) +
        "</h3><p>" + escapeHtml(note?.ozet || item.skill || "") + '</p><div class="result-foot"><small>' + item.semester +
        '. dönem</small><div class="result-actions"><button class="secondary-btn" type="button" data-open-topic="' + item.id + '">' +
        (note ? "Ders notunu aç" : "Konuyu aç") + "</button></div></div></article>");
    },
  };
  $("#resultsGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-topic]");
    const row = button && topics?.find((entry) => entry.item.id === Number(button.dataset.openTopic));
    if (row) showTopic(row.item);
  });
  if (state.q && currentRoute() === "discover") renderResults();
})();

/* Ana sayfa: selamlama, "kaldığın yerden devam et" kartı ve kısayollar. */
(function () {
  "use strict";

  const hour = new Date().getHours();
  $("#homeGreeting").textContent =
    (hour < 5 ? "İyi geceler" : hour < 12 ? "Günaydın" : hour < 18 ? "İyi günler" : "İyi akşamlar") +
    "! Bugün ne çalışıyoruz?";

  const card = $("#homeContinue");
  const board = $("#pageHome .path-board");
  let next = null;

  // roadmap.js konu listesini her yazdığında (alan, sınıf ya da tamamlanma değişince) kart yenilenir.
  function renderContinue() {
    const items = board.items || [];
    card.classList.toggle("hidden", !items.length);
    if (!items.length) return;
    const done = readJson(DONE_KEY, {});
    const count = items.filter((item) => done[item.id]).length;
    const { domain, year } = currentPath();
    next = items.find((item) => !done[item.id]) || null;
    const action = next
      ? '<button class="primary-btn" type="button" data-continue>Notu aç →</button>'
      : year < 4
        ? '<button class="primary-btn" type="button" data-next-year="' + (year + 1) + '">' + (year + 1) + ". sınıfa geç →</button>"
        : "";
    card.innerHTML =
      "<div><small>" + (count ? "Kaldığın yerden devam et" : "Buradan başla") + " · " + escapeHtml(domain) + ", " + year + ". sınıf</small>" +
      "<h2>" + escapeHtml(next ? next.subject + " — " + next.topic : "Bu sınıfın bütün konularını tamamladın!") + "</h2>" +
      '<progress max="' + items.length + '" value="' + count + '"></progress>' +
      "<span>" + count + " / " + items.length + " konu tamamlandı</span></div>" + action;
  }

  new MutationObserver(renderContinue).observe(board, { childList: true });
  if (board.items) renderContinue();
  card.addEventListener("click", (event) => {
    if (event.target.closest("[data-continue]") && next) showTopic(next);
    const year = event.target.closest("[data-next-year]");
    if (year) setPath({ year: Number(year.dataset.nextYear) });
  });

  $("#homeShortcuts").addEventListener("click", (event) => {
    const view = event.target.closest("[data-roadmap-view]")?.dataset.roadmapView;
    if (view) document.querySelector('.rm-tab[data-view="' + view + '"]')?.click();
  });
})();
