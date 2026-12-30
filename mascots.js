/* Notora maskotları: çizgili Kalem ve mor Defter. Satır içi SVG, dış dosya/kütüphane yok.
   Sahneler akışın içinde ayrı bir şeritte durur, hiçbir denetimin üstüne binmez.
   Yalnız karakter çizgileri tıklanır; klavye odağı almaz. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var calm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var O = 'stroke="#23302b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';

  function el(cls, html) {
    var node = doc.createElement("div");
    node.className = cls;
    node.setAttribute("aria-hidden", "true");
    if (html) node.innerHTML = html;
    return node;
  }
  /* ---------- iskelet: iki eklemli kol/bacak (ters kinematik) ---------- */
  var NS = "http://www.w3.org/2000/svg", INK = "#23302b";
  (function defs() {
    function grad(id, stops) {
      return '<linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="0">' + stops.map(function (s) {
        return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + (s[2] == null ? 1 : s[2]) + '"/>';
      }).join("") + "</linearGradient>";
    }
    var s = doc.createElementNS(NS, "svg");
    s.setAttribute("class", "nm-defs"); s.setAttribute("aria-hidden", "true"); s.setAttribute("width", "0"); s.setAttribute("height", "0");
    s.innerHTML = "<defs>" + grad("nmY", [[0, "#ffe978"], [0.45, "#ffd21f"], [1, "#e09a00"]]) +
      grad("nmV", [[0, "#8f73f2"], [0.5, "#6a4bd8"], [1, "#46309c"]]) +
      grad("nmW", [[0, "#f8dfb4"], [1, "#d3a468"]]) +
      grad("nmShade", [[0, "#fff", 0.28], [0.4, "#fff", 0], [1, "#000", 0.22]]) + "</defs>";
    doc.body.appendChild(s);
  })();

  var RIG = {
    pencil: { sx: 13, sy: -46, shoe: "#23302b", hand: "#ffd21f", art:
      '<path d="M-15-66L0-90l15 24z" fill="url(#nmW)" stroke="' + INK + '" stroke-width="2"/><path d="M-5-82L0-90l5 8q-5 3-10 0z" fill="' + INK + '"/>' +
      '<rect x="-16" y="-68" width="32" height="48" rx="7" fill="url(#nmY)"/>' +
      '<path d="M-16-38q16 4 32 0v7q-16 4-32 0zM-16-27q16 4 32 0v3q-2 4-7 4h-18q-5 0-7-4zM-16-68q16 4 32 0v3q-16 4-32 0z" fill="#22211d"/>' +
      '<rect x="-16" y="-68" width="32" height="48" rx="7" fill="url(#nmShade)" stroke="' + INK + '" stroke-width="2.2"/>', fy: -52 },
    notebook: { sx: 18, sy: -42, shoe: "#ff6f59", hand: "#fff", art:
      '<rect x="-17" y="-70" width="40" height="50" rx="6" fill="#e8e2ff" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="-21" y="-73" width="40" height="53" rx="7" fill="url(#nmV)" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<rect x="-15" y="-66" width="29" height="34" rx="6" fill="#fbf9ff" stroke="' + INK + '" stroke-width="1.6"/>' +
      '<path d="M-12-26h23" stroke="#ff6f59" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M-13-78v9M-5-78v9M3-78v9M11-78v9" stroke="#cfd6da" stroke-width="3.4" stroke-linecap="round"/>', fy: -53 }
  };
  function svgEl(tag, attrs, parent) {
    var n = doc.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function makeLimb(parent) {
    var o = svgEl("path", { fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent);
    var i = svgEl("path", { fill: "none", stroke: "#4b5b55", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent);
    return function (d) { o.setAttribute("d", d); i.setAttribute("d", d); };
  }
  /* a kökünden t hedefine iki kemik; bend dirseğin/dizin hangi yana büküleceği */
  function ik(ax, ay, tx, ty, len, bend) {
    var dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 0.01, max = len * 2 - 0.05;
    if (d > max) { tx = ax + dx * max / d; ty = ay + dy * max / d; dx = tx - ax; dy = ty - ay; d = max; }
    var h = Math.sqrt(Math.max(0, len * len - d * d / 4)) * bend;
    return { x: tx, y: ty, d: "M" + f(ax) + " " + f(ay) + "L" + f(ax + dx / 2 - dy / d * h) + " " + f(ay + dy / 2 + dx / d * h) + "L" + f(tx) + " " + f(ty) };
  }
  function f(n) { return Math.round(n * 10) / 10; }

  function makeRig(svg, kind) {
    var c = RIG[kind], r = { kind: kind, c: c, spring: {} };
    r.shadow = svgEl("ellipse", { rx: 20, ry: 4, fill: "#16241e", opacity: 0.18 }, svg);
    r.g = svgEl("g", { class: "nm-actor", "data-kind": kind }, svg);
    var legs = [makeLimb(r.g), makeLimb(r.g)];
    r.shoes = [0, 1].map(function () {
      return svgEl("path", { d: "M-6 0q-2-7 5-7t9 4q2 3-2 3z", fill: c.shoe, stroke: INK, "stroke-width": 1.6 }, r.g);
    });
    r.legs = legs;
    r.body = svgEl("g", {}, r.g);
    r.body.innerHTML = c.art;
    var face = svgEl("g", { transform: "translate(0 " + c.fy + ")" }, r.body);
    r.eyes = [-6.5, 6.5].map(function (x) {
      var e = svgEl("g", {}, face);
      svgEl("ellipse", { rx: 5.6, ry: 6.6, fill: "#fff", stroke: INK, "stroke-width": 1.6 }, e);
      var p = svgEl("g", {}, e);
      svgEl("circle", { r: 3, fill: INK }, p);
      svgEl("circle", { cx: 1, cy: -1.2, r: 1.1, fill: "#fff" }, p);
      return { x: x, g: e, p: p };
    });
    r.brows = [0, 1].map(function () { return svgEl("path", { d: "M-4.5 0q4.500-3 9 0", fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round" }, face); });
    svgEl("circle", { cx: -11, cy: 8, r: 3, fill: "#ff7d7d", opacity: 0.55 }, face);
    svgEl("circle", { cx: 11, cy: 8, r: 3, fill: "#ff7d7d", opacity: 0.55 }, face);
    r.mouth = svgEl("path", { fill: "#7a2430", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round", "stroke-linecap": "round" }, face);
    r.arms = [makeLimb(r.body), makeLimb(r.body)];
    r.hands = [0, 1].map(function () { return svgEl("circle", { r: 4.6, fill: c.hand, stroke: INK, "stroke-width": 1.8 }, r.body); });
    return r;
  }
  var MOUTH = {
    smile: ["M-6 10q6 6 12 0", 0], grin: ["M-7 9h14q-1 9-7 9t-7-9z", 1], o: ["M-3 12a3 3.6 0 1 0 6 0a3 3.6 0 1 0-6 0z", 1],
    frown: ["M-5 14q5-5 10 0", 0], flat: ["M-4 12h8", 0], wavy: ["M-6 12q3-4 6 0t6 0", 0]
  };
  /* Yaylı takip: eller ve gövde hedefi hafifçe aşıp yerine oturur. */
  function spring(r, key, target, dt, k, damp) {
    var s = r.spring[key] || (r.spring[key] = { p: target, v: 0 });
    if (!dt) { s.p = target; s.v = 0; return target; }
    for (var i = 0, h = dt / 2; i < 2; i++) { s.v += ((target - s.p) * k - s.v * damp) * h; s.p += s.v * h; }
    return s.p;
  }
  function draw(r, p, dt, sc, ground) {
    var lean = spring(r, "lean", p.lean || 0, dt, 180, 16), sy = spring(r, "sy", p.sy || 1, dt, 420, 17);
    sy = Math.max(0.6, Math.min(1.35, sy));
    var sx = 1 / Math.sqrt(sy), drop = p.drop || 0, lift = p.y || 0, rot = p.rot || 0;
    r.g.setAttribute("transform", "translate(" + f(p.x) + " " + f(ground - lift) + ") scale(" + sc + ") rotate(" + f(rot) + " 0 " + (p.pivot || 0) + ")");
    var shrink = Math.max(0.35, 1 - lift / 110);
    r.shadow.setAttribute("transform", "translate(" + f(p.x - Math.sin(rot * Math.PI / 180) * 30 * sc) + " " + (ground + 1) + ") scale(" + f(sc * shrink * (1 + Math.abs(rot) / 90)) + " " + f(sc * shrink) + ")");
    r.body.setAttribute("transform", "translate(0 " + f(drop - 24) + ") rotate(" + f(lean) + ") scale(" + f(sx) + " " + f(sy) + ") translate(0 24)");
    var a = lean * Math.PI / 180, feet = p.feet || [[-9, 0], [9, 0]];
    [0, 1].forEach(function (i) {
      var side = i ? 1 : -1, hx = side * 7 * sx, hy0 = 0;
      var x = hx * Math.cos(a) - hy0 * Math.sin(a), y = -24 + drop + hx * Math.sin(a);
      var leg = ik(x, y, feet[i][0], feet[i][1] - 2, 11.8, p.knee || -side);
      r.legs[i](leg.d);
      r.shoes[i].setAttribute("transform", "translate(" + f(leg.x) + " " + f(leg.y + 2) + ") scale(" + (p.toe || side) + " 1) rotate(" + f(p.y > 3 || feet[i][1] < -2 ? 18 : 0) + ")");
    });
    var hands = p.hands || [[-26, -28], [26, -28]];
    [0, 1].forEach(function (i) {
      var side = i ? 1 : -1, ax = side * r.c.sx, ay = r.c.sy;
      var tx = spring(r, "hx" + i, hands[i][0], dt, 230, 17), ty = spring(r, "hy" + i, hands[i][1], dt, 230, 17);
      var arm = ik(ax, ay, tx, ty, 12, -side);
      r.arms[i](arm.d);
      r.hands[i].setAttribute("cx", f(arm.x)); r.hands[i].setAttribute("cy", f(arm.y));
    });
    r.clock = (r.clock || (r.kind === "pencil" ? 0.7 : 2.4)) + (dt || 0);
    var blink = r.clock % 3.4 < 0.13 ? 0.12 : 1;
    var open = p.eyes == null ? 1 : p.eyes, look = p.look || [0, 0];
    var lx = spring(r, "lx", look[0], dt, 300, 30), ly = spring(r, "ly", look[1], dt, 300, 30);
    r.eyes.forEach(function (e) {
      e.g.setAttribute("transform", "translate(" + e.x + " 0) scale(1 " + f(Math.min(open, blink) || 0.1) + ")");
      e.p.setAttribute("transform", "translate(" + f(lx * 2.4) + " " + f(ly * 2.6) + ")");
    });
    var brow = p.brow || 0;
    r.brows.forEach(function (b, i) {
      b.setAttribute("transform", "translate(" + (i ? 6.5 : -6.5) + " " + f(-10 - (p.raise || 0)) + ") rotate(" + f((i ? -1 : 1) * brow) + ")");
    });
    var m = MOUTH[p.mouth || "smile"];
    r.mouth.setAttribute("d", m[0]); r.mouth.style.fillOpacity = m[1];
  }
  function still(kind, pose, w, h, sc) {
    var s = svgEl("svg", { class: "nm-still", viewBox: "0 0 " + w + " " + h, width: w, height: h, focusable: "false" });
    draw(makeRig(s, kind), pose, 0, sc, h - 6);
    return s;
  }

  /* ---------- zaman yardımcıları ---------- */
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, b) { return cl((t - a) / (b - a)); }
  function io(u) { return u * u * (3 - 2 * u); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function arc(u) { return 4 * u * (1 - u); }
  /* Ayak yere basılıyken sabit kalır: adım evresi alınan yola bağlıdır. */
  function gait(p, x, dir, run) {
    var S = run ? 34 : 22, lift = run ? 11 : 6, d = x * dir / p.s;
    p.x = x; p.toe = dir;
    p.feet = [0, 0.5].map(function (off) {
      var u = d / S + off, fr = u - Math.floor(u), sw = fr < 0.5 ? 0 : (fr - 0.5) * 2;
      var rel = S / 4 - fr * S + (fr < 0.5 ? 0 : S * io(sw));
      return [rel * dir, -Math.sin(Math.PI * sw) * lift];
    });
    var c = Math.cos(d / S * Math.PI * 4);
    p.drop = (run ? 2.6 : 1.4) * c; p.sy = 1 - (run ? 0.07 : 0.03) * c; p.lean = dir * (run ? 14 : 5); p.knee = -dir; p.look = [dir, 0];
    var sw2 = Math.sin(d / S * Math.PI * 2) * (run ? 15 : 8);
    p.hands = [[-24 + sw2 * dir, -34 - (run ? 6 : 0) + Math.abs(sw2) * 0.2], [24 + sw2 * dir, -34 - (run ? 6 : 0) + Math.abs(sw2) * 0.2]];
  }
  /* a→b arasında yürür/koşar; arası dışında dokunmaz */
  function go(p, t, a, b, x0, x1, run) {
    if (t < a) { p.x = x0; return; }
    if (t >= b) { p.x = x1; return; }
    gait(p, lerp(x0, x1, run ? seg(t, a, b) : io(seg(t, a, b))), x1 > x0 ? 1 : -1, run);
  }
  /* çömel → sıçra → yere yaylan */
  function hop(p, t, at, dur, h) {
    var u = seg(t, at, at + dur);
    if (t > at - 0.22 && t < at) { p.drop = 7; p.sy = 0.78; }
    else if (u > 0 && u < 1) { p.y = arc(u) * h; p.sy = 1 + 0.2 * Math.abs(1 - 2 * u); p.feet = [[-9, -7 * arc(u)], [9, -7 * arc(u)]]; }
    else if (t >= at + dur && t < at + dur + 0.16) { p.drop = 7; p.sy = 0.72; }
  }
  function arms(p, lx, ly, rx, ry) { p.hands = [[lx, ly], [rx, ry]]; }
  function yay(p, t) { p.mouth = "grin"; p.raise = 3; var w = Math.sin(t * 14) * 5; arms(p, -27 + w, -66, 27 - w, -66); }
  function fx(out, t, at, dur, make) { if (t >= at && t < at + dur) make((t - at) / dur); }
  function dust(out, t, at, x) {
    fx(out, t, at, 0.5, function (u) {
      [-1, -0.45, 0.45, 1].forEach(function (k) { out.push(["circle", { cx: x + k * (10 + 24 * u), cy: out.g - 4 - 8 * u * Math.abs(k), r: 6 * (1 - u) + 1, fill: "#c3cdc6", opacity: 1 - u }]); });
    });
  }
  function star(out, t, at, x, y) {
    fx(out, t, at, 0.55, function (u) {
      var d = "", r = 8 + 20 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2);
      for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8 + u, q = i % 2 ? r * 0.45 : r; d += (i ? "L" : "M") + f(x + Math.cos(a) * q) + " " + f(y + Math.sin(a) * q); }
      out.push(["path", { d: d + "z", fill: "#ffd21f", stroke: "#e8590c", "stroke-width": 2, opacity: 1 - u * u }]);
    });
  }
  function word(out, t, at, dur, x, y, s) {
    fx(out, t, at, dur, function (u) { out.push(["text", { x: x, y: y - 6 * u, "text-anchor": "middle", class: "nm-word", opacity: u > 0.8 ? (1 - u) * 5 : 1 }, s]); });
  }
  function dizzy(out, t, a, b, x, y) {
    if (t < a || t > b) return;
    [0, 2.1, 4.2].forEach(function (k) { out.push(["text", { x: x + Math.cos(t * 6 + k) * 18, y: y + Math.sin(t * 6 + k) * 5, "text-anchor": "middle", class: "nm-word", fill: "#e8a200" }, "★"]); });
  }

  /* ---------- hikâyeler: kurulum → olay → tepki. P kalem, N defter, W şerit eni, s ölçek ---------- */
  var SCENES = {
    tag: [8.5, function (t, P, N, W, s, out) {
      var L = W * 0.12, R = W * 0.86, mid = W * 0.55;
      N.x = mid; P.x = L; N.look = [Math.sin(t * 1.3), 0];
      go(P, t, 0.2, 1.8, L, mid - 48 * s, false);
      if (t > 1.8 && t < 2.5) { P.lean = 12; arms(P, -26, -30, 45, -46); P.look = [1, 0]; P.mouth = "grin"; }
      word(out, t, 2.3, 0.7, mid, 18, "Ebe!");
      if (t > 2.4) { N.mouth = "o"; N.raise = 4; N.look = [-1, 0]; }
      hop(N, t, 2.55, 0.45, 20);
      go(P, t, 2.6, 4.2, mid - 48 * s, R, true);
      if (t > 3.1 && t < 3.6) { N.mouth = "frown"; N.brow = 18; N.lean = -10; N.drop = 4; }
      go(N, t, 3.6, 5.2, mid, R - 36 * s, true);
      if (t >= 2.6 && t < 5.2) { P.mouth = "grin"; if (t > 3.6) { N.mouth = "grin"; N.brow = 14; } }
      dust(out, t, 2.6, mid - 48 * s); dust(out, t, 4.2, R);
      if (t > 4.2 && t < 5.2) { P.lean = -16; P.look = [-1, 0]; P.mouth = "o"; }
      star(out, t, 5.2, R - 18 * s, out.g - 45 * s); dust(out, t, 5.2, R - 18 * s);
      if (t >= 5.2) {
        var u = io(seg(t, 5.2, 5.6));
        P.x = R + 6 * u; N.x = R - 36 * s - 26 * u; P.sy = t < 5.4 ? 0.7 : 1; N.sy = P.sy;
        if (t < 6.6) { P.mouth = N.mouth = "wavy"; P.drop = N.drop = 6 * u; }
        else { P.mouth = N.mouth = "grin"; P.look = [-1, 0]; N.look = [1, 0]; P.drop = N.drop = Math.abs(Math.sin(t * 12)) * 3; arms(P, -20, -36, 18, -30); arms(N, -18, -30, 20, -36); }
      }
      dizzy(out, t, 5.4, 6.6, N.x, out.g - 88 * s);
    }],
    highfive: [6.5, function (t, P, N, W, s, out) {
      var c = W / 2, a = c - 30 * s, b = c + 32 * s;
      go(P, t, 0, 1.6, W * 0.1, a, false); go(N, t, 0, 1.6, W * 0.9, b, false);
      if (t > 1.6) { P.look = [1, 0]; N.look = [-1, 0]; }
      if (t > 1.7 && t < 2.3) { P.lean = -10; N.lean = 10; arms(P, -26, -32, -6, -74); arms(N, 6, -74, 26, -32); P.drop = N.drop = 7; P.sy = N.sy = 0.82; P.brow = N.brow = 12; }
      if (t >= 2.3 && t < 3.1) {
        var u = seg(t, 2.3, 3); P.y = N.y = arc(u) * 22; P.lean = 12; N.lean = -12; P.sy = N.sy = 1.12;
        arms(P, -28, -46, 30, -70); arms(N, -30, -70, 28, -46); P.mouth = N.mouth = "grin";
        P.feet = N.feet = [[-11, -6 * arc(u)], [7, -10 * arc(u)]];
      }
      star(out, t, 2.62, c, out.g - 92 * s); word(out, t, 2.65, 0.9, c, 16, "Çak!");
      if (t >= 3 && t < 3.2) { P.sy = N.sy = 0.7; P.drop = N.drop = 8; }
      dust(out, t, 3, a); dust(out, t, 3, b);
      if (t > 3.6) { yay(P, t); yay(N, t + 0.3); hop(P, t, 4, 0.5, 18); hop(N, t, 4.5, 0.5, 18); hop(P, t, 5.1, 0.5, 14); }
    }],
    swing: [9, function (t, P, N, W, s, out) {
      var ax = W * 0.42, len = 116, amp = t < 1 ? 0.12 : 0.12 + 0.6 * seg(t, 1, 4), th = amp * Math.cos((t - 1) * 3.3);
      var hx = ax + Math.sin(th) * len, hy = -81 + Math.cos(th) * len, nx = W * 0.42 - 80 * s;
      N.x = Math.max(24, nx); N.look = [1, -0.5];
      function hang(x, y, ang) { var r = 69 * s; P.x = x - Math.sin(ang) * r; P.y = out.g - (y + Math.cos(ang) * r); P.rot = ang * 57.3; arms(P, -5, -86, 5, -86); P.feet = [[-7 + th * 14, -3], [7 + th * 14, -6]]; P.mouth = "grin"; P.look = [-Math.sin((t - 1) * 3.3), 0]; }
      var rel = 1 + Math.PI * 4 / 3.3;
      if (t < rel) {
        hang(hx, hy, -th);
        out.push(["line", { x1: ax, y1: -81, x2: hx, y2: hy, stroke: "#8a6a45", "stroke-width": 3.5 }]);
        if (t > 1 && Math.cos((t - 1) * 3.3) < -0.6) { arms(N, 24, -44, 36, -56); N.lean = 14; N.mouth = "o"; }
      } else {
        out.push(["line", { x1: ax, y1: -81, x2: ax + Math.sin(0.5 * Math.cos((t - rel) * 3.3) * Math.exp(-(t - rel))) * 116, y2: 34, stroke: "#8a6a45", "stroke-width": 3.5 }]);
        var r0 = 69 * s, u = seg(t, rel, rel + 0.85), x0 = ax + Math.sin(0.72) * (len + r0), x1 = Math.min(W - 34, ax + 170);
        P.pivot = -45; P.x = lerp(x0 - 29 * s, x1, u); P.y = lerp(out.g - (-81 + Math.cos(0.72) * (len + r0)) - 11, 0, u) + arc(u) * 8; P.rot = lerp(-41, 360, io(u)); P.mouth = u < 1 ? "o" : "grin";
        if (u >= 1) { P.rot = 0; if (t < rel + 1.1) { P.sy = 0.65; P.drop = 9; arms(P, -34, -40, 34, -40); } else { yay(P, t); } }
        dust(out, t, rel + 0.85, x1); star(out, t, rel + 0.85, x1, out.g - 8);
        N.look = [1, 0];
        if (t > rel + 1.2) { var c = Math.abs(Math.sin(t * 11)) * 9; arms(N, -3 - c, -30, 3 + c, -30); N.mouth = "grin"; N.raise = 3; word(out, t, rel + 1.3, 1.4, N.x, 18, "Bravo!"); }
      }
    }],
    fall: [10, function (t, P, N, W, s, out) {
      var a = W * 0.28, b = W * 0.68; P.x = a; N.x = b;
      if (t < 2.2) { N.eyes = 1 - 0.9 * seg(t, 0.4, 1.8); N.lean = Math.sin(t * 2.4) * 7 * seg(t, 0.4, 2); N.mouth = t > 1 ? "o" : "flat"; P.look = [1, 0]; word(out, t, 1, 1.2, b + 26, 34, "z z"); }
      else if (t < 2.9) { N.rot = Math.sin((t - 2.2) * 16) * 6 + 10 * seg(t, 2.4, 2.9); N.mouth = "o"; N.raise = 5; arms(N, -30, -68 + Math.sin(t * 30) * 9, 30, -50 - Math.sin(t * 30) * 9); P.mouth = "o"; P.raise = 4; }
      else if (t < 7) {
        var u = seg(t, 2.9, 3.4); N.rot = lerp(16, 90, u * u); if (t > 3.4 && t < 3.8) N.rot = 90 - arc(seg(t, 3.4, 3.8)) * 12;
        N.y = 20 * s * u; N.mouth = "wavy"; N.eyes = t < 4.6 ? 0.12 : 1; arms(N, -26, -56, 26, -30); N.feet = [[-9, -4], [13, -9]];
      }
      dust(out, t, 3.4, b + 40 * s); star(out, t, 3.4, b + 55 * s, out.g - 25); dizzy(out, t, 3.5, 5, b + 55 * s, out.g - 44 * s);
      if (t > 3.2) { P.look = [1, 0.4]; P.mouth = "o"; P.raise = 4; }
      hop(P, t, 3.5, 0.4, 14);
      if (t > 4.1) go(P, t, 4.1, 5, a, b - 34 * s, true);
      if (t > 5 && t < 6.2) { P.lean = 22; P.drop = 5; P.mouth = "smile"; arms(P, -26, -30, 40, -30); P.look = [1, 1]; }
      if (t > 6.2 && t < 7) { P.x = b - 34 * s - 8 * io(seg(t, 6.2, 7)); P.lean = -14; arms(P, -26, -40, 36, -46); N.rot = lerp(90, 0, io(seg(t, 6.3, 7))); N.y = 20 * s * (1 - seg(t, 6.3, 7)); P.brow = 12; }
      if (t >= 7) {
        P.x = b - 34 * s - 8; P.look = [1, 0]; N.look = [-1, 0];
        if (t < 7.2) { N.sy = 0.75; }
        if (t > 7.3) { arms(P, -26, -30, 33 + Math.sin(t * 9) * 3, -46); arms(N, -36, -46 + Math.sin(t * 9) * 3, 26, -30); P.mouth = N.mouth = "grin"; word(out, t, 7.6, 1.6, (P.x + N.x) / 2, 18, "İyi misin? İyiyim!"); }
      }
    }],
    squabble: [10, function (t, P, N, W, s, out) {
      var c = W / 2, a = c - 34 * s, b = c + 36 * s;
      go(P, t, 0, 1.2, W * 0.15, a, false); go(N, t, 0, 1.2, W * 0.85, b, false);
      function mad(p, dir, on) { p.look = [dir, 0]; p.brow = 22; p.mouth = on ? "grin" : "frown"; if (on) { p.lean = dir * 16; arms(p, dir > 0 ? -22 : -44, dir > 0 ? -34 : -52, dir > 0 ? 44 : 22, dir > 0 ? -52 : -34); p.sy = 1.08; } else { p.lean = -dir * 6; arms(p, -15, -30, 15, -30); } }
      if (t > 1.2 && t < 4) { var turn = Math.floor((t - 1.2) / 0.7) % 2 === 0; mad(P, 1, turn); mad(N, -1, !turn); word(out, t, turn ? 1.2 : 1.9, 3, c, 16, turn ? "Benim sıram!" : "Hayır, benim!"); }
      if (t >= 4 && t < 5.8) {
        P.x = c - 14 + Math.sin(t * 17) * 14; N.x = c + 14 - Math.sin(t * 17) * 14; P.rot = Math.sin(t * 21) * 25; N.rot = -Math.sin(t * 19) * 25; yay(P, t * 2); yay(N, t * 2 + 1); P.brow = N.brow = 22; P.y = Math.abs(Math.sin(t * 13)) * 9;
        for (var i = 0; i < 9; i++) out.push(["circle", { cx: c + Math.cos(i * 0.7 + t * 5) * 46, cy: out.g - 14 - Math.abs(Math.sin(i * 1.9 + t * 7)) * 20, r: 11 + (i % 3) * 3, fill: "#d5ddd7", opacity: 0.85 }]);
        star(out, t, 4.3, c - 30, out.g - 60); star(out, t, 5, c + 34, out.g - 70);
      }
      if (t >= 5.8) {
        var u = io(seg(t, 5.8, 6.3)); P.x = a - 20 * u; N.x = b + 20 * u;
        if (t < 7.4) { P.lean = -8; N.lean = 8; P.look = [-1, -0.3]; N.look = [1, -0.3]; P.mouth = N.mouth = "frown"; arms(P, 8, -34, -8, -38); arms(N, 8, -38, -8, -34); if (t > 6.8) P.look = [1, 0]; word(out, t, 6, 1.2, c, 20, "Hıh!"); }
        else { go(P, t, 7.4, 8.1, a - 20, a, false); go(N, t, 7.4, 8.1, b + 20, b, false); P.look = [1, 0]; N.look = [-1, 0]; if (t > 8.1) { var sh = Math.sin(t * 13) * 4; arms(P, -26, -30, 36, -40 + sh); arms(N, -38, -40 + sh, 26, -30); P.mouth = N.mouth = "grin"; star(out, t, 8.2, c, out.g - 46 * s); word(out, t, 8.3, 1.6, c, 18, "Barıştık!"); } }
      }
    }],
    study: [10, function (t, P, N, W, s, out) {
      var c = W / 2, a = c - 42 * s, b = c + 44 * s;
      go(P, t, 0, 1.5, W * 0.08, a, false); go(N, t, 0, 1.5, W * 0.92, b, false);
      if (t > 1.6) {
        var sit = io(seg(t, 1.6, 2)); if (t < 7.3) { P.drop = N.drop = 15 * sit; P.feet = [[-19, 0], [19, 0]]; N.feet = [[-19, 0], [19, 0]]; }
        P.look = [0.9, 0.8]; N.look = [-0.9, 0.8]; P.lean = 8; N.lean = -8;
        var g = out.g; out.push(["path", { d: "M" + (c - 28) + " " + (g - 14) + "q14-6 28 2q14-8 28-2v13q-14-6-28 2q-14-8-28-2z", fill: "#fffdf4", stroke: INK, "stroke-width": 2 }]);
        out.push(["path", { d: "M" + c + " " + (g - 12) + "v13M" + (c - 22) + " " + (g - 9) + "h15M" + (c + 7) + " " + (g - 9) + "h15M" + (c - 22) + " " + (g - 4) + "h12", stroke: "#8a9a92", "stroke-width": 1.6, fill: "none" }]);
      }
      if (t > 2.2 && t < 5) { arms(P, -24, -24, 30 + Math.sin(t * 15) * 4, -26); P.mouth = "flat"; if (t > 3.4) { N.brow = -14; N.mouth = "wavy"; arms(N, -26, -24, 8, -64 + Math.sin(t * 14) * 3); N.look = [0, -1]; word(out, t, 3.5, 1.4, b + 20, 24, "?"); } }
      if (t >= 5 && t < 7.3) { arms(P, -26, -26, 34, -50); P.mouth = "o"; N.look = [-1, 0]; if (t > 5.9) { N.mouth = "o"; N.raise = 5; arms(N, -30, -68, 26, -26); word(out, t, 5.9, 1.4, b, 18, "💡"); star(out, t, 5.9, b, out.g - 92 * s); } }
      if (t >= 7.3) { yay(P, t); yay(N, t + 0.4); hop(P, t, 7.6, 0.55, 22); hop(N, t, 7.75, 0.55, 22); hop(P, t, 8.6, 0.5, 14); word(out, t, 7.6, 1.8, c, 18, "Anladım!"); }
    }],
    ball: [9, function (t, P, N, W, s, out) {
      var a = W * 0.18, b = W * 0.82; P.x = a; N.x = b; P.look = [1, 0]; N.look = [-1, 0];
      var bx = a + 30 * s, by = out.g - 30 * s;
      function fly(t0, dur, x0, x1, h) { var u = seg(t, t0, t0 + dur); bx = lerp(x0, x1, u); by = out.g - 46 * s - arc(u) * h; return u; }
      function wind(p, dir, u) { p.lean = -dir * 16 * u; p.drop = 5 * u; p.brow = 14; arms(p, dir > 0 ? -40 : -22, dir > 0 ? -58 : -34, dir > 0 ? 22 : 40, dir > 0 ? -34 : -58); }
      if (t < 1.3) wind(P, 1, seg(t, 0.4, 1.2));
      else if (t < 2.6) { fly(1.3, 1.1, a + 24, b - 24, 52); if (t < 1.8) { P.lean = 18; arms(P, -24, -30, 42, -56); } N.look = [-1, -0.6]; if (t > 2.1) arms(N, -38, -48, -16, -40); }
      else if (t < 4) { bx = b - 26 * s; by = out.g - 42 * s; arms(N, -34, -44, -6, -36); N.sy = t < 2.8 ? 0.78 : 1; N.mouth = "grin"; dust(out, t, 2.45, b); if (t > 3.1) wind(N, -1, seg(t, 3.1, 3.9)); }
      else if (t < 4.9) { var u = fly(4, 0.85, b - 24, a, 26); N.lean = -18; arms(N, -44, -56, 24, -30); P.look = [1, -0.3]; P.mouth = "o"; P.raise = 4; by = lerp(by, out.g - 56 * s, u * u); }
      else {
        var v = seg(t, 4.85, 6); bx = lerp(a, a + 70, v); by = out.g - lerp(56 * s, 9, v) - arc(v) * 40;
        if (t < 6.6) { P.lean = -22 * (1 - seg(t, 5.4, 6.6)); P.eyes = 0.12; P.mouth = "wavy"; P.drop = 6; arms(P, -36, -58, 30, -60); N.mouth = "o"; N.raise = 4; }
        else { P.mouth = N.mouth = "grin"; P.drop = N.drop = Math.abs(Math.sin(t * 13)) * 3; arms(P, -18, -32, 18, -32); arms(N, -20, -34, 20, -62); word(out, t, 6.7, 1.8, (a + b) / 2, 20, "Hah hah!"); }
      }
      star(out, t, 4.85, a, out.g - 58 * s); dizzy(out, t, 5, 6.5, a, out.g - 90 * s);
      out.push(["circle", { cx: bx, cy: by, r: 8, fill: "#ff6f59", stroke: INK, "stroke-width": 2 }]);
      out.push(["path", { d: "M" + f(bx - 8) + " " + f(by) + "q8 " + f(Math.sin(bx / 12) * 8) + " 16 0", fill: "none", stroke: "#fff", "stroke-width": 2 }]);
    }],
    leapfrog: [8, function (t, P, N, W, s, out) {
      var a = W * 0.2, m = W * 0.5, b = W * 0.8; P.x = a; N.x = m; P.sc = N.sc = s * 0.8;
      function duck(p) { p.drop = 16; p.sy = 0.6; p.feet = [[-16, 0], [16, 0]]; arms(p, -22, -18, 22, -18); p.mouth = "flat"; p.look = [0, -1]; }
      function leap(p, t0, x0, x1) { var u = seg(t, t0, t0 + 0.9); if (t > t0 - 0.3 && t < t0) { p.drop = 8; p.sy = 0.76; p.lean = x1 > x0 ? 10 : -10; } if (t >= t0) { p.x = lerp(x0, x1, u); if (u < 1) { p.y = arc(u) * 46; p.sy = 0.9; p.lean = (x1 > x0 ? 1 : -1) * 20; p.feet = [[-19, -14 * arc(u)], [19, -14 * arc(u)]]; arms(p, -30, -30, 30, -30); p.mouth = "grin"; } else if (t < t0 + 1.1) { p.sy = 0.7; p.drop = 8; } } }
      if (t > 0.6 && t < 2.6) duck(N); leap(P, 1.4, a, b); dust(out, t, 2.3, b);
      if (t > 3.4 && t < 5.6) duck(P); leap(N, 4.4, m, a); dust(out, t, 5.3, a);
      if (t > 6) { P.x = b; N.x = a; P.look = [-1, 0]; N.look = [1, 0]; yay(P, t); yay(N, t + 0.5); hop(P, t, 6.4, 0.5, 16); hop(N, t, 6.7, 0.5, 16); }
    }],
    watch: [9, function (t, P, N, W, s, out) {
      P.x = W * 0.3; N.x = W * 0.68;
      [P, N].forEach(function (p, i) {
        var dx = mouse.x - out.left - p.x, dy = mouse.y - out.top - (out.g - 50), d = Math.hypot(dx, dy) || 1;
        p.look = mouse.on ? [dx / d, dy / d] : [Math.sin(t * 0.9), 0]; p.lean = p.look[0] * 9; p.drop = Math.sin(t * 2.6 + i * 2) * 1.5; p.sy = 1 + Math.sin(t * 2.6 + i * 2) * 0.02; p.raise = mouse.on ? 3 : 0;
      });
      if (t > 3 && t < 4.6) { arms(P, -26, -30, 32 + Math.sin(t * 13) * 7, -68); P.mouth = "grin"; }
      if (t > 5 && t < 6.8) { arms(N, -32 + Math.sin(t * 13) * 7, -68, 26, -30); N.mouth = "grin"; }
    }],
    cheer: [30, function (t, P, N, W, s, out) {
      var c = W / 2; P.x = c - 40 * s; N.x = c + 42 * s; var u = t % 1.3;
      yay(P, t); yay(N, t + 0.4); hop(P, u, 0.3, 0.6, 18); hop(N, u, 0.5, 0.6, 18);
      for (var i = 0; i < 26; i++) { var v = (t * 0.6 + i * 0.137) % 1; out.push(["rect", { x: (i * 67) % Math.max(60, W), y: v * out.g - 8, width: 5, height: 8, fill: ["#ffd21f", "#ff6f59", "#6a4bd8", "#2f9d86"][i % 4], transform: "rotate(" + ((t * 260 + i * 40) % 360) + " " + ((i * 67) % Math.max(60, W) + 2) + " " + (v * out.g - 4) + ")" }]); }
      word(out, t, 0, 29, c, 16, "Bir konu daha bitti!");
    }]
  };
  var NAMES = Object.keys(SCENES).filter(function (n) { return n !== "cheer"; });
  var recent = [];
  function pickScene() {
    var pool = NAMES.filter(function (n) { return recent.indexOf(n) < 0; });
    var n = pool[Math.floor(Math.random() * pool.length)];
    recent.push(n);
    if (recent.length > 4) recent.shift();
    return n;
  }
  function play(stage, name) {
    name = name || pickScene();
    stage.textContent = "";
    stage.setAttribute("data-scene", name);
    var svg = svgEl("svg", { class: "nm-svg", focusable: "false" }, stage);
    var back = svgEl("g", {}, svg), rigs = [makeRig(svg, "pencil"), makeRig(svg, "notebook")], front = svgEl("g", {}, svg);
    stage.nm = { t: 0, svg: svg, back: back, rigs: rigs, front: front, name: name };
    frame(stage, 0);
    run();
  }
  function clear(stage) {
    stage.textContent = "";
    stage.removeAttribute("data-scene");
    stage.nm = null;
  }
  function frame(stage, dt) {
    var m = stage.nm, box = stage.getBoundingClientRect(), W = box.width, H = box.height;
    if (!W) return;
    var s = W < 480 ? 0.98 : 1.12, scene = SCENES[m.name];
    m.t += dt;
    var t = calm.matches ? (m.name === "cheer" ? 0.6 : 0) : m.t;
    var P = { x: 0, s: s }, N = { x: 0, s: s }, out = [];
    out.g = H - 8; out.left = box.left; out.top = box.top;
    scene[1](t, P, N, W, s, out);
    [P, N].forEach(function (p, i) {
      p.x = Math.max(24, Math.min(W - 24, p.x));
      draw(m.rigs[i], p, dt, p.sc || s, out.g);
    });
    /* Ip karakterlerin arkasında, diğer efektler önünde; düğümler yeniden kullanılır. */
    var back = out.filter(function (o) { return o[0] === "line" || o[1].fill === "#fffdf4"; });
    paint(m.back, back);
    paint(m.front, out.filter(function (o) { return back.indexOf(o) < 0; }));
    m.svg.style.opacity = dt ? Math.min(1, m.t * 4) : 1;
    if (dt && m.t > scene[0]) {
      if (m.name === "cheer") return;
      if (!(say && stage.contains(say.nmFor))) play(stage);
    }
  }
  function paint(layer, list) {
    for (var i = 0; i < list.length; i++) {
      var item = list[i], node = layer.childNodes[i];
      if (!node || node.nodeName !== item[0]) {
        var fresh = doc.createElementNS(NS, item[0]);
        if (node) layer.replaceChild(fresh, node); else layer.appendChild(fresh);
        node = fresh;
      }
      while (node.attributes.length) node.removeAttribute(node.attributes[0].name);
      for (var k in item[1]) node.setAttribute(k, item[1][k]);
      node.textContent = item[2] || "";
    }
    while (layer.childNodes.length > list.length) layer.removeChild(layer.lastChild);
  }
  /* Tek döngü; canlı sahne yoksa, sekme gizliyse veya azaltılmış harekette durur. */
  var raf = 0, prev = 0, mouse = { x: 0, y: 0, on: false };
  function tick(now) {
    raf = 0;
    var dt = Math.min(0.05, prev ? (now - prev) / 1000 : 0.016);
    prev = now;
    var live = doc.querySelectorAll(".nm-stage[data-scene]");
    live.forEach(function (s) { if (s.nm) frame(s, dt); });
    if (live.length) run(); else prev = 0;
  }
  function run() { if (!raf && !doc.hidden && !calm.matches) raf = requestAnimationFrame(tick); }

  /* ---------- açılış: oturumda bir kez ---------- */
  (function splash() {
    if (calm.matches) return;
    try {
      if (sessionStorage.getItem("notora_splash")) return;
      sessionStorage.setItem("notora_splash", "1");
    } catch (e) { return; }
    var node = el("nm-splash", '<div class="nm-splash-row"></div><b class="nm-splash-name">Notora</b><i class="nm-splash-line"></i>');
    var row = node.firstChild;
    row.appendChild(still("pencil", { x: 46, mouth: "grin", raise: 3, look: [1, 0], hands: [[-26, -30], [30, -68]] }, 92, 120, 1.2));
    row.appendChild(still("notebook", { x: 46, mouth: "grin", raise: 3, look: [-1, 0], hands: [[-30, -68], [26, -30]] }, 92, 120, 1.2));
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
      if (empty && !friend) {
        friend = el("nm-buddy");
        friend.appendChild(still("notebook", { x: 40, look: [0, 1], brow: -10, mouth: "flat", hands: [[-22, -28], [8, -62]] }, 80, 96, 1));
        b.prepend(friend);
      }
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

  /* Sekme gizliyken döngü durur; görünür olunca kaldığı yerden sürer. */
  function sync() {
    root.classList.toggle("nm-paused", doc.hidden);
    prev = 0;
    if (!doc.hidden) run();
  }
  doc.addEventListener("visibilitychange", sync);

  function track(e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }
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
