/* Notora maskotları: çizgili Kalem ve mor Defter. Satır içi SVG, dış dosya/kütüphane yok.
   Sahneler akışın içinde ayrı bir şeritte durur, hiçbir denetimin üstüne binmez.
   Yalnız karakter çizgileri tıklanır; klavye odağı almaz. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var calm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var O = 'stroke="#23302b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';

  /* ---------- karakter iskeleti ---------- */
  function limb(d) {
    return '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#23302b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function leg(side, x, shoe) {
    var dx = side === "l" ? -3 : 3;
    return '<g class="m-leg m-leg-' + side + '" style="transform-origin:' + x + 'px 66px">' + limb("M" + x + " 64L" + (x + dx) + " 86") +
      '<ellipse cx="' + (x + dx * 2) + '" cy="87" rx="6.5" ry="3.8" fill="' + shoe + '" ' + O + "/></g>";
  }
  function arm(side, x, hand) {
    var d = side === "l" ? -1 : 1;
    return '<g class="m-arm m-arm-' + side + '" style="transform-origin:' + x + 'px 44px">' + limb("M" + x + " 44q" + 9 * d + " 5 " + 10 * d + " 17") +
      '<circle cx="' + (x + 10 * d) + '" cy="62" r="4.2" fill="' + hand + '" ' + O + "/></g>";
  }
  function face(y) {
    return '<g class="m-face"><g class="m-eyes" style="transform-origin:32px ' + y + 'px">' +
      '<circle cx="26.5" cy="' + y + '" r="4.6" fill="#fff" ' + O + '/><circle cx="37.5" cy="' + y + '" r="4.6" fill="#fff" ' + O + "/>" +
      '<g class="m-pupils"><circle cx="26.5" cy="' + y + '" r="2.2" fill="#23302b"/><circle cx="37.5" cy="' + y + '" r="2.2" fill="#23302b"/></g></g>' +
      '<path class="m-brows" d="M21 ' + (y - 9) + "l9 4M43 " + (y - 9) + 'l-9 4" fill="none" ' + O + "/>" +
      '<path class="m-smile" d="M26 ' + (y + 8) + 'q6 6 12 0" fill="none" ' + O + "/>" +
      '<path class="m-frown" d="M27 ' + (y + 12) + 'q5-5 10 0" fill="none" ' + O + "/></g>";
  }
  function figure(kind) {
    var body = kind === "pencil"
      ? '<path d="M19 20L32 2l13 18z" fill="#f2d2a2" ' + O + '/><path d="M27.7 8L32 2l4.3 6z" fill="#23302b"/>' +
        '<rect x="18" y="19" width="28" height="49" rx="4" fill="#ffd21f"/>' +
        '<path d="M18 19h28v5H18zM18 46h28v6H18zM18 57h28v6H18z" fill="#1d1d1b"/>' +
        '<rect x="18" y="19" width="28" height="49" rx="4" fill="none" ' + O + "/>" + face(33)
      : '<rect x="12" y="12" width="40" height="55" rx="6" fill="#6a4bd8" ' + O + "/>" +
        '<rect x="17" y="20" width="31" height="34" rx="5" fill="#fbf8ff" ' + O + "/>" +
        '<path d="M20 59h24" stroke="#ff7a66" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M19 8v9M27 8v9M37 8v9M45 8v9" fill="none" ' + O + "/>" + face(33);
    var shoe = kind === "pencil" ? "#1d1d1b" : "#ff7a66", hand = kind === "pencil" ? "#ffd21f" : "#fbf8ff";
    var edge = kind === "pencil" ? 18 : 13;
    return '<svg class="m-fig m-' + kind + '" viewBox="0 0 64 92" focusable="false">' +
      leg("l", 26, shoe) + leg("r", 38, shoe) + body + arm("l", edge, hand) + arm("r", 64 - edge, hand) + "</svg>";
  }
  function el(cls, html) {
    var node = doc.createElement("div");
    node.className = cls;
    node.setAttribute("aria-hidden", "true");
    if (html) node.innerHTML = html;
    return node;
  }
  function actor(kind, cls, x) {
    var move = el("nm-move nm-" + kind[0], '<div class="nm-actor ' + (cls || "") + '" data-kind="' + kind + '"><div class="nm-turn">' + figure(kind) + "</div></div>");
    move.style.setProperty("--x", x);
    return move;
  }

  /* ---------- açılış: oturumda bir kez ---------- */
  (function splash() {
    if (calm.matches) return;
    try {
      if (sessionStorage.getItem("notora_splash")) return;
      sessionStorage.setItem("notora_splash", "1");
    } catch (e) { return; }
    var node = el("nm-splash", '<div class="nm-splash-row">' + figure("pencil") + figure("notebook") + "</div>" +
      '<b class="nm-splash-name">Notora</b><i class="nm-splash-line"></i>');
    var timer = 0;
    function close() {
      clearTimeout(timer);
      node.remove();
      doc.removeEventListener("keydown", close, true);
      doc.removeEventListener("visibilitychange", close);
    }
    timer = setTimeout(close, 2100);
    node.addEventListener("click", close);
    doc.addEventListener("keydown", close, true);
    doc.addEventListener("visibilitychange", close);
    doc.body.appendChild(node);
  })();

  /* ---------- sahneler: [ad, kalem sınıfı, kalem x, defter sınıfı, defter x, dekor] ---------- */
  var BOOK = '<i class="nm-prop nm-openbook"></i><i class="nm-prop nm-idea">💡</i>';
  var SCENES = [
    ["chase", "run", 0.62, "run up", 0.18, ""],
    ["jump", "jumpy", 0.22, "jumpy", 0.66, ""],
    ["rope", "hang", 0.42, "point", 0.72, '<i class="nm-prop nm-rope"></i>'],
    ["squabble", "angry", 0.4, "angry", 0.58, '<i class="nm-prop nm-dust">💢</i>'],
    ["watch", "watch", 0.2, "watch", 0.74, ""],
    ["topple", "wait", 0.3, "wait", 0.62, ""],
    ["study", "read", 0.3, "read", 0.66, BOOK],
    ["ball", "throw", 0.08, "throw", 0.9, '<i class="nm-prop nm-ball"></i>'],
    ["seesaw", "up", 0.24, "up", 0.7, '<i class="nm-prop nm-plank"></i>'],
    ["nap", "sleep", 0.36, "wait", 0.56, '<i class="nm-prop nm-zzz">z z Z</i>'],
    ["dance", "cheer", 0.38, "cheer", 0.58, '<i class="nm-prop nm-notes">♪ ♫</i>'],
    ["peek", "peek", 0, "peek", 1, ""]
  ];
  var recent = [];
  function pickScene() {
    var pool = SCENES.filter(function (s) { return recent.indexOf(s[0]) < 0; });
    var scene = pool[Math.floor(Math.random() * pool.length)];
    recent.push(scene[0]);
    if (recent.length > 5) recent.shift();
    return scene;
  }
  function play(stage, name) {
    var s = name === "cheer"
      ? ["cheer", "cheer", 0.3, "cheer", 0.68, '<i class="nm-prop nm-notes">🎉 Bir konu daha bitti!</i>']
      : name ? SCENES.filter(function (x) { return x[0] === name; })[0] : pickScene();
    stage.textContent = "";
    stage.setAttribute("data-scene", s[0]);
    stage.insertAdjacentHTML("beforeend", s[5]);
    stage.appendChild(actor("pencil", s[1], s[2]));
    stage.appendChild(actor("notebook", s[3], s[4]));
    stage.nmAt = Date.now();
  }
  function clear(stage) {
    stage.textContent = "";
    stage.removeAttribute("data-scene");
  }

  /* ---------- sahne şeritlerini yerleştir ---------- */
  function newStage() { return el("nm-stage"); }
  /* Ekranda en az üçte biri görünen şerit. */
  function onScreen(stage) {
    var r = stage.getBoundingClientRect();
    return r.height > 0 && Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) > r.height * 0.35;
  }
  function canHold(host) {
    if (!host.matches(".panel, .modal-card, section, div")) return false;
    var cs = getComputedStyle(host);
    return !(cs.display.indexOf("flex") > -1 && cs.flexDirection.indexOf("row") === 0);
  }
  function below(node, extra) {
    return node.getBoundingClientRect().bottom + window.scrollY + extra > window.innerHeight - 140;
  }
  function ensureStages() {
    var page = doc.querySelector(".page-view.active");
    if (page) {
      var hosts = [].filter.call(page.children, function (c) {
        return !c.classList.contains("nm-stage") && !c.classList.contains("hidden") && c.offsetHeight > 0;
      });
      var want = hosts.length > 3 ? [hosts[0], hosts[2], hosts[hosts.length - 1]] : hosts;
      var have = page.querySelectorAll(".nm-stage").length;
      want.forEach(function (host, i) {
        if (have >= 3 || host.nmStage && host.nmStage.isConnected) return;
        var stage = newStage();
        /* İlk şerit açılışta görünmeli: panel uzunsa karakterler en üstte beklesin. */
        var tall = i === 0 && below(host, 92);
        if (canHold(host)) host.insertBefore(stage, tall ? host.firstChild : null);
        else page.insertBefore(stage, tall ? host : host.nextSibling);
        host.nmStage = stage;
        have++;
      });
      /* İçerik sonradan yüklenip ilk şeridi ekran dışına ittiyse yukarı al. */
      var first = hosts[0], top = first && first.nmStage;
      if (top && top.parentNode === first && first.firstChild !== top && below(top, 0)) first.insertBefore(top, first.firstChild);
    }
    doc.querySelectorAll(".modal:not(.hidden) .modal-card").forEach(function (card) {
      if (card.nmStage && card.nmStage.isConnected) return;
      card.nmStage = newStage();
      card.appendChild(card.nmStage);
    });
  }

  /* En çok iki sahne canlıdır; açık pencere varsa yalnız onunki. */
  var pendingCheer = false;
  function update() {
    ensureStages();
    var modal = doc.querySelector(".modal:not(.hidden)");
    var live = [].filter.call(doc.querySelectorAll(".nm-stage:not(.nm-cardcheer)"), function (s) {
      return onScreen(s) && (modal ? modal.contains(s) : !s.closest(".modal"));
    }).slice(0, 2);
    doc.querySelectorAll(".nm-stage[data-scene]:not(.nm-cardcheer)").forEach(function (s) { if (live.indexOf(s) < 0) clear(s); });
    live.forEach(function (s) {
      if (pendingCheer && !modal) { play(s, "cheer"); pendingCheer = false; }
      else if (!s.hasAttribute("data-scene")) play(s);
    });
    var box = doc.querySelectorAll("main .loading, main .sr-empty");
    box.forEach(function (b) {
      var empty = b.classList.contains("sr-empty") || /bulunamadı|henüz|yüklenemedi/i.test(b.textContent);
      b.classList.toggle("nm-empty", empty);
      var friend = b.querySelector(":scope > .nm-buddy");
      if (empty && !friend) b.prepend(el("nm-buddy", '<div class="nm-actor wait" data-kind="notebook">' + figure("notebook") + "</div>"));
      else if (!empty && friend) friend.remove();
    });
  }
  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; update(); }, 60);
  }
  function ours(node) {
    return node.nodeType === 1 ? /(^| )nm-/.test(node.getAttribute("class") || "") || !!node.closest(".nm-stage, .nm-buddy, .nm-say") : node.parentNode && ours(node.parentNode);
  }
  if ("MutationObserver" in window) {
    new MutationObserver(function (list) {
      var foreign = list.some(function (m) {
        if (m.type === "attributes") return !ours(m.target);
        if (m.target.closest && m.target.closest(".nm-stage, .nm-buddy, .nm-say")) return false;
        var nodes = [].slice.call(m.addedNodes).concat([].slice.call(m.removedNodes));
        return nodes.some(function (n) { return !(n.nodeType === 1 && /(^| )nm-/.test(n.getAttribute("class") || "")); });
      });
      if (foreign) queue();
    }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }
  window.addEventListener("hashchange", function () {
    hush();
    doc.querySelectorAll(".nm-stage:not(.nm-cardcheer)").forEach(clear);
    queue();
    setTimeout(queue, 600);
  });

  /* Zamanla yeni sahne; sekme gizliyken her şey durur. */
  var rotor = 0;
  function sync() {
    root.classList.toggle("nm-paused", doc.hidden);
    clearInterval(rotor);
    if (!doc.hidden && !calm.matches) rotor = setInterval(function () {
      doc.querySelectorAll(".nm-stage[data-scene]:not(.nm-cardcheer)").forEach(function (s) {
        if (Date.now() - s.nmAt > 17000 && !(say && s.contains(say.nmFor))) play(s);
      });
    }, 3000);
  }
  doc.addEventListener("visibilitychange", sync);

  /* ---------- işaretçiyi izleyen gözler ---------- */
  var px = 0, py = 0, looking = false;
  function look() {
    looking = false;
    doc.querySelectorAll(".nm-stage .nm-actor.watch, .nm-stage .nm-actor.wait, .nm-stage .nm-actor.peek").forEach(function (a) {
      var r = a.getBoundingClientRect();
      var dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 3), d = Math.hypot(dx, dy) || 1;
      a.querySelector(".m-pupils").setAttribute("transform", "translate(" + (2.2 * dx / d).toFixed(1) + " " + (2.2 * dy / d).toFixed(1) + ")");
      if (a.classList.contains("watch")) a.style.setProperty("--tilt", Math.max(-8, Math.min(8, dx / 30)).toFixed(1) + "deg");
    });
  }
  function track(e) {
    if (calm.matches || doc.hidden) return;
    px = e.clientX; py = e.clientY;
    if (!looking) { looking = true; requestAnimationFrame(look); }
  }
  doc.addEventListener("pointermove", track, { passive: true });
  doc.addEventListener("pointerdown", track, { passive: true });

  /* ---------- tıklayınca söz ---------- */
  var QUOTES = [
    "Bugün bir sayfa bile ileri gitmektir.", "Başlamak, işin en zor yarısı. Gerisi gelir!", "25 dakika odaklan, sonra mola senin.",
    "Yanlış cevap, öğrenmenin ilk taslağıdır.", "Kendine anlat: anlatabiliyorsan öğrendin.", "Telefonu bir köşeye, dikkati derse!",
    "Küçük adımlar büyük notlar getirir.", "Dünkü senden bir konu öndesin.", "Zorsa değerlidir. Devam!",
    "Bir bardak su iç, sonra devam edelim.", "Önce soruyu dene, sonra çözüme bak.", "Tekrar, hafızanın en iyi arkadaşı.",
    "Yorulduysan dinlen, vazgeçme.", "Mükemmel plan değil, yapılan plan kazandırır.", "Bu konu da senden kurtulamaz!",
    "Sınav haftası gelmeden sen hazır ol.", "Her işaretlediğin satır bir yatırım.", "Uykunu al; beyin notları gece dosyalar.",
    "Anlamadığın yeri not al, yarın fethederiz.", "Sen yapabilirsin, ben şahidim.", "Bir konu seç, birlikte bakalım.",
    "Erteleme canavarı beş dakikaya dayanamaz.", "Kalemin ucu gibi sivri bir odak!", "Kıyaslama yok, sadece kendi ilerlemen.",
    "Az ama her gün: sihir bu.", "Soru sormak cesaret işidir.", "Bitirince kendine küçük bir ödül ver.",
    "Masanı topla, kafan da toplansın.", "Bugünün emeği sınavda sana göz kırpar.", "Hata yaptın mı? Harika, artık biliyorsun.",
    "İlk soru ısınma, gerisi akar.", "Derin bir nefes al. Hazırsın.", "Kendi özetini yazarsan iki kez öğrenirsin.",
    "Merak et, gerisi kendiliğinden gelir.", "Zorlandığın an, beynin büyüdüğü an.", "Hadi, bir kart daha!"
  ];
  var bag = [], last = "";
  function quote() {
    if (!bag.length) bag = QUOTES.filter(function (q) { return q !== last; });
    last = bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
    return last;
  }
  var say = null, sayTimer = 0;
  function hush() {
    clearTimeout(sayTimer);
    if (say) { say.remove(); say = null; }
  }
  function speak(who) {
    hush();
    say = el("nm-say");
    say.removeAttribute("aria-hidden");
    say.setAttribute("role", "status");
    say.textContent = quote();
    say.nmFor = who;
    doc.body.appendChild(say);
    var a = who.getBoundingClientRect(), w = say.offsetWidth, h = say.offsetHeight, vw = root.clientWidth;
    var left = Math.max(8, Math.min(vw - w - 8, a.left + a.width / 2 - w / 2));
    var top = a.top - h - 8;
    if (top < 8) top = Math.min(window.innerHeight - h - 8, a.bottom + 8);
    say.style.left = left + "px";
    say.style.top = Math.max(8, top) + "px";
    sayTimer = setTimeout(hush, 3500);
  }
  var lastTopic = null;
  doc.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var who = e.target.closest(".nm-actor");
    if (who) { speak(who); return; }
    var topic = e.target.closest("[data-topic]");
    if (topic) lastTopic = topic.getAttribute("data-topic");
  }, true);
  window.addEventListener("scroll", function () { hush(); queue(); }, { passive: true, capture: true });
  window.addEventListener("resize", queue);

  /* ---------- konu bitince kutlama: tamamlanan kartın içinde, akışta ---------- */
  doc.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("#topicDone");
    if (!btn || btn.textContent.trim() !== "Bu konuyu tamamladım") return;
    var tries = 0;
    (function place() {
      var target = [].filter.call(doc.querySelectorAll('[data-topic="' + lastTopic + '"]'), function (n) { return n.getClientRects().length; })[0];
      var card = target && target.closest(".done");
      if (!card && ++tries < 15) { setTimeout(place, 200); return; }
      if (!card) { pendingCheer = true; queue(); return; }
      var stage = el("nm-stage nm-cardcheer");
      card.appendChild(stage);
      play(stage, "cheer");
      setTimeout(function () { stage.remove(); }, 4500);
    })();
  }, true);

  sync();
  queue();
  setTimeout(queue, 900);
})();
