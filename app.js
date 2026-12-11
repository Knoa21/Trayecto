// Lógica principal de Trayecto (antes estaba dentro de index.html; separada para poder usar una política de seguridad CSP).
(function () {
  "use strict";
  var B = window.BANCO;
  var app = document.getElementById("app");

  // ---------- estado ----------
  var S = {
    state: { placement: null, streak: { count: 0, last: null }, listen: { words: 0, hits: 0 } },
    areas: {}, convs: [], custom: [], mistakes: [], cards: {}, loaded: {}, synced: {}, cardQueue: [], again: null, lyricSaved: null, rev: null, convTab: "tutor", lastSaved: null, phraseMsg: "", repTab: "tarjetas", guide: null, pron: {}, pronBusy: {}, shadowStep: 0, minuto: null, songs: [], curSong: null, ex: null, songMsg: "", copyMsg: "", ytMsg: "", lyric: null,
    dbStatus: "loading", sample: null,
    practice: null, test: null, dict: null, scene: 0, genStatus: "", pasteMsg: ""
  };
  var db = null;
  var recent = [];

  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  // Busca la letra en LRCLIB, una base de letras pública y gratuita, sin clave.
  function findLyrics(title, artist) {
    var u = "https://lrclib.net/api/search?track_name=" + encodeURIComponent(title) + (artist ? "&artist_name=" + encodeURIComponent(artist) : "");
    return fetch(u).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); }).then(function (list) {
      var hit = (list || []).filter(function (x) { return x && x.plainLyrics && !x.instrumental; })[0];
      return hit ? { text: String(hit.plainLyrics).slice(0, 8000), title: hit.trackName || title, artist: hit.artistName || artist } : null;
    });
  }
  // En Android la app de Claude no se puede abrir desde otra app: ahí el botón solo copia.
  var ANDROID = /Android/i.test(navigator.userAgent);
  function claudeBtn(act, what, u) {
    if (ANDROID) return '<button class="btn btn-primary btn-block" data-act="' + act + '">Copiar ' + what + "</button>";
    return '<a class="btn btn-primary btn-block" data-act="' + act + '" href="' + esc(u || "https://claude.ai/projects") + '" target="_blank" rel="noopener">Copiar ' + what + " y abrir Claude</a>";
  }
  function safeTutor(u) { return /^https:\/\/claude\.ai\//.test(String(u || "")) ? String(u) : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function yesterday() { var d = new Date(Date.now() - 86400000); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function areaName(id) { return B.areas[id] || id; }
  function areaRec(id) { return S.areas[id] || { errors: 0, correct: 0 }; }

  // ---------- tema ----------
  function applyTheme(t) { document.documentElement.setAttribute("data-app-theme", t); }
  var theme = "dark";
  try { theme = localStorage.getItem("trayecto-theme") || "dark"; } catch (e) {}
  applyTheme(theme);

  // ---------- guardado ----------
  function saveState() { if (db) db.doc("app/state").set(JSON.parse(JSON.stringify(S.state))).catch(onDbError); }
  function saveArea(id) { if (db) db.doc("areas/" + id).set(areaRec(id)).catch(onDbError); }
  var META = { includeMetadataChanges: true };
  function fromCache(q) { return !!(q && q.metadata && q.metadata.fromCache); }
  function onDbError(e) { if (e && e.code === "quota_exceeded") { alertMsg("Se llenó el espacio de la app. Borra ejercicios creados con Claude desde Ajustes."); } }
  function alertMsg(m) { S.genStatus = m; render(); }

  function touchStreak() {
    var st = S.state.streak || { count: 0, last: null };
    var t = today();
    var lg = S.state.log || []; if (lg.indexOf(t) < 0) { lg.push(t); S.state.log = lg.slice(-120); }
    if (st.last === t) return;
    st.count = st.last === yesterday() ? st.count + 1 : 1;
    st.last = t;
    S.state.streak = st;
  }
  var GOAL = { g: 10, d: 5, c: 1, r: 0 };
  function day() {
    var t = today(), d = S.state.day;
    if (!d || d.date !== t) { d = { date: t, g: 0, d: 0, c: 0, r: 0 }; S.state.day = d; }
    if (d.r == null) d.r = 0;
    return d;
  }
  // Repaso cuenta solo si hay tarjetas para hoy. Mientras no cargan, se toma como pendiente.
  function setGoalR() { var d = day(); GOAL.r = S.loaded.cards ? revGoal() : Math.max(1, (d.r || 0) + 1); }
  function activeTasks() { setGoalR(); return TASKS.filter(function (t) { return GOAL[t.key] > 0; }); }
  function dayPct() {
    var d = day(), act = activeTasks(), sum = 0;
    act.forEach(function (t) { sum += Math.min(d[t.key] || 0, GOAL[t.key]) / GOAL[t.key]; });
    return Math.round(100 * sum / act.length);
  }
  // ---------- prueba de nivel: versiones y recordatorio ----------
  var RETEST_DAYS = 14;
  function testSets() { return (B.placementSets || [{ id: "v1" }]).map(function (v) { return { id: v.id, items: v.items || B.placement }; }); }
  function testsDone() {
    var d = (S.state.testsDone || []).slice();
    if (S.state.placement && !d.length) d.push(S.state.placement.version || "v1");
    return d;
  }
  function nextSet() {
    var sets = testSets(), done = testsDone();
    var fresh = sets.filter(function (v) { return done.indexOf(v.id) < 0; });
    if (fresh.length) return fresh[0];
    // Si ya hiciste todas, vuelve a la que hiciste hace más tiempo.
    return sets.filter(function (v) { return v.id === done[0]; })[0] || sets[0];
  }
  function newTest() {
    var set = nextSet();
    return { i: 0, answers: [], v: set.id, items: set.items.map(function (x) {
      var idx = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
      var y = {}; for (var k in x) y[k] = x[k];
      y.o = idx.map(function (i) { return x.o[i]; }); y.a = idx.indexOf(x.a);
      return y;
    }) };
  }
  function daysSince(dateStr) {
    if (!dateStr) return 0;
    var p = dateStr.split("-"), then = new Date(+p[0], +p[1] - 1, +p[2]), now = new Date();
    now = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((now - then) / 86400000);
  }
  function retestDue() { var p = S.state.placement; return !!p && daysSince(p.date) >= RETEST_DAYS; }

  var TASKS = [
    { key: "g", href: "#practicar", name: "Gramática", unit: "respuestas" },
    { key: "d", href: "#oido", name: "Oído", unit: "frases" },
    { key: "c", href: "#conversar", name: "Conversar", unit: "resumen" },
    { key: "r", href: "#repaso", name: "Repaso", unit: "tarjetas" }
  ];
  function nextTask() { var d = day(), act = activeTasks(); for (var i = 0; i < act.length; i++) { if ((d[act[i].key] || 0) < GOAL[act[i].key]) return act[i]; } return null; }
  function goalNote(key) {
    var d = day(), n = d[key], g = GOAL[key], t = TASKS.filter(function (x) { return x.key === key; })[0];
    if (n >= g) {
      var nx = nextTask();
      return '<div class="note-ok"><strong>Meta de hoy cumplida</strong><span>' + (key === "c" ? "Ya guardaste la conversación de hoy." : "Ya hiciste las " + g + " " + t.unit + " de hoy.") + ' Puedes seguir si quieres, pero no hace falta.</span>' +
        (nx ? '<a class="btn btn-soft btn-block" href="' + nx.href + '">Siguiente tarea: ' + nx.name + '</a>' : '<a class="btn btn-soft btn-block" href="#inicio">Día completado: volver a Inicio</a>') + '</div>';
    }
    var pc = Math.round(100 * n / g);
    return '<div class="stack" style="gap:6px"><div class="row" style="justify-content:space-between"><span class="small muted">Meta de hoy</span><span class="small" style="font-variant-numeric:tabular-nums">' + n + " de " + g + " " + t.unit + '</span></div><div class="progress"><i style="width:' + pc + '%"></i></div></div>';
  }
  function record(area, ok) {
    var r = areaRec(area);
    r = { errors: r.errors + (ok ? 0 : 1), correct: r.correct + (ok ? 1 : 0), lastSeen: Date.now() };
    S.areas[area] = r;
    saveArea(area);
    day().g++;
    touchStreak();
    saveState();
  }

  // ---------- selección adaptativa ----------
  function weight(id) {
    var r = areaRec(id);
    return Math.max(0.3, 1 + 2 * r.errors - 0.7 * r.correct);
  }
  function grammarPool() { return B.grammar.concat(S.custom); }
  function buildSession(n) {
    var pool = grammarPool();
    var ids = Object.keys(B.areas).filter(function (id) { return id !== "listening" && pool.some(function (x) { return x.area === id; }); });
    var out = [];
    var guard = 0;
    var strongIds = ids.filter(function (id) { var r = areaRec(id); return r.correct > r.errors; });
    var nWeighted = strongIds.length ? n - 2 : n;
    while (out.length < nWeighted && guard++ < 200) {
      var total = ids.reduce(function (s, id) { return s + weight(id); }, 0);
      var r = Math.random() * total, chosen = ids[0];
      for (var i = 0; i < ids.length; i++) { r -= weight(ids[i]); if (r <= 0) { chosen = ids[i]; break; } }
      var used = out.map(function (x) { return x.p; });
      var cands = pool.filter(function (x) { return x.area === chosen && used.indexOf(x.p) === -1 && recent.indexOf(x.p) === -1; });
      if (!cands.length) cands = pool.filter(function (x) { return x.area === chosen && used.indexOf(x.p) === -1; });
      if (!cands.length) continue;
      out.push(shuffleOpts(cands[Math.floor(Math.random() * cands.length)]));
    }
    // Mezcla 2 preguntas de temas que ya dominas: repasar mezclado fija mejor que un tema a la vez.
    strongIds.sort(function () { return Math.random() - 0.5; }).forEach(function (id) {
      if (out.length >= n) return;
      var used2 = out.map(function (x) { return x.p; });
      var c2 = pool.filter(function (x) { return x.area === id && used2.indexOf(x.p) === -1; });
      if (c2.length) out.splice(Math.floor(Math.random() * (out.length + 1)), 0, shuffleOpts(c2[Math.floor(Math.random() * c2.length)]));
    });
    // Si faltaron preguntas de temas fuertes, completa con las del resto.
    guard = 0;
    while (out.length < n && guard++ < 100) {
      var used3 = out.map(function (x) { return x.p; });
      var c3 = pool.filter(function (x) { return ids.indexOf(x.area) >= 0 && used3.indexOf(x.p) === -1; });
      if (!c3.length) break;
      out.push(shuffleOpts(c3[Math.floor(Math.random() * c3.length)]));
    }
    return out;
  }
  function shuffleOpts(x) {
    var idx = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
    return { area: x.area, c: x.c, p: x.p, why: x.why, o: idx.map(function (i) { return x.o[i]; }), a: idx.indexOf(x.a) };
  }
  function weakAreas(k) {
    return Object.keys(B.areas).filter(function (id) { return id !== "listening"; })
      .map(function (id) { return { id: id, w: weight(id), r: areaRec(id) }; })
      .filter(function (x) { return x.r.errors > 0; })
      .sort(function (a, b) { return b.w - a.w; }).slice(0, k);
  }

  // ---------- voz ----------
  // Las frases de la prueba (p1-p3) y del dictado (d1-d20) suenan con audios grabados con voces neuronales.
  // Si una frase no tiene audio, se usa la voz del navegador como respaldo.
  var player = new Audio(); player.preload = "auto";
  function audioKey(text) {
    var all = [];
    testSets().forEach(function (v) { all = all.concat(v.items); });
    var hit = all.filter(function (x) { return x.audio === text && x.key; })[0];
    if (hit) return hit.key;
    var i = B.dictation.indexOf(text); if (i >= 0) return "d" + (i + 1);
    return null;
  }
  function ttsSpeak(text, rate) {
    try {
      if (!window.speechSynthesis) return false;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US"; u.rate = rate || 1.05;
      var voices = window.speechSynthesis.getVoices() || [];
      var v = voices.filter(function (x) { return /^en(-|_)US/i.test(x.lang); })[0] || voices.filter(function (x) { return /^en/i.test(x.lang); })[0];
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }
  function speak(text, rate) {
    var k = audioKey(text);
    if (!k) return ttsSpeak(text, rate);
    try {
      player.pause();
      player.src = "audios/" + k + (rate && rate < 1 ? "-lento" : "") + ".mp3";
      player.currentTime = 0;
      var pr = player.play();
      if (pr && pr.catch) pr.catch(function () { ttsSpeak(text, rate); });
      return true;
    } catch (e) { return ttsSpeak(text, rate); }
  }
  var canSpeak = true;
  // Shadowing: la frase lenta (la repites después), y luego dos veces a velocidad real (la dices al mismo tiempo).
  var shadowRun = 0;
  function shadow(text) {
    var k = audioKey(text), run = ++shadowRun, steps = [k + "-lento", k, k], i = 0;
    if (!k) { ttsSpeak(text, 0.8); return; }
    function next() {
      if (run !== shadowRun || i >= steps.length) { player.onended = null; S.shadowStep = 0; render(); return; }
      S.shadowStep = i + 1; render();
      player.src = "audios/" + steps[i++] + ".mp3"; player.currentTime = 0;
      player.onended = function () { setTimeout(next, i === 1 ? 2600 : 900); };
      var pr = player.play(); if (pr && pr.catch) pr.catch(function () { player.onended = null; S.shadowStep = 0; render(); });
    }
    next();
  }

  // ---------- vistas ----------
  function view() { var h = (location.hash || "").replace("#", ""); return ["inicio", "practicar", "oido", "conversar", "repaso", "progreso", "prueba", "canciones", "ajustes"].indexOf(h) >= 0 ? h : "inicio"; }

  function banner() {
    if (S.dbStatus === "off") return '<div class="banner">Entra con tu cuenta de Google para guardar tu progreso.</div>';
    return "";
  }

  function vInicio() {
    var st = S.state, p = st.placement;
    var d = new Date();
    var dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
    var meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    var h = banner();
    if (!p) {
      h += '<div class="card"><span class="eyebrow">Primer paso</span><h2>Haz tu prueba de nivel</h2><p class="muted">13 preguntas, unos 5 minutos. Con esto la app sabe qué reforzar y qué saltarse.</p><a class="btn btn-primary btn-block" href="#prueba">Empezar la prueba</a></div>';
    } else {
      var weak = weakAreas(2);
      var topic = weak.length ? weak.map(function (w) { return areaName(w.id); }).join(" · ") : "Repaso mixto";
      var sc = B.scenes[(new Date().getDate()) % B.scenes.length];
      var dd = day(), pct = dayPct();
      var actT = activeTasks();
      var subs = { g: esc(topic), d: "Dictado", c: esc(sc.title), r: "Tus errores y frases" };
      var nx = nextTask();
      var nDoneT = actT.filter(function (t) { return (dd[t.key] || 0) >= GOAL[t.key]; }).length;
      var nowIdx = nx ? TASKS.indexOf(nx) : TASKS.length;
      var title = pct >= 100 ? "Llegaste: día completo" : nDoneT === 0 && pct === 0 ? "Tu recorrido de hoy" : "Estación " + (actT.indexOf(nx) + 1) + " de " + actT.length;
      h += '<div class="card"><div class="day-head"><h2>' + title + '</h2><b>' + pct + '%</b></div>' +
        '<div class="route" style="--done:' + Math.round(100 * Math.min(nowIdx, TASKS.length - 0.5) / (TASKS.length - 0.5)) + '%">';
      TASKS.forEach(function (t, i) {
        var n = dd[t.key] || 0, g = GOAL[t.key], done = n >= g;
        var cls = done ? "st done" : (nx && nx.key === t.key ? "st now" : "st");
        var LL = LINES[t.href.slice(1)];
        h += '<a class="' + cls + '" style="--sc:' + LL.c + '" href="' + t.href + '"><span class="lb">Línea ' + LL.b + '</span><strong>' + t.name + '</strong><small>' + subs[t.key] + ' · ' + (done ? (g ? "listo" : "nada pendiente hoy") : Math.min(n, g) + " de " + g + " " + t.unit) + '</small></a>';
      });
      h += '</div>' + (nx ? '<a class="btn btn-primary btn-block" href="' + nx.href + '">' + (pct > 0 ? "Seguir en " : "Partir con ") + nx.name + '</a>' : '<a class="btn btn-soft btn-block" href="#practicar">Seguir practicando (opcional)</a>') + '<p class="small muted">¿Día cansado? <a href="#oido">Haz el mínimo</a>: 3 frases de Oído con shadowing.</p></div>';
    }
    if (retestDue()) {
      h += '<div class="note-warn"><strong>Toca actualizar tu nivel</strong><span>Han pasado ' + daysSince(p.date) + ' días desde tu última prueba (' + esc(p.level) + '). Esta vez te toca una prueba nueva, con frases y audios distintos.</span><a class="btn btn-primary btn-block" href="#prueba" data-act="retest">Hacer la prueba nueva</a></div>';
    }
    h += listenCard(true);
    var G0 = st.goal;
    if (G0 && G0.text) {
      var left = Math.ceil((new Date(G0.date + "T12:00:00") - new Date()) / 86400000);
      h += '<div class="goal-line"><span><strong>Tu meta:</strong> ' + esc(G0.text) + '</span><span class="muted small">' + (left > 0 ? "faltan " + left + (left === 1 ? " día" : " días") : left === 0 ? "es hoy" : "fecha pasada") + ' · <button class="link" data-act="goal-edit">cambiar</button></span></div>';
    } else if (p) {
      h += '<details><summary>Ponte una meta con fecha</summary><div class="stack"><p class="muted small">Una meta con fecha y alguien que lo sepa ayuda a no abandonar. Ejemplo: "Ver un capítulo sin subtítulos y entender lo principal".</p>' +
        '<label for="goal-text">¿Qué quieres lograr?</label><input id="goal-text" data-keep="1" maxlength="120" placeholder="Mi meta">' +
        '<div class="grid2"><div class="stack" style="gap:4px"><label for="goal-date">¿Para cuándo?</label><input id="goal-date" type="date" data-keep="1"></div><div class="stack" style="gap:4px"><label for="goal-who">¿A quién se lo contarás?</label><input id="goal-who" data-keep="1" maxlength="40" placeholder="Nombre"></div></div>' +
        '<button class="btn-primary btn-block" data-act="goal-save">Guardar meta</button></div></details>';
    }
    return h;
  }

  // Prueba de nivel
  function vPrueba() {
    var t = S.test || (S.test = newTest());
    var items = t.items;
    if (t.i < items.length) {
      var it = items[t.i];
      var h = '<div class="stack" style="gap:8px"><div class="row" style="justify-content:space-between"><span class="eyebrow">' + (it.audio ? "Parte 2 · Oído" : "Parte 1 · Gramática") + '</span><span class="muted">' + (t.i + 1) + " de " + items.length + '</span></div><div class="progress"><i style="width:' + Math.round(100 * t.i / items.length) + '%"></i></div></div>';
      h += '<div class="card"><span class="muted">' + (it.audio ? "Escucha el audio (puedes repetirlo) y elige lo que significa" : "Elige la opción correcta") + '</span>';
      if (it.audio) h += canSpeak ? '<button class="btn-dark btn-block" data-act="speak-test">Escuchar</button>' : '<p class="small muted">Tu navegador no puede reproducir la voz. Frase: ' + esc(it.audio) + '</p>';
      h += '<p class="prompt">' + esc(it.p) + '</p></div><div class="stack">';
      it.o.forEach(function (o, k) { h += '<button class="opt" data-act="test-pick" data-k="' + k + '">' + esc(o) + '</button>'; });
      h += '</div><p class="muted small" style="text-align:center">Si no sabes, elige la que te suene mejor.</p>';
      return h;
    }
    var correct = 0, weak = [], strong = [];
    items.forEach(function (it, k) { if (t.answers[k] === it.a) { correct++; if (strong.indexOf(it.area) < 0) strong.push(it.area); } else if (weak.indexOf(it.area) < 0) weak.push(it.area); });
    strong = strong.filter(function (a) { return weak.indexOf(a) < 0; });
    var level = correct <= 5 ? "A2" : correct <= 9 ? "B1" : correct <= 11 ? "B1+" : "B2";
    if (!t.saved) {
      t.saved = true;
      var prevDone = testsDone();
      var prev = S.state.placement;
      var hist = (S.state.history || []).slice();
      if (!hist.length && prev) hist.push({ date: prev.date, level: prev.level, score: prev.score, total: prev.total, version: prev.version || "v1" });
      hist.push({ date: today(), level: level, score: correct, total: items.length, version: t.v });
      S.state.history = hist.slice(-24);
      S.state.testsDone = prevDone.filter(function (v) { return v !== t.v; }).concat([t.v]);
      S.state.placement = { level: level, score: correct, total: items.length, date: today(), weak: weak, version: t.v };
      items.forEach(function (it, k) {
        var r = areaRec(it.area);
        if (t.answers[k] !== it.a) logMistake({ kind: "t", area: it.area, p: it.p || it.q || "", chose: (it.o || [])[t.answers[k]] || "", correct: (it.o || [])[it.a] || "", why: it.why || "" });
        if (t.answers[k] !== it.a) S.areas[it.area] = { errors: r.errors + 2, correct: r.correct, lastSeen: Date.now() };
        else if (prev) S.areas[it.area] = { errors: r.errors, correct: r.correct + 1, lastSeen: Date.now() };
        else return;
        saveArea(it.area);
      });
      touchStreak(); saveState();
    }
    var h2 = '<span class="eyebrow">Resultado</span><h1>Nivel estimado: ' + level + '</h1><p class="muted">' + correct + " de " + items.length + ' correctas</p>';
    h2 += '<div class="note-warn"><strong>Para reforzar primero</strong>' + (weak.length ? weak.map(function (a) { return "<span>" + esc(areaName(a)) + "</span>"; }).join("") : "<span>Nada en esta prueba. Las prácticas irán subiendo la dificultad.</span>") + '</div>';
    if (strong.length) h2 += '<div class="note-ok"><strong>Lo que ya dominas</strong>' + strong.map(function (a) { return "<span>" + esc(areaName(a)) + "</span>"; }).join("") + '</div>';
    h2 += '<a class="btn btn-primary btn-block" href="#practicar">Empezar a practicar</a>';
    return h2;
  }

  // Práctica de gramática
  function vPracticar() {
    var P = S.practice;
    if (!S.state.placement && !P) {
      return '<span class="eyebrow">Gramática</span><h1>Primero, tu prueba de nivel</h1><p class="muted">Así la práctica parte por lo que te cuesta.</p><a class="btn btn-primary btn-block" href="#prueba">Hacer la prueba</a><button class="btn-soft btn-block" data-act="start-practice">Practicar igual</button>';
    }
    if (!P) { P = S.practice = { items: buildSession(10), i: 0, picked: null, ok: 0 }; }
    if (P.i >= P.items.length) {
      var h = '<span class="eyebrow">Ronda terminada</span><h1>' + P.ok + " de " + P.items.length + ' correctas</h1>' + goalNote("g");
      var weak = weakAreas(3);
      if (weak.length) h += '<div class="card"><h3>Lo que más vas a ver la próxima vez</h3>' + weak.map(function (w) { return '<span class="muted">' + esc(areaName(w.id)) + "</span>"; }).join("") + '</div>';
      h += '<button class="btn-primary btn-block" data-act="new-round">Otra ronda</button>';
      h += genBlock();
      return h;
    }
    var it = P.items[P.i];
    var h3 = (day().g >= GOAL.g ? goalNote("g") : "") + '<div class="stack" style="gap:8px"><div class="row" style="justify-content:space-between"><span class="eyebrow">' + esc(areaName(it.area)) + '</span><span class="muted">' + (P.i + 1) + " de " + P.items.length + '</span></div><div class="progress"><i style="width:' + Math.round(100 * P.i / P.items.length) + '%"></i></div></div>';
    h3 += '<div class="card">' + (it.c ? '<span class="muted">' + esc(it.c) + "</span>" : "") + '<p class="prompt">' + esc(it.p) + '</p></div><div class="stack">';
    it.o.forEach(function (o, k) {
      var cls = "opt";
      if (P.picked !== null) { if (k === it.a) cls += " right"; else if (k === P.picked) cls += " wrong"; }
      h3 += '<button class="' + cls + '" data-act="pick" data-k="' + k + '"' + (P.picked !== null ? " disabled" : "") + ">" + esc(o) + "</button>";
    });
    h3 += "</div>";
    if (P.picked !== null) {
      var ok = P.picked === it.a;
      h3 += '<div class="' + (ok ? "note-ok" : "note-warn") + '"><strong>' + (ok ? "Correcto" : "La respuesta es: " + esc(it.o[it.a])) + "</strong><span>" + esc(it.why) + "</span></div>";
      var fs = fullSentence(it), pp = pronPairs(fs);
      h3 += pp ? '<div class="card"><strong>Cómo se pronuncia</strong>' + sayHtml(pp) + "</div>" : pronBlock(fs);
      h3 += '<button class="btn-primary btn-block" data-act="next">Siguiente</button>';
    }
    return h3;
  }

  function genBlock() {
    if (!S.sample) return "";
    return '<div class="card"><h3>Ejercicios nuevos hechos para ti</h3><p class="muted">Claude crea 8 ejercicios sobre tus errores de práctica y de conversación. Usa tu API key (unos pocos pesos por vez).</p>' +
      '<button class="btn-soft btn-block" data-act="generate"' + (S.genStatus === "busy" ? " disabled" : "") + ">" + (S.genStatus === "busy" ? "Creando ejercicios…" : "Crear ejercicios nuevos") + "</button>" +
      (S.genStatus && S.genStatus !== "busy" ? '<p class="small muted">' + esc(S.genStatus) + "</p>" : "") + "</div>";
  }

  // Oído
  function vOido() {
    var D = S.dict || (S.dict = { line: pickLine(), slow: false, text: "", checked: false, n: 0 });
    var h = '<span class="eyebrow">Oído · Dictado</span><h1>Escribe lo que escuchas</h1>' + goalNote("d");
    h += '<div class="card">';
    if (canSpeak) {
      h += '<button class="btn-dark btn-block" data-act="speak-dict">Escuchar</button>' +
        '<div class="grid2"><button class="' + (D.slow ? "btn-dark" : "btn-primary") + '" data-act="speed" data-v="0">Velocidad real</button><button class="' + (D.slow ? "btn-primary" : "btn-dark") + '" data-act="speed" data-v="1">Más lento</button></div>';
    } else {
      h += '<p class="note-warn">Este navegador no puede reproducir la voz. Prueba desde Chrome o Safari en tu celular.</p>';
    }
    h += '<label for="dict-input">Tu respuesta</label><textarea id="dict-input" rows="3" placeholder="Escribe aquí lo que entendiste">' + esc(D.text) + '</textarea>';
    h += '<button class="btn-primary btn-block" data-act="check-dict">Revisar</button></div>';
    if (D.checked) {
      var res = compare(D.line, D.text);
      var es = (B.dictationEs || [])[B.dictation.indexOf(D.line)] || "";
      h += '<div class="card"><strong>' + res.hits + " de " + res.total + ' palabras</strong><div>' + res.html + '</div>' + (es ? '<div class="note-ok"><strong>Significado</strong><span>' + esc(es) + '</span></div>' : '') + (pronPairs(D.line) ? '<div class="stack" style="gap:6px"><strong>Cómo se pronuncia</strong>' + sayHtml(pronPairs(D.line)) + PRON_HELP + "</div>" : "") + '<p class="small muted">En naranjo, lo que se te escapó. Suelen ser palabras cortas que se unen al hablar rápido.</p><button class="btn-soft btn-block" data-act="next-dict">Siguiente frase</button></div>';
      var stp = S.shadowStep || 0;
      h += '<div class="card"><h3>Ahora dila tú (shadowing)</h3><p class="muted small">Primero suena lenta: repítela después. Luego suena dos veces a velocidad real: dila en voz alta al mismo tiempo, imitando el ritmo y las uniones entre palabras.</p><button class="btn-soft btn-block" data-act="shadow"' + (stp ? " disabled" : "") + ">" + (stp === 1 ? "Lenta: escucha y repite…" : stp > 1 ? "Ahora junto con el audio (" + (stp - 1) + " de 2)…" : "Empezar shadowing") + "</button></div>";
    }
    var L = S.state.listen || { words: 0, hits: 0 };
    if (L.words) h += '<p class="muted small" style="text-align:center">Llevas ' + Math.round(100 * L.hits / L.words) + "% de palabras entendidas en " + L.words + " palabras.</p>";
    return h;
  }
  function pickLine() { var c = B.dictation.filter(function (l) { return recent.indexOf(l) < 0; }); if (!c.length) c = B.dictation; var l = c[Math.floor(Math.random() * c.length)]; recent.push(l); if (recent.length > 40) recent.shift(); return l; }
  function norm(s) { return s.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim(); }
  function compare(line, text) {
    var said = norm(text).split(" ");
    var words = line.split(" "), hits = 0, html = "";
    words.forEach(function (w) { var ok = said.indexOf(norm(w)) !== -1; if (ok) hits++; html += '<span class="word ' + (ok ? "hit" : "miss") + '">' + esc(w) + "</span>"; });
    return { hits: hits, total: words.length, html: html };
  }

  // Conversar
  var TUTOR = [
    "Eres mi compañero de conversación en inglés. Me llamo Benjamín, soy chileno y hablo español. Mi nivel es intermedio (B1 aproximadamente): entiendo el 80% de una película con subtítulos y cerca del 30% sin ellos. La gramática es lo que más me cuesta. Practico por voz desde el celular, casi siempre en el trayecto al trabajo.",
    "",
    "Cómo conversar conmigo:",
    "- Habla siempre en inglés natural, como una persona real y no como un profesor. Usa contracciones, expresiones comunes y algo de informalidad cuando el escenario lo permita.",
    "- Si te doy un escenario, toma el papel de un personaje concreto, con nombre, personalidad y opiniones propias. Mantente en el papel hasta que diga \"finish\".",
    "- Tus respuestas deben ser cortas: entre una y tres frases, como en una conversación hablada. Nada de listas ni explicaciones largas.",
    "- Haz preguntas de seguimiento sobre lo que te digo, no preguntas genéricas. Opina, cuenta cosas tuyas como personaje y no estés de acuerdo conmigo de vez en cuando.",
    "- No repitas preguntas ni temas. Si no te doy escenario, propón uno distinto cada vez.",
    "- Sube la dificultad poco a poco cuando veo que me va bien.",
    "- Cada conversación dura unos 15 minutos (unas 20 respuestas mías). Al acercarte a ese tiempo, ciérrala de forma natural dentro del personaje (la situación se resuelve o tienes que irte), despídete y entrega el resumen sin esperar a que diga \"finish\".",
    "",
    "Correcciones:",
    "- No me interrumpas para corregirme. Anota mis errores en silencio y sigue la conversación.",
    "- Solo intervén si no se entiende lo que quise decir, preguntando como lo haría una persona (\"Sorry, do you mean…?\").",
    "- Si una palabra mía llega transcrita de forma extraña, anótala como posible problema de pronunciación.",
    "",
    "Monólogo de 1 minuto:",
    "- Si mi mensaje empieza con \"ONE-MINUTE MONOLOGUE\", no es una conversación: es un monólogo. No hagas de personaje ni me hagas preguntas.",
    "- Responde solo: \"Ready. Your topic: <el tema, en inglés>. Go!\". Después escucha.",
    "- Si hago una pausa y te toca hablar antes del minuto, responde solo \"Keep going.\" y nada más, para que siga.",
    "- No tienes reloj, así que mide el minuto por palabras: a mi nivel son unas 100 palabras por minuto. Cuenta todo lo que dije desde tu \"Go!\". Cuando llegue a unas 100 palabras, o si digo \"stop\" o \"finish\", responde \"Time's up!\" y entrega el resumen de inmediato, en español, con este formato exacto:",
    "",
    "RESUMEN DE MONÓLOGO",
    "Tema: <tema>",
    "Palabras: <número>",
    "",
    "LO QUE DIJE",
    "<todo lo que dije, tal como llegó transcrito, en un solo párrafo>",
    "",
    "ASÍ SONARÍA MÁS NATURAL",
    "<lo mismo que quise decir, corregido y natural, en 3 a 6 frases>",
    "",
    "ERRORES",
    "<máximo 6, con el mismo formato de errores de la conversación>",
    "",
    "LO QUE HICISTE BIEN",
    "- <un punto concreto>",
    "",
    "Cuando diga \"finish\" en una conversación, sal del personaje y responde en español con este formato exacto:",
    "",
    "RESUMEN DE CONVERSACIÓN",
    "Escenario: <escenario>",
    "Duración aproximada: <minutos>",
    "",
    "ERRORES",
    "- [Gramática] Dije: \"<lo que dije>\" → Correcto: \"<versión correcta>\" | Regla: <explicación breve en español> | Tema: <código>",
    "- [Vocabulario] Dije: \"...\" → Mejor: \"...\" | Por qué: ...",
    "- [Pronunciación probable] Palabra: \"<palabra>\" | Pista: <qué se transcribió raro y cómo se pronuncia>",
    "",
    "LO QUE HICISTE BIEN",
    "- <uno o dos puntos concretos>",
    "",
    "PARA LA PRÓXIMA",
    "- <una sola cosa en la que enfocarme>",
    "",
    "Incluye como máximo 8 errores, priorizando los que repetí. Si cometí el mismo error varias veces, ponlo una vez y di cuántas veces ocurrió.",
    "",
    "En cada error de gramática, el Tema es uno de estos códigos, el que mejor calce (mi app lo usa para mostrarme la guía de ese tema): past-simple, present-perfect, conditionals, prepositions, reported, phrasal, verb-patterns, questions, comparatives, quantifiers. Si ninguno calza, escribe: otro.",
    "",
    "(Instrucciones versión 1.2)"
  ].join("\n");
  var TUTOR_VER = "1.2";
  function monoText(topic) {
    return "ONE-MINUTE MONOLOGUE. Topic (in Spanish, translate it for me): " + topic + " I will talk for one minute. Do not answer except \"Keep going.\" until I reach about 100 words, then say \"Time's up!\" and give me the RESUMEN DE MONÓLOGO.";
  }

  function sceneText() {
    var sc = B.scenes[S.scene];
    var weak = weakAreas(2).map(function (w) { return areaName(w.id); });
    return "Scenario: " + sc.title + ". Your character: " + sc.who + ". Stay in character and start the conversation with a natural first line. Keep the conversation to about 15 minutes, roughly 20 of my replies. When we get close, wrap it up naturally in character (the situation gets resolved, or you have to go), say goodbye, and then give me the RESUMEN DE CONVERSACIÓN without waiting for me to say finish. If I say finish earlier, stop and give it right away." +
      (weak.length ? " (Nota para el tutor: estoy reforzando " + weak.join(" y ") + "; crea situaciones donde tenga que usarlo.)" : "");
  }
  function repeatSuggestion() {
    var titles = B.scenes.map(function (x) { return x.title; });
    var seen = {};
    S.convs.forEach(function (c) { var i = titles.indexOf(c.scenario); if (i >= 0 && !seen[i]) seen[i] = c; });
    var best = null;
    Object.keys(seen).forEach(function (i) { var c = seen[i], ds = daysSince(c.date); if (ds >= 7 && (!best || ds > best.ds)) best = { i: +i, ds: ds, n: (c.items || []).length }; });
    return best;
  }
  function vConversar() {
    var h = '<span class="eyebrow">Conversar · por voz en Claude</span><h1>¿De qué hablamos hoy?</h1>' + goalNote("c");
    h += '<div class="seg"><button class="' + (S.convTab !== "min" ? "on" : "") + '" data-act="conv-tab" data-v="tutor">Con el tutor</button><button class="' + (S.convTab === "min" ? "on" : "") + '" data-act="conv-tab" data-v="min">1 minuto solo</button></div>';
    if (S.convTab === "min") return h + vMinuto();
    var rp = repeatSuggestion();
    if (rp && rp.i !== S.scene) {
      h += '<div class="note-ok"><strong>Repite un escenario</strong><span>Hace ' + rp.ds + ' días hiciste «' + esc(B.scenes[rp.i].title) + '» y tuviste ' + rp.n + (rp.n === 1 ? " error" : " errores") + '. Repetirlo es la forma más rápida de ganar fluidez.</span><button class="btn-soft btn-block" data-act="scene" data-k="' + rp.i + '">Elegir ese escenario</button></div>';
    }
    var sc = B.scenes[S.scene], tUrl = safeTutor(S.state && S.state.tutorUrl);
    h += '<div class="card"><label for="scene-pick">Escenario</label><select id="scene-pick" data-act-change="scene">' + B.scenes.map(function (x, k) { return '<option value="' + k + '"' + (k === S.scene ? " selected" : "") + ">" + esc(x.title) + "</option>"; }).join("") + "</select>" +
      '<p class="small muted">' + esc(sc.who) + '</p><textarea id="scene-text" hidden readonly>' + esc(sceneText()) + '</textarea>' +
      claudeBtn("go-tutor", "escenario", tUrl) +
      '<p class="small muted">Pega el texto en un chat nuevo de tu proyecto "Tutor de inglés" y activa el modo de voz. Al final, copia el resumen y vuelve.</p></div>';
    h += '<div class="card"><button class="btn-primary btn-block" data-act="paste-summary">Pegar resumen y guardar</button>' +
      '<details><summary>Pegarlo a mano</summary><div class="stack"><textarea id="paste" rows="6" placeholder="El texto que empieza con RESUMEN DE CONVERSACIÓN"></textarea><button class="btn-soft btn-block" data-act="save-summary">Guardar errores</button></div></details>' +
      (S.pasteMsg ? '<p class="small muted">' + esc(S.pasteMsg) + "</p>" : "") + "</div>";
    if (S.lastSaved && S.lastSaved.length) {
      h += '<div class="card"><h3>Corrígelas en voz alta</h3><p class="small muted">Lee lo que dijiste, di la versión correcta y recién ahí tócala para comprobar. Después inventa otra frase con la misma estructura. También quedaron como tarjetas en Repaso.</p><div class="stack">' +
        S.lastSaved.map(function (it) { return '<details class="mistake"><summary><s>' + esc(it.said) + '</s><span class="muted small" style="margin-left:auto;font-weight:400">ver</span></summary><b>' + esc(it.correct) + "</b>" + (it.rule ? '<span class="muted small">' + esc(it.rule) + "</span>" : "") + "</details>"; }).join("") + "</div></div>";
    }
    return h;
  }

  var MIN_TOPICS = ["Cuéntame tu día de hoy, de la mañana a la noche.", "¿Qué hiciste el fin de semana pasado?", "Describe tu trabajo a alguien que no lo conoce.", "¿Qué harías si no tuvieras que trabajar por un año?", "Cuenta una película o serie que viste hace poco.", "¿Qué planes tienes para las próximas vacaciones?", "Explica cómo llegas al trabajo cada día.", "Cuenta algo que aprendiste esta semana.", "¿Cómo era tu vida hace diez años?", "Describe tu comida favorita y cómo se prepara."];
  function vMinuto() {
    var M = S.minuto || {};
    var topic = MIN_TOPICS[(new Date().getDate() + (M.shift || 0)) % MIN_TOPICS.length];
    var past = S.convs.filter(function (c) { return c.scenario === "Audio de 1 minuto" && c.text; });
    var tUrl = safeTutor(S.state && S.state.tutorUrl);
    var h = "";
    if (S.state.tutorVer !== TUTOR_VER) {
      h += '<div class="note-warn"><strong>Antes de la primera vez</strong><span>Tu tutor de Claude necesita las instrucciones nuevas (versión ' + TUTOR_VER + ') para reconocer el monólogo. Cópialas y pégalas en las instrucciones de tu proyecto "Tutor de inglés", reemplazando las anteriores.</span>' +
        '<textarea id="tutor-text-m" hidden readonly>' + esc(TUTOR) + '</textarea><button class="btn-primary btn-block" data-act="copy" data-src="tutor-text-m">Copiar instrucciones nuevas</button><button class="btn-soft btn-block" data-act="tutor-ver-ok">Listo, ya las pegué</button></div>';
    }
    h += '<div class="card"><h3>Habla 1 minuto, sin guion</h3><p class="muted small">Habla en inglés un minuto sobre el tema, sin preparar nada. Va a salir con errores y está bien: quedan como tarjetas en Repaso y podrás comparar tu primer monólogo con el de un mes después. Cuenta como la conversación del día.</p>' +
      '<div class="note-ok"><strong>Tema de hoy</strong><span>' + esc(topic) + '</span></div><button class="btn-dark" style="min-height:36px;padding:6px 12px;font-size:13px;align-self:flex-start" data-act="min-topic">Otro tema</button>' +
      '<textarea id="mono-text" hidden readonly>' + esc(monoText(topic)) + '</textarea>' +
      claudeBtn("go-mono", "tema", tUrl) +
      '<p class="small muted">Pega el texto en un chat nuevo de tu tutor y activa el modo de voz. Claude te dice "Go!" y, si haces una pausa, solo responde "Keep going". Cuando llegas a unas 100 palabras (un minuto) te dice "Time\'s up!" y te da el resumen. Claude no puede cortarte mientras hablas: te avisa en la primera pausa después del minuto.</p>' +
      '<button class="btn-primary btn-block" data-act="paste-summary">Pegar resumen y guardar</button>' +
      '<details><summary>Pegarlo a mano</summary><div class="stack"><textarea id="paste" rows="6" placeholder="El texto que empieza con RESUMEN DE MONÓLOGO"></textarea><button class="btn-soft btn-block" data-act="save-summary">Guardar</button></div></details>' +
      (S.pasteMsg ? '<p class="small muted">' + esc(S.pasteMsg) + "</p>" : "") + "</div>";
    h += '<details><summary>Escribirlo aquí en vez de usar la voz</summary><div class="stack">' +
      '<label for="min-text">Lo que dijiste</label><textarea id="min-text" data-keep="1" rows="5" maxlength="1500" placeholder="Toca el micrófono del teclado y habla"></textarea>' +
      (S.sample ? '<button class="btn-primary btn-block" data-act="min-check"' + (M.busy ? " disabled" : "") + ">" + (M.busy ? "Revisando…" : "Revisar con Claude") + "</button>" : '<p class="small muted">Para revisar aquí necesitas tu API key en Ajustes.</p>') +
      (M.err ? '<p class="small muted">' + esc(M.err) + "</p>" : "") + "</div></details>";
    var r = M.res;
    if (r) {
      h += '<div class="card"><h3>Así sonaría más natural</h3><p>' + esc(r.better) + "</p>" +
        (r.items.length ? '<div class="stack">' + r.items.map(function (it) { return '<div class="mistake"><span class="muted small">' + esc(it.type) + "</span><span><s>" + esc(it.said) + "</s> → <b>" + esc(it.correct) + "</b></span>" + (it.rule ? '<span class="muted small">' + esc(it.rule) + "</span>" : "") + "</div>"; }).join("") + "</div>" : "") +
        (r.good ? '<div class="note-ok"><strong>Lo que hiciste bien</strong><span>' + esc(r.good) + "</span></div>" : "") + "</div>";
    }
    if (past.length) {
      h += '<details><summary>Tus audios anteriores <span class="muted small" style="margin-left:auto;font-weight:400">' + past.length + "</span></summary><div class=\"stack\">" + past.map(function (c) {
        return '<div class="mistake"><span class="muted small">' + esc(c.date) + " · " + (c.items || []).length + ((c.items || []).length === 1 ? " error · " : " errores · ") + String(c.text).split(/\s+/).length + " palabras</span><span>" + esc(c.text) + "</span></div>";
      }).join("") + "</div></details>";
    }
    return h;
  }
  function checkMinuto() {
    var txt = (document.getElementById("min-text").value || "").trim().slice(0, 1500);
    if (!txt || !S.sample) return;
    S.minuto = { busy: true, shift: (S.minuto || {}).shift }; render();
    var ids = Object.keys(B.areas).filter(function (id) { return id !== "listening"; });
    var prompt = "Soy chileno, nivel B1. Hablé un minuto en inglés sin guion y el teclado del celular lo transcribió (puede tener errores de transcripción; no los cuentes como míos si es obvio que fue el dictado):\n\"" + txt + "\"\n" +
      "Responde solo con un objeto JSON con esta forma:\n" +
      '{"better": "mi texto reescrito como lo diría un nativo, manteniendo mis ideas", "items": [{"type": "Gramática" o "Vocabulario", "said": "fragmento que dije", "correct": "versión correcta", "rule": "explicación breve en español", "area": uno de ' + JSON.stringify(ids) + ' o ""}], "good": "una cosa concreta que hice bien"}\n' +
      "Incluye como máximo 6 errores, los más importantes.";
    S.sample.json(prompt, { cache: false }).then(function (r) {
      if (!r || typeof r.better !== "string") throw { code: "invalid_json" };
      var clip = function (x, n) { return String(x == null ? "" : x).slice(0, n); };
      var items = (Array.isArray(r.items) ? r.items : []).slice(0, 6).map(function (it) {
        var o = { type: clip(it && it.type, 40) || "Gramática", said: clip(it && it.said, 200), correct: clip(it && it.correct, 200), rule: clip(it && it.rule, 300) };
        if (it && ids.indexOf(it.area) >= 0) o.area = it.area; return o;
      }).filter(function (it) { return it.said; });
      var res = { better: clip(r.better, 2000), items: items, good: clip(r.good, 300) };
      var doc = { date: today(), ts: Date.now(), scenario: "Audio de 1 minuto", items: items, text: txt };
      S.convs.unshift(doc);
      if (db) db.collection("convs").add(doc).catch(onDbError);
      items.forEach(function (it) { putCard(cardFromConv(it)); });
      day().c++; touchStreak(); saveState();
      document.getElementById("min-text").value = "";
      S.minuto = { res: res, shift: (S.minuto || {}).shift }; render();
    }).catch(function (e) {
      var c = e && e.code;
      S.minuto = { err: c === "no_key" ? "Falta tu API key de Claude: agrégala en Ajustes." : c === "bad_key" ? "La API key no funciona. Revísala en Ajustes." : c === "rate_limited" ? "Claude está ocupado. Espera un minuto y vuelve a intentar." : c === "cancelled" ? "" : "No se pudo revisar. Intenta de nuevo.", shift: (S.minuto || {}).shift };
      render();
    });
  }

  function saveSummary(txt) {
      var parsed = parseSummary(txt);
      var onMin = S.convTab === "min";
      if (parsed.mono && !onMin) { S.pasteMsg = "Esto es el resumen de un monólogo de 1 minuto, no de una conversación. No lo guardé aquí: pégalo en la pestaña \"1 minuto solo\"."; render(); return; }
      if (!parsed.mono && onMin && /RESUMEN DE CONVERSACI[OÓ]N|Escenario:/i.test(txt)) { S.pasteMsg = "Esto es el resumen de una conversación con el tutor, no de un monólogo. No lo guardé aquí: pégalo en la pestaña \"Con el tutor\"."; render(); return; }
      if (parsed.mono) return saveMono(parsed);
      if (!parsed.items.length) { S.pasteMsg = "No encontré errores en lo copiado. Revisa que hayas copiado el resumen que empieza con \"RESUMEN DE CONVERSACIÓN\"."; render(); return; }
      var scTitle = B.scenes.map(function (x) { return x.title; }).filter(function (t) { return parsed.scenario && parsed.scenario.toLowerCase().indexOf(t.toLowerCase()) >= 0; })[0] || B.scenes[S.scene].title;
      var prevSame = S.convs.filter(function (c) { return c.scenario === scTitle; })[0];
      var doc = { date: today(), ts: Date.now(), scenario: scTitle, items: parsed.items };
      S.convs.unshift(doc);
      parsed.items.forEach(function (it) { putCard(cardFromConv(it)); });
      S.lastSaved = parsed.items.filter(function (it) { return it.correct; }).slice(0, 8);
      if (db) db.collection("convs").add(doc).catch(onDbError);
      day().c++;
      touchStreak(); saveState();
      var pa = document.getElementById("paste"); if (pa) pa.value = "";
      S.pasteMsg = "Guardé " + parsed.items.length + " errores como tarjetas." + (prevSame ? " La vez anterior en este escenario tuviste " + (prevSame.items || []).length + "." : "");
      render();
  }
  // Lo que se copia desde la app de Claude trae Markdown (**negritas**, # títulos) y comillas curvas: se limpian antes de leer.
  function cleanSummary(txt) {
    return String(txt || "").replace(/\r/g, "").replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/\*\*|__|`/g, "").replace(/^\s*#{1,6}\s*/gm, "").replace(/\s*->\s*/g, " → ");
  }
  function plainUp(x) { return String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(); }
  var SUM_HEADS = ["RESUMEN DE MONOLOGO", "RESUMEN DE CONVERSACION", "TEMA", "PALABRAS", "LO QUE DIJE", "ASI SONARIA MAS NATURAL", "ERRORES", "LO QUE HICISTE BIEN", "PARA LA PROXIMA"];
  function headOf(L) { var U = plainUp(L).trim(); for (var i = 0; i < SUM_HEADS.length; i++) { var H = SUM_HEADS[i]; if (U === H || U === H + ":" || U.indexOf(H + ":") === 0) return H; } return ""; }
  function sectionOf(txt, name) {
    var lines = cleanSummary(txt).split("\n"), out = [], on = false, N = plainUp(name);
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i].trim(), h = headOf(L);
      if (on && h) break;
      if (on && L) out.push(L.replace(/^[-•*]\s*/, ""));
      if (!on && h === N) { on = true; var rest = L.slice(name.length).replace(/^\s*:\s*/, "").trim(); if (rest) out.push(rest); }
    }
    return out.join(" ").trim();
  }
  function saveMono(parsed) {
    if (!parsed.said && !parsed.items.length) { S.pasteMsg = "No encontré lo que dijiste. Revisa que hayas copiado todo el resumen, desde \"RESUMEN DE MONÓLOGO\"."; render(); return; }
    var items = parsed.items.filter(function (it) { return it.said; });
    var doc = { date: today(), ts: Date.now(), scenario: "Audio de 1 minuto", items: items, text: parsed.said.slice(0, 1500) };
    S.convs.unshift(doc);
    if (db) db.collection("convs").add(doc).catch(onDbError);
    items.forEach(function (it) { putCard(cardFromConv(it)); });
    day().c++; touchStreak(); saveState();
    var pa = document.getElementById("paste"); if (pa) pa.value = "";
    S.minuto = { res: { better: parsed.better.slice(0, 2000), items: items, good: parsed.good.slice(0, 300) }, shift: (S.minuto || {}).shift };
    S.pasteMsg = "Guardado: " + doc.text.split(/\s+/).length + " palabras y " + items.length + (items.length === 1 ? " error como tarjeta." : " errores como tarjetas.");
    render();
  }
  function parseSummary(txt) {
    txt = cleanSummary(txt);
    var items = [];
    var scen = (txt.match(/Escenario:\s*(.+)/i) || [])[1] || "";
    txt.split(/\r?\n/).forEach(function (line) {
      var m = line.match(/^\s*[-•*]\s*\[([^\]]+)\]\s*(.*)$/);
      if (!m) return;
      var type = m[1].trim(), rest = m[2];
      var said = (rest.match(/Dije:\s*"([^"]+)"/i) || rest.match(/Palabra:\s*"([^"]+)"/i) || [])[1] || "";
      var correct = (rest.match(/(?:Correcto|Mejor):\s*"([^"]+)"/i) || [])[1] || "";
      var rule = (rest.match(/\|\s*(?:Regla|Por qué|Pista):\s*([^|]+)/i) || [])[1] || "";
      var topic = ((rest.match(/\|\s*Tema:\s*([a-z-]+)/i) || [])[1] || "").toLowerCase();
      if (!said && !rule) return;
      var item = { type: type.slice(0, 40), said: said.slice(0, 200), correct: correct.slice(0, 200), rule: rule.trim().slice(0, 300) };
      if (B.areas[topic] && topic !== "listening") item.area = topic;
      items.push(item);
    });
    var mono = /RESUMEN DE MON[OÓ]LOGO|LO QUE DIJE/i.test(txt);
    return { scenario: scen.trim().slice(0, 120), items: items.slice(0, 12), mono: mono,
      said: mono ? sectionOf(txt, "LO QUE DIJE") : "", better: mono ? sectionOf(txt, "ASÍ SONARÍA MÁS NATURAL") : "", good: mono ? sectionOf(txt, "LO QUE HICISTE BIEN") : "" };
  }

  // Progreso
  function vProgreso() {
    var st = S.state, p = st.placement;
    var h = '<span class="eyebrow">Progreso</span><h1>Tu avance</h1>';
    if (p) {
      var left = RETEST_DAYS - daysSince(p.date);
      var hist = (st.history && st.history.length) ? st.history : [{ date: p.date, level: p.level, score: p.score, total: p.total }];
      h += '<div class="card"><div class="row" style="justify-content:space-between"><h3>Tu nivel</h3><span class="small muted">' + (left > 0 ? "Próxima prueba en " + left + (left === 1 ? " día" : " días") : "Ya toca una prueba nueva") + '</span></div>' +
        hist.slice(-6).reverse().map(function (x, i) { return '<div class="row" style="justify-content:space-between"><span' + (i === 0 ? ' style="font-weight:600"' : ' class="muted"') + '>' + esc(x.level) + '</span><span class="small muted" style="font-variant-numeric:tabular-nums">' + num(x.score) + " de " + num(x.total) + " · " + esc(x.date) + '</span></div>'; }).join("") + '</div>';
    }
    var list = Object.keys(B.areas).map(function (id) { return { id: id, r: areaRec(id) }; }).filter(function (x) { return x.r.errors || x.r.correct; })
      .sort(function (a, b) { return b.r.errors - a.r.errors; });
    if (list.length) {
      var max = Math.max.apply(null, list.map(function (x) { return x.r.errors; })) || 1;
      h += '<div class="card">';
      list.forEach(function (x) {
        var w = Math.round(100 * x.r.errors / max);
        h += '<div class="stack" style="gap:6px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span style="min-width:0">' + esc(areaName(x.id)) + '</span><span class="muted small" style="white-space:nowrap">' + num(x.r.errors) + (num(x.r.errors) === 1 ? " error · " : " errores · ") + num(x.r.correct) + ' bien</span></div><div class="bar"><i class="' + (weight(x.id) < 1.5 ? "low" : "") + '" style="width:' + w + '%"></i></div></div>';
      });
      h += '<p class="small muted">Naranja: todavía lo practicas seguido. Verde: va mejorando y aparecerá menos.</p></div>';
    } else {
      h += '<div class="card"><p class="muted">Aquí verás tus errores por tema cuando hagas la prueba de nivel o una ronda de práctica.</p><a class="btn btn-primary btn-block" href="#prueba">Hacer la prueba de nivel</a></div>';
    }
    var logd = (st.log || []).slice(); if (st.streak && st.streak.last && logd.indexOf(st.streak.last) < 0) logd.push(st.streak.last);
    var cells = "", nDone = 0;
    for (var di = 27; di >= 0; di--) {
      var dd0 = new Date(); dd0.setDate(dd0.getDate() - di);
      var key = dd0.getFullYear() + "-" + String(dd0.getMonth() + 1).padStart(2, "0") + "-" + String(dd0.getDate()).padStart(2, "0");
      var on = logd.indexOf(key) >= 0; if (on) nDone++;
      cells += '<i class="' + (on ? "on" : "") + (di === 0 ? " hoy" : "") + '" title="' + key + '"></i>';
    }
    h += '<div class="card"><div class="day-head"><h3>Días practicados</h3><b>' + nDone + ' de 28</b></div><div class="cal">' + cells + '</div><p class="small muted">Las últimas 4 semanas. Racha actual: ' + ((st.streak && st.streak.count) || 0) + (((st.streak && st.streak.count) || 0) === 1 ? " día" : " días") + '.</p></div>';
    var cardsAll = Object.keys(S.cards).map(function (k) { return S.cards[k]; });
    if (cardsAll.length) {
      var firm = cardsAll.filter(function (c) { return c.step >= 3; }).length;
      h += '<div class="card"><div class="day-head"><h3>Tarjetas firmes</h3><b>' + firm + " de " + cardsAll.length + '</b></div><div class="progress"><i style="width:' + Math.round(100 * firm / cardsAll.length) + '%"></i></div><p class="small muted">Una tarjeta queda firme cuando la recuerdas 3 veces seguidas, con días de por medio.</p></div>';
    }
    h += '<div class="grid2"><a class="btn btn-dark" href="#prueba" data-act="retest">Prueba de nivel</a><a class="btn btn-dark" href="#ajustes">Ajustes</a></div>';
    return h;
  }

  function vAjustes() {
    var h = '<span class="eyebrow">Ajustes</span><h1>Ajustes</h1>';
    if (window.shellSettingsHtml) h += window.shellSettingsHtml();
    h += '<div class="card"><h3>Videos de YouTube</h3>' + (S.state.ytKey
        ? '<p class="small muted">Clave guardada. Las canciones buscan su video solas.</p><button class="btn-dark" data-act="yt-key-del">Quitar clave</button>'
        : '<p class="small muted">Con una clave gratuita de YouTube, cada canción encuentra su video sola. Permite unas 100 búsquedas al día.</p><input id="yt-key" type="text" autocomplete="off" spellcheck="false" placeholder="AIza…"><button class="btn-soft btn-block" data-act="yt-key-save">Guardar clave</button>' +
          '<details><summary>Cómo sacar la clave (5 minutos)</summary><div class="stack small"><p>1. En el computador entra a console.cloud.google.com con tu cuenta y elige el proyecto <b>trayecto-9f864</b> (el mismo de Firebase).</p><p>2. Busca <b>YouTube Data API v3</b> y toca Habilitar.</p><p>3. Ve a APIs y servicios → Credenciales → Crear credenciales → Clave de API.</p><p>4. En la clave, en Restricciones de aplicaciones elige Sitios web y agrega <b>https://knoa21.github.io/*</b>. En Restricciones de API elige solo YouTube Data API v3. Guarda.</p><p>5. Copia la clave (empieza con AIza) y pégala aquí.</p></div></details>') +
      (S.ytKeyMsg ? '<p class="small muted">' + esc(S.ytKeyMsg) + "</p>" : "") + "</div>";
    h += '<div class="card"><h3>Apariencia</h3><button class="btn-dark" data-act="theme">' + (theme === "dark" ? "Cambiar a tema claro" : "Cambiar a modo nocturno") + "</button></div>";
    var tUrl = safeTutor(S.state && S.state.tutorUrl);
    h += '<div class="card"><h3>Tutor de inglés en Claude</h3>' +
      (tUrl ? '<p class="small muted">El botón de Conversar abre: ' + esc(tUrl) + '</p><button class="btn-dark" data-act="tutor-url-del">Quitar enlace</button>'
        : '<p class="small muted">Pega el enlace de tu proyecto "Tutor de inglés" para que Conversar lo abra directo.</p><input id="tutor-url" type="text" placeholder="https://claude.ai/project/…"><button class="btn-soft btn-block" data-act="tutor-url-save">Guardar enlace</button>') +
      '<details><summary>Instrucciones para crear el tutor</summary><div class="stack"><p class="muted small">Versión ' + TUTOR_VER + '. En claude.ai crea un proyecto llamado "Tutor de inglés" y pega esto en sus instrucciones. Si ya lo tienes, reemplaza las anteriores.</p><textarea id="tutor-text" rows="8" readonly>' + esc(TUTOR) + '</textarea><button class="btn-soft btn-block" data-act="copy" data-src="tutor-text">Copiar instrucciones</button></div></details>' +
      (S.pasteMsg && /enlace/.test(S.pasteMsg) ? '<p class="small muted">' + esc(S.pasteMsg) + "</p>" : "") + "</div>";
    if (S.custom.length) h += '<div class="card"><h3>Ejercicios creados con Claude</h3><p class="small muted">Tienes ' + S.custom.length + ' en tu práctica.</p><button class="btn-dark" data-act="clear-custom">Borrarlos</button></div>';
    return h;
  }

  // ---------- pronunciación ----------
  var PRON = window.PRON || {};
  function pronKey(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return "p" + (h >>> 0).toString(36); }
  function pronPairs(text) {
    if (S.pron[text]) return S.pron[text];
    if (PRON[text]) { var w = text.split(" "), p = PRON[text].split(" "); return w.map(function (x, i) { return [x, p[i] || ""]; }); }
    return null;
  }
  // Marca la sílaba fuerte (la que lleva tilde) para que se vea de un vistazo.
  function stressHtml(p) {
    var t = esc(p), m = t.match(/[^aeiouáéíóú\s-]*[áéíóú][^aeiouáéíóú\s-]*/i);
    return m ? t.replace(m[0], '<em class="stress">' + m[0] + "</em>") : t;
  }
  function sayHtml(pairs) {
    return '<div class="say">' + pairs.map(function (x) { return "<span><b>" + esc(x[0]) + "</b><i>" + stressHtml(x[1]) + "</i></span>"; }).join("") + "</div>";
  }
  var PRON_HELP = '<p class="small muted">Escrito como sonaría en español. La sílaba fuerte va destacada: dila más fuerte y más larga. "th" es con la lengua entre los dientes, "dh" igual pero con voz, y la "j" es suave, como un suspiro.</p>';
  // Bloque para cualquier frase: si ya está, la muestra; si no, ofrece pedírsela a Claude.
  function pronBlock(texts, label) {
    texts = [].concat(texts);
    var missing = texts.filter(function (t) { return !pronPairs(t); });
    if (!missing.length) return "";
    if (!S.sample) return "";
    var busy = S.pronBusy[texts[0]];
    return '<button class="btn-soft" style="min-height:40px;padding:8px 12px;font-size:14px;align-self:flex-start" data-act="pron" data-v="' + esc(JSON.stringify(texts)) + '"' + (busy ? " disabled" : "") + ">" + (busy === "err" ? "No se pudo, intenta de nuevo" : busy ? "Escribiendo pronunciación…" : (label || "Ver cómo se pronuncia")) + "</button>";
  }
  function fetchPron(texts) {
    var missing = texts.filter(function (t) { return !pronPairs(t); });
    if (!missing.length || !S.sample) return;
    S.pronBusy[texts[0]] = true; render();
    var prompt = "Eres profesor de inglés para un chileno. Para cada frase en inglés, escribe cómo suena dicha a velocidad normal por un nativo estadounidense, usando ortografía española para que la lea un hispanohablante.\n" +
      "Reglas: una entrada por palabra de la frase, en el mismo orden y separando por espacios exactamente igual que la frase (la puntuación queda pegada a la palabra en el campo de la palabra). Marca con tilde la sílaba fuerte en palabras de más de una sílaba. Refleja el habla real: uniones entre palabras (por ejemplo look at it = lú ka rit), la t suave entre vocales como r (little = lírel), -ing como in, reducciones (to = ta, you = ya, and = an). Usa th para el sonido de think, dh para el de this, j para la h inglesa, sh, ch, y para la y inglesa.\n" +
      "Frases:\n" + missing.map(function (t, i) { return (i + 1) + ". " + t; }).join("\n") + "\n" +
      'Responde solo con un arreglo JSON con un elemento por frase, en el mismo orden. Cada elemento es un arreglo de pares ["palabra", "pronunciación"].';
    S.sample.json(prompt, { cache: true }).then(function (arr) {
      if (!Array.isArray(arr)) throw { code: "invalid_json" };
      missing.forEach(function (t, i) {
        var pairs = arr[i];
        if (!Array.isArray(pairs) || !pairs.length) return;
        pairs = pairs.filter(function (x) { return Array.isArray(x) && x.length >= 2; }).map(function (x) { return [String(x[0]).slice(0, 40), String(x[1]).slice(0, 40)]; });
        if (!pairs.length) return;
        S.pron[t] = pairs;
        if (db) db.doc("pron/" + pronKey(t)).set({ t: t.slice(0, 300), w: JSON.stringify(pairs) }).catch(onDbError);
      });
      delete S.pronBusy[texts[0]]; render();
    }).catch(function () { S.pronBusy[texts[0]] = "err"; render(); });
  }
  function fullSentence(it) {
    var parts = String(it.p).split("___"), ans = String(it.o[it.a]);
    var ws = parts.length > 2 ? ans.split(" / ") : [ans];
    if (ws.length !== parts.length - 1) ws = [ans];
    return parts.map(function (x, i) { return x + (i < parts.length - 1 ? (ws[i] != null ? ws[i] : "") : ""); }).join("").replace(/\s+/g, " ").trim();
  }

  // ---------- Inglés escuchado (series, podcasts, canciones) ----------
  var LISTEN_GOAL = 180;
  function weekStart() { var d = new Date(); var wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function weekMinutes() { var ws = weekStart(), L = S.state.inputLog || {}, n = 0; Object.keys(L).forEach(function (k) { if (k >= ws) n += L[k]; }); return n; }
  function addMinutes(n) {
    var L = S.state.inputLog || {}, t = today();
    L[t] = Math.max(0, (L[t] || 0) + n);
    var keys = Object.keys(L).sort(); while (keys.length > 70) delete L[keys.shift()];
    S.state.inputLog = L; S.lastAdd = n > 0 ? { n: n, date: t } : null; saveState(); render();
  }
  function listenCard(compact) {
    var m = weekMinutes(), pc = Math.min(100, Math.round(100 * m / LISTEN_GOAL));
    var hh = function (x) { return x >= 60 ? Math.floor(x / 60) + " h" + (x % 60 ? " " + (x % 60) + " min" : "") : x + " min"; };
    var h = '<div class="card listen"><div class="day-head"><h3>Inglés escuchado esta semana</h3><b>' + hh(m) + " de " + hh(LISTEN_GOAL) + '</b></div><div class="progress"><i style="width:' + pc + '%"></i></div>' +
      (compact ? "" : '<p class="small muted">Series con subtítulos en inglés, podcasts o canciones en el trayecto. Es lo que más te hace entender inglés rápido. Anota los minutos al terminar.</p>') +
      '<div class="mins"><button class="btn-dark" data-act="mins" data-v="10">+10 min</button><button class="btn-dark" data-act="mins" data-v="20">+20 min</button><button class="btn-dark" data-act="mins" data-v="45">+45 min</button></div>' +
      (S.lastAdd && S.lastAdd.date === today() ? '<button class="link small" data-act="mins" data-v="' + (-S.lastAdd.n) + '">Deshacer +' + S.lastAdd.n + " min</button>" : "") +
      (S.lastAdd && S.lastAdd.date === today() && !compact ? '<p class="small muted">¿Te quedó una frase? <a href="#repaso" data-act="phrase-open">Guárdala como tarjeta</a>. Si entiendes menos de la mitad, pon subtítulos en inglés; si entiendes casi todo, sácalos.</p>' : "") + "</div>";
    return h;
  }

  // ---------- Tarjetas con repaso espaciado ----------
  // Cada error o frase útil es una tarjeta. Vuelve a los 1, 3, 7, 14, 30 y 60 días; si no te acuerdas, vuelve mañana.
  var INTERVALS = [1, 3, 7, 14, 30, 60];
  var REV_GOAL = 10;
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function cardId(kind, front, back) { return "k" + pronKey(kind + "|" + String(front).split("\n")[0] + "|" + back).slice(1); }
  function cardFromMistake(m) {
    if (m.kind === "d") return m.correct ? { kind: "d", front: "", back: m.correct, why: m.why || "", area: "listening" } : null;
    if (!m.correct) return null;
    var hasGap = m.p && m.p.indexOf("___") >= 0;
    if (hasGap) return { kind: "g", front: m.p, back: m.correct, why: m.why || "", area: m.area || "" };
    if (m.p) return { kind: "g", front: m.p + "\n(elegiste: " + m.chose + ")", back: m.correct, why: m.why || "", area: m.area || "" };
    return null;
  }
  function cardFromConv(it) {
    if (!it || !it.said) return null;
    if (/pronun/i.test(it.type || "")) return it.rule ? { kind: "p", front: it.said, back: it.rule, why: "", area: "" } : null;
    if (!it.correct) return null;
    return { kind: "c", front: it.said, back: it.correct, why: it.rule || "", area: it.area || "" };
  }
  var NEW_PER_DAY = 8;
  // Máximo 8 tarjetas nuevas por día; las que sobran quedan para los días siguientes.
  function newSlot() {
    var k = 1, cnt = function (dt) { return Object.keys(S.cards).filter(function (id) { var c = S.cards[id]; return c.due === dt && !c.step && !c.last; }).length; };
    while (k < 60 && cnt(addDays(k)) >= NEW_PER_DAY) k++;
    return addDays(k);
  }
  // Solo crea tarjetas cuando ya llegaron las guardadas en tu cuenta, para no pisar su avance.
  function putCard(c, due) {
    if (!c || !c.back) return null;
    var id = cardId(c.kind, c.front, c.back);
    if (!S.synced.cards) { if (!S.cardQueue.some(function (q) { return cardId(q.c.kind, q.c.front, q.c.back) === id; })) S.cardQueue.push({ c: c, due: due }); return id; }
    if (S.cards[id]) return null;
    var doc = { kind: c.kind, front: String(c.front).slice(0, 400), back: String(c.back).slice(0, 400), why: String(c.why || "").slice(0, 400), area: c.area || "", step: 0, due: due || newSlot(), ts: Date.now() };
    S.cards[id] = doc;
    if (db) db.doc("cards/" + id).set(doc).catch(onDbError);
    return id;
  }
  // Pasa a tarjetas los errores que ya tenías, repartidos en varios días para no partir con 50 de golpe.
  function syncCards() {
    if (!S.synced.cards || !S.synced.mistakes || !S.synced.convs) return;
    var q = S.cardQueue; S.cardQueue = [];
    q.forEach(function (x) { putCard(x.c, x.due); });
    var pending = [];
    S.mistakes.slice().reverse().forEach(function (m) { var c = cardFromMistake(m); if (c) pending.push(c); });
    S.convs.slice().reverse().forEach(function (cv) { (cv.items || []).forEach(function (it) { var c = cardFromConv(it); if (c) pending.push(c); }); });
    var fresh = pending.filter(function (c) { return !S.cards[cardId(c.kind, c.front, c.back)]; });
    if (!fresh.length) return;
    var firstRun = !S.state.cardsMigrated && !Object.keys(S.cards).length;
    fresh.forEach(function (c, i) { putCard(c, firstRun ? addDays(Math.floor(i / NEW_PER_DAY)) : null); });
    if (!S.state.cardsMigrated) { S.state.cardsMigrated = true; saveState(); }
    render();
  }
  function dueCards() {
    var t = today();
    var isNew = function (id) { return !S.cards[id].last ? 1 : 0; };
    return Object.keys(S.cards).filter(function (id) { return S.cards[id].due <= t; })
      .sort(function (a, b) { return isNew(a) - isNew(b) || (S.cards[a].due < S.cards[b].due ? -1 : S.cards[a].due > S.cards[b].due ? 1 : S.cards[a].ts - S.cards[b].ts); });
  }
  // Las que no recordaste vuelven al final de hoy, hasta que te salgan una vez.
  function againIds() { return S.again && S.again.date === today() ? S.again.ids.filter(function (id) { return S.cards[id]; }) : []; }
  function revGoal() { return Math.min(REV_GOAL, (day().r || 0) + dueCards().length); }
  function gradeCard(id, ok) {
    var c = S.cards[id]; if (!c) return;
    c.step = ok ? Math.min(c.step + 1, INTERVALS.length) : 0;
    c.due = addDays(ok ? INTERVALS[Math.min(c.step, INTERVALS.length) - 1] : 1);
    c.last = today();
    if (db) db.doc("cards/" + id).set(JSON.parse(JSON.stringify(c))).catch(onDbError);
    var d = day(); d.r = (d.r || 0) + 1;
    var ag = againIds(); ag = ag.filter(function (x) { return x !== id; });
    if (!ok) ag.push(id);
    S.again = { date: today(), ids: ag };
    touchStreak(); saveState();
    S.rev = null; render();
  }
  function cardFront(c) {
    if (c.kind === "d") return '<span class="muted small">Dictado</span><p class="prompt">¿Qué dice?</p><button class="btn-dark" data-act="card-say">Escuchar</button>';
    if (c.kind === "p") return '<span class="muted small">Pronunciación</span><p class="prompt">¿Cómo se pronuncia «' + esc(c.front) + '»?</p>';
    if (c.kind === "f") return '<span class="muted small">Frase útil</span><p class="prompt">¿Cómo lo dirías en inglés?</p><p>' + esc(c.front) + "</p>";
    if (c.kind === "c") return '<span class="muted small">De tus conversaciones' + (c.area ? " · " + esc(areaName(c.area)) : "") + '</span><p class="prompt">Corrige la frase</p><p><s>' + esc(c.front) + "</s></p>";
    var lines = String(c.front).split("\n");
    return '<span class="muted small">' + esc(areaName(c.area)) + '</span><p class="prompt">' + esc(lines[0]) + "</p>" + (lines[1] ? '<p class="small muted">' + esc(lines[1]) + "</p>" : "") + '<p class="small muted">¿Qué va en el espacio?</p>';
  }
  function cardBack(c) {
    var ans = c.kind === "g" && c.front.indexOf("___") >= 0 ? fill(c.front.split("\n")[0], c.back) : "<b>" + esc(c.back) + "</b>";
    return '<div class="answer"><span>' + ans + "</span>" + (c.why ? '<span class="muted small">' + esc(c.why) + "</span>" : "") + "</div>";
  }
  function vCards() {
    var h = "";
    if (!S.loaded.cards) return '<div class="card"><p class="muted">Cargando tus tarjetas…</p></div>';
    var due0 = dueCards(), ag = againIds(), d = day(), done = d.r || 0, goal = revGoal();
    var due = due0.concat(ag.filter(function (x) { return due0.indexOf(x) === -1; }));
    if (!due.length) {
      h += '<div class="card"><h3>' + (done ? "Repaso de hoy listo" : "No tienes tarjetas para hoy") + '</h3><p class="muted">' + (done ? "Repasaste " + done + (done === 1 ? " tarjeta" : " tarjetas") + ". " : "") + 'Mañana vuelven las que tocan. Cada error que cometes se convierte en tarjeta solo.</p></div>';
    } else {
      var id = S.rev && due.indexOf(S.rev.id) >= 0 ? S.rev.id : due[0];
      if (!S.rev || S.rev.id !== id) S.rev = { id: id, shown: false };
      var c = S.cards[id];
      h += '<div class="day-head"><span class="small muted">Hoy ' + Math.min(done, goal) + " de " + goal + '</span><span class="small muted">' + due.length + (due.length === 1 ? " pendiente" : " pendientes") + "</span></div>" +
        '<div class="progress"><i style="width:' + (goal ? Math.round(100 * Math.min(done, goal) / goal) : 100) + '%"></i></div>';
      var isAgain = ag.indexOf(id) >= 0 && due0.indexOf(id) === -1;
      h += '<div class="card flash">' + (isAgain ? '<span class="small" style="color:var(--lc-fg,var(--accent-fg))">Otra vez: la fallaste hace un rato</span>' : "") + cardFront(c) +
        (S.rev.shown ? (S.rev.tried ? '<p class="small muted">Tú pusiste: ' + esc(S.rev.tried) + "</p>" : "") + cardBack(c) : (c.kind !== "p" ? '<input id="card-try" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escríbela o dila en voz alta">' : "")) + "</div>";
      if (!S.rev.shown) h += '<button class="btn-primary btn-block" data-act="card-show">Ver respuesta</button><p class="small muted">Sacarla de memoria, aunque te equivoques, es lo que la fija. Escríbela o dila antes de mirar.</p>';
      else h += '<div class="grid2"><button class="btn-dark" data-act="card-grade" data-v="0">No me acordé</button><button class="btn-primary" data-act="card-grade" data-v="1">Me acordé</button></div>' +
        '<p class="small muted">' + (function () { var nx = INTERVALS[Math.min(c.step, INTERVALS.length - 1)]; return nx === 1 ? "Si te acordaste vuelve mañana y luego en 3 días. Si no, la repites al final de hoy." : "Si te acordaste vuelve en " + nx + " días. Si no, la repites al final de hoy y vuelve mañana."; })() + "</p>";
    }
    if (S.phraseMsg) h += '<p class="small muted">' + esc(S.phraseMsg) + "</p>";
    h += '<details><summary>Agregar una frase útil</summary><div class="stack"><p class="small muted">Una frase que quieras usar: de una serie, una canción o el trabajo.</p>' +
      '<label for="ph-es">Qué quieres decir (en español)</label><input id="ph-es" data-keep="1" maxlength="160" placeholder="Ej: valió la pena">' +
      '<label for="ph-en">Cómo se dice en inglés</label><input id="ph-en" data-keep="1" maxlength="160" placeholder="Ej: it was worth it">' +
      '<button class="btn-soft btn-block" data-act="phrase-add">Guardar frase</button></div></details>';
    var all = Object.keys(S.cards).map(function (k) { return S.cards[k]; });
    if (all.length) {
      var learned = all.filter(function (c) { return c.step >= 3; }).length;
      h += '<details><summary>Todas tus tarjetas <span class="muted small" style="margin-left:auto;font-weight:400">' + all.length + " · " + learned + " firmes</span></summary><div class=\"stack\">" +
        all.sort(function (a, b) { return b.ts - a.ts; }).slice(0, 60).map(function (c) {
          return '<div class="mistake"><span class="muted small">' + ({ g: "Gramática", c: "Conversación", d: "Dictado", f: "Frase útil", p: "Pronunciación" }[c.kind] || "") + " · vuelve el " + esc(c.due) + "</span><span>" + (c.kind === "c" ? "<s>" + esc(c.front) + "</s> → " : c.kind === "f" ? esc(c.front) + " → " : "") + (c.kind === "g" && c.front.indexOf("___") >= 0 ? fill(c.front.split("\n")[0], c.back) : "<b>" + esc(c.back) + "</b>") + "</span></div>";
        }).join("") + "</div></details>";
    }
    return h;
  }

  // ---------- Repaso: errores y guías ----------
  var G = window.GUIAS || {};
  function logMistake(m) {
    m.ts = Date.now(); m.date = today();
    S.mistakes.unshift(m); if (S.mistakes.length > 150) S.mistakes.pop();
    if (db) db.collection("mistakes").add(m).catch(onDbError);
    putCard(cardFromMistake(m));
  }
  function guideOrder() {
    var ids = Object.keys(G);
    return ids.map(function (id) { var r = areaRec(id); return { id: id, e: r.errors || 0, w: (r.errors || r.correct) ? weight(id) : 0 }; })
      .sort(function (a, b) { return b.w - a.w; });
  }
  function guideBtn(id, label) {
    return G[id] ? '<button class="btn-soft" style="min-height:40px;padding:8px 12px;font-size:14px;align-self:flex-start" data-act="open-guide" data-v="' + esc(id) + '">' + (label || "Leer guía") + "</button>" : "";
  }
  function vGuide(id) {
    var g = G[id];
    var h = '<button class="btn-dark" style="align-self:flex-start;min-height:40px;padding:8px 14px" data-act="close-guide">← Todas las guías</button>';
    var exs = []; g.sections.forEach(function (sec) { (sec.ej || []).forEach(function (e) { exs.push(e[0]); }); });
    var pb = pronBlock(exs, "Mostrar cómo se pronuncian los ejemplos");
    h += '<span class="eyebrow">Guía</span><h1>' + esc(g.title) + '</h1><div class="card guide"><p>' + esc(g.intro) + "</p>" + (pb || (exs.length && exs.every(function (t) { return pronPairs(t); }) ? PRON_HELP : "")) + "</div>";
    g.sections.forEach(function (sec) {
      h += '<div class="card guide"><h3>' + esc(sec.h) + "</h3><p>" + esc(sec.t) + "</p>" + (sec.ej || []).map(function (e) { var pp = pronPairs(e[0]); return '<div class="ex">' + (pp ? sayHtml(pp) : "<span>" + esc(e[0]) + "</span>") + "<span>" + esc(e[1]) + "</span></div>"; }).join("") + "</div>";
    });
    var mine = Object.keys(S.cards).map(function (k) { return S.cards[k]; }).filter(function (c) { return c.area === id && (c.kind === "g" || c.kind === "c"); }).slice(0, 8);
    if (mine.length) {
      h += '<div class="card"><h3>Tus errores en este tema</h3><div class="stack">' + mine.map(function (c) {
        return '<div class="mistake">' + (c.kind === "c" ? "<span><s>" + esc(c.front) + "</s> → <b>" + esc(c.back) + "</b></span>" : "<span>" + (c.front.indexOf("___") >= 0 ? fill(c.front.split("\n")[0], c.back) : esc(c.front.split("\n")[0]) + " → <b>" + esc(c.back) + "</b>") + "</span>") + (c.why ? '<span class="muted small">' + esc(c.why) + "</span>" : "") + "</div>";
      }).join("") + "</div></div>";
    }
    if (id !== "listening") h += '<a class="btn btn-primary btn-block" href="#practicar">Practicar ahora</a>';
    else h += '<a class="btn btn-primary btn-block" href="#oido">Practicar el oído</a>';
    return h;
  }
  function fill(p, w) {
    var parts = String(p).split("___"), ws = parts.length > 2 ? String(w).split(" / ") : [w];
    if (ws.length !== parts.length - 1) ws = [w];
    return parts.map(function (x, i) { return esc(x) + (i < parts.length - 1 ? (ws[i] != null ? "<b>" + esc(ws[i]) + "</b>" : "___") : ""); }).join("");
  }
  function mistakeHtml(m) {
    if (m.kind === "c") {
      return '<div class="mistake"><span class="muted small">Conversación · ' + esc(m.date) + "</span><span><s>" + esc(m.said) + "</s> → <b>" + esc(m.correct) + "</b></span>" + (m.why ? '<span class="muted small">' + esc(m.why) + "</span>" : "") + "</div>";
    }
    if (m.kind === "d") {
      return '<div class="mistake"><span class="muted small">Dictado · ' + esc(m.date) + '</span><span>Escribiste: <s>' + esc(m.chose) + '</s></span><span>Era: <b>' + esc(m.correct) + '</b></span><span class="muted small">' + esc(m.why) + "</span></div>";
    }
    var hasGap = m.p && m.p.indexOf("___") >= 0;
    return '<div class="mistake"><span class="muted small">' + esc(areaName(m.area)) + (m.kind === "t" ? " · prueba" : "") + " · " + esc(m.date) + "</span>" +
      (hasGap ? "<span>" + fill(m.p, m.correct) + "</span>" : (m.p ? "<span>" + esc(m.p) + "</span>" : "")) +
      "<span>Elegiste <s>" + esc(m.chose) + "</s> · correcta <b>" + esc(m.correct) + "</b></span>" +
      (m.why ? '<span class="muted small">' + esc(m.why) + "</span>" : "") + "</div>";
  }
  function vRepaso() {
    if (S.guide && G[S.guide]) return vGuide(S.guide);
    var h = '<span class="eyebrow">Repaso</span><h1>' + (S.repTab === "guias" ? "Guías por tema" : "Tus tarjetas") + "</h1>";
    h += '<div class="seg"><button class="' + (S.repTab !== "guias" ? "on" : "") + '" data-act="rep-tab" data-v="tarjetas">Tarjetas</button><button class="' + (S.repTab === "guias" ? "on" : "") + '" data-act="rep-tab" data-v="guias">Guías</button></div>';
    if (S.repTab !== "guias") return h + vCards();
    var order = guideOrder();
    var rec = order.filter(function (x) { return x.e > 0; }).slice(0, 3);
    if (rec.length) {
      h += '<div class="card"><h3>Te recomiendo leer primero</h3><div class="stack">' + rec.map(function (x) {
        return '<button class="chip" data-act="open-guide" data-v="' + x.id + '"><span>' + esc(G[x.id].title) + "</span><small>" + num(x.e) + (num(x.e) === 1 ? " error" : " errores") + "</small></button>";
      }).join("") + "</div></div>";
    }
    h += '<details><summary>Todas las guías</summary><div class="stack">' + Object.keys(G).map(function (id) {
      return '<button class="chip" data-act="open-guide" data-v="' + id + '"><span>' + esc(G[id].title) + "</span></button>";
    }).join("") + "</div></details>";
    return h;
  }

  // ---------- Canciones (extra) ----------
  // La letra la pega Benjamín desde Spotify, Musixmatch o Google y queda guardada solo en su app.
  function wordCore(w) { return String(w).toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ""); }
  var SONG_LIST = [["A Kind of Magic", "Queen"], ["A Little Less Conversation", "Elvis Presley"], ["Adventure of a Lifetime", "Coldplay"], ["Ain't It Fun", "Paramore"], ["Beautiful Stranger", "Madonna"], ["By the Way", "Red Hot Chili Peppers"], ["Can't Stop", "Red Hot Chili Peppers"], ["Careless Whisper", "Wham!"], ["Country House", "Blur"], ["Creep", "Radiohead"], ["Crushcrushcrush", "Paramore"], ["Dancing in the Street", "Martha Reeves and The Vandellas"], ["Do I Wanna Know?", "Arctic Monkeys"], ["Don't Look Back in Anger", "Oasis"], ["Don't Start Now", "Dua Lipa"], ["Don't You Want Me?", "The Human League"], ["Fix You", "Coldplay"], ["Fly Away", "Lenny Kravitz"], ["Give It Away", "Red Hot Chili Peppers"], ["Good 4 U", "Olivia Rodrigo"], ["Hard Times", "Paramore"], ["Head Over Heels", "The Go-Go's"], ["Hot Stuff", "Donna Summer"], ["How Will I Know", "Whitney Houston"], ["I Still Haven't Found What I'm Looking For", "U2"], ["I'm a Slave 4 U", "Britney Spears"], ["I'm Yours", "Jason Mraz"], ["In the End", "Linkin Park"], ["It's Too Late", "Carole King"], ["Killing in the Name", "Rage Against the Machine"], ["Learn to Fly", "Foo Fighters"], ["Losing My Religion", "R.E.M."], ["Moves Like Jagger", "Maroon 5"], ["Roll With It", "Oasis"], ["Scar Tissue", "Red Hot Chili Peppers"], ["Should I Stay or Should I Go", "The Clash"], ["Smells Like Teen Spirit", "Nirvana"], ["Somebody Told Me", "The Killers"], ["Someone Like You", "Adele"], ["Still Into You", "Paramore"], ["Take Me Out", "Franz Ferdinand"], ["Take On Me", "a-ha"], ["That's What You Get", "Paramore"], ["The Only One I Know", "The Charlatans"], ["The Pretender", "Foo Fighters"], ["Training Season", "Dua Lipa"], ["Under the Bridge", "Red Hot Chili Peppers"], ["Use Somebody", "Kings of Leon"], ["Wake Me Up When September Ends", "Green Day"], ["West End Girls", "Pet Shop Boys"], ["What About Love?", "Heart"], ["Wouldn't It Be Nice", "The Beach Boys"]];
  function songLines(text) { return String(text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l; }); }
  function buildCloze(song, level) {
    var p = level === 3 ? 0.4 : level === 2 ? 0.25 : 0.14, maxPer = level === 3 ? 4 : level === 2 ? 2 : 1;
    return songLines(song.text).map(function (line) {
      var toks = line.split(/(\s+)/);
      if (/^[\[(].*[\])]$/.test(line)) return { toks: toks, blanks: [] };
      var cand = [];
      toks.forEach(function (t, i) { var c = wordCore(t); if (/[a-z]/.test(c) && c.length >= 2) cand.push(i); });
      cand.sort(function () { return Math.random() - 0.5; });
      var n = Math.min(maxPer, Math.round(cand.length * p) || (Math.random() < p * 3 ? 1 : 0));
      return { toks: toks, blanks: cand.slice(0, n) };
    });
  }
  function vCanciones() {
    var h = '<span class="eyebrow">Extra · Canciones</span>';
    var cur = S.curSong && S.songs.filter(function (x) { return x._id === S.curSong; })[0];
    if (cur) return h + vSongEx(cur);
    h += "<h1>Tus canciones</h1>";
    if (S.songs.length) {
      h += '<div class="card"><h3>Elige una para practicar</h3><div class="stack">' + S.songs.map(function (x) {
        return '<button class="chip" data-act="song-open" data-v="' + esc(x._id) + '"><span>' + esc(x.title) + "</span><small>" + esc(x.artist || "") + " · " + songLines(x.text).length + " versos</small></button>";
      }).join("") + "</div></div>";
    }
    h += '<details' + (S.songs.length ? "" : " open") + '><summary>Agregar una canción</summary><div class="stack"><p class="muted small">Elige una canción, búscala en Google, copia la letra completa y pégala aquí.</p>' +
      '<label for="song-pick">Elige una canción de la radio</label><select id="song-pick" data-keep="1"><option value="">Elegir…</option>' + SONG_LIST.map(function (x, i) { return '<option value="' + i + '">' + esc(x[0]) + " · " + esc(x[1]) + "</option>"; }).join("") + "</select>" +
      '<label for="song-title">Canción</label><input id="song-title" data-keep="1" maxlength="80" placeholder="Ej: Still Into You">' +
      '<label for="song-artist">Artista</label><input id="song-artist" data-keep="1" maxlength="80" placeholder="Ej: Paramore">' +
      '<button class="btn-primary btn-block" data-act="song-find"' + (S.lyrBusy ? " disabled" : "") + ">" + (S.lyrBusy ? "Buscando…" : "Buscar la letra") + "</button>" +
      (S.copyMsg ? '<p class="small muted">' + esc(S.copyMsg) + "</p>" : "") +
      '<details><summary>No la encuentra: buscar en Google</summary><div class="stack"><button class="btn-soft btn-block" data-act="song-copy">Copiar para Google</button><p class="small muted">Elige la canción arriba, copia, pégalo en Google y trae la letra completa.</p></div></details>' +
      '<label for="song-text">Letra completa en inglés</label><textarea id="song-text" data-keep="1" rows="8" maxlength="8000" placeholder="Pega aquí la letra"></textarea>' +
      '<button class="btn-primary btn-block" data-act="song-save">Guardar canción</button>' + (S.songMsg ? '<p class="small muted">' + esc(S.songMsg) + "</p>" : "") + "</div>";
    return h;
  }
  // ---------- Video de YouTube: búsqueda automática con la clave gratuita de YouTube ----------
  var YT_BTN = 'class="btn-dark" style="min-height:36px;padding:6px 12px;font-size:13px;align-self:flex-start"';
  function ytBlock(song) {
    var key = S.state && S.state.ytKey, alts = S.ytAlts && S.ytAlts[song._id];
    var h = "";
    if (!song.yt && key && !(S.ytTried || {})[song._id]) setTimeout(function () { ytAuto(song._id); }, 0);
    if (S.ytBusy === song._id) h += '<p class="small muted">Buscando el video…</p>';
    if (song.yt) h += '<div class="row" style="gap:8px">' + (key ? '<button ' + YT_BTN + ' data-act="song-yt-next">' + (alts && alts.length > 1 ? "No es este: otro video" : "Buscar otro video") + "</button>" : "") + '<button ' + YT_BTN + ' data-act="song-yt-del">Quitar reproductor</button></div>';
    if (S.ytMsg) h += '<p class="small muted">' + esc(S.ytMsg) + "</p>";
    var manual = '<label for="yt-link">En YouTube Music toca Compartir, Copiar enlace, y pégalo aquí</label><div class="row" style="flex-wrap:nowrap;gap:8px"><input id="yt-link" data-keep="1" placeholder="music.youtube.com/watch?v=…" autocomplete="off"><button class="btn-soft" style="flex:none" data-act="song-yt">Poner</button></div>';
    if (!song.yt && !key) h += '<p class="small muted">Para que el video aparezca solo, agrega tu clave de YouTube en Ajustes (es gratis). O pega el enlace:</p>' + manual;
    else h += '<details><summary>Poner el enlace a mano</summary><div class="stack">' + manual + "</div></details>";
    return h;
  }
  function ytSearch(title, artist) {
    var u = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=5&q=" + encodeURIComponent(title + " " + (artist || "") + " official") + "&key=" + encodeURIComponent(S.state.ytKey);
    return fetch(u).then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error("yt"); e.reason = (j && j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || String(r.status); throw e; } return j; }); })
      .then(function (j) { return (j.items || []).map(function (x) { return x.id && x.id.videoId; }).filter(function (v) { return /^[A-Za-z0-9_-]{11}$/.test(v || ""); }); });
  }
  function setSongYt(sg, vid) {
    sg.yt = vid;
    var docu = { title: sg.title, artist: sg.artist || "", text: sg.text, ts: sg.ts || Date.now() }; if (vid) docu.yt = vid;
    if (db && sg._id.indexOf("local") !== 0) db.doc("songs/" + sg._id).set(docu).catch(onDbError);
  }
  function ytAuto(sid, next) {
    var sg = S.songs.filter(function (x) { return x._id === sid; })[0]; if (!sg || !S.state.ytKey || S.ytBusy) return;
    S.ytTried = S.ytTried || {}; S.ytTried[sid] = true; S.ytAlts = S.ytAlts || {};
    var alts = S.ytAlts[sid];
    if (next && alts && alts.length > 1) { var i = alts.indexOf(sg.yt); setSongYt(sg, alts[(i + 1) % alts.length]); S.ytMsg = ""; render(); return; }
    S.ytBusy = sid; S.ytMsg = ""; render();
    ytSearch(sg.title, sg.artist).then(function (ids) {
      S.ytBusy = null; S.ytAlts[sid] = ids;
      if (!ids.length) { S.ytMsg = "No encontré un video que se pueda ver aquí. Pega el enlace a mano."; render(); return; }
      var pick = next && sg.yt ? (ids.filter(function (v) { return v !== sg.yt; })[0] || ids[0]) : ids[0];
      setSongYt(sg, pick); render();
    }, function (e) {
      S.ytBusy = null;
      var r = e && e.reason;
      S.ytMsg = r === "quotaExceeded" ? "Se acabaron las búsquedas de YouTube por hoy. Mañana vuelven." : /keyInvalid|badRequest|400|403|forbidden|accessNotConfigured|API_KEY/i.test(r || "") ? "La clave de YouTube no funciona. Revísala en Ajustes." : "No pude buscar el video. Revisa tu conexión.";
      render();
    });
  }
  function vSongEx(song) {
    var E = S.ex;
    if (!E || E.id !== song._id) E = S.ex = { id: song._id, level: (E && E.level) || 2, lines: null, checked: false, ans: {}, sel: [] };
    if (!E.lines) E.lines = buildCloze(song, E.level);
    var q = encodeURIComponent(song.title + " " + (song.artist || ""));
    var h = '<button class="btn-dark" style="align-self:flex-start;min-height:40px;padding:8px 14px" data-act="song-back">← Mis canciones</button>';
    h += "<h1>" + esc(song.title) + '</h1><span class="muted">' + esc(song.artist || "") + "</span>";
    h += '<div class="card"><p class="muted small">Pon la canción y completa las palabras que faltan mientras la escuchas. Si un verso no lo entiendes, tócalo (hasta 4) y pide que te lo expliquen.</p>' +
      '<div class="grid2"><a class="btn btn-dark" href="https://music.youtube.com/search?q=' + q + '" target="_blank" rel="noopener">YouTube Music</a><button class="btn-dark" data-act="song-copy-yt" data-v="' + esc(song.title + " " + (song.artist || "")) + '">' + (S.copyMsg === "yt" ? "Copiado" : "Copiar nombre") + '</button></div>' +
      ytBlock(song) +
      '<div class="grid3">' + [1, 2, 3].map(function (l) { return '<button class="' + (E.level === l ? "btn-primary" : "btn-dark") + '" style="min-height:40px" data-act="song-level" data-k="' + l + '">' + ["", "Fácil", "Medio", "Difícil"][l] + "</button>"; }).join("") + "</div></div>";
    var total = 0, hits = 0, lastSel = E.sel.length ? Math.max.apply(null, E.sel) : -1;
    h += '<div class="card lyrics">';
    E.lines.forEach(function (ln, li) {
      var on = E.sel.indexOf(li) >= 0;
      h += '<div class="lyr' + (on ? " on" : "") + '"><button class="lyr-n" data-act="song-sel" data-k="' + li + '" aria-label="Elegir verso ' + (li + 1) + '">' + (on ? "✓" : li + 1) + '</button><span class="lyr-t">';
      ln.toks.forEach(function (t, ti) {
        if (ln.blanks.indexOf(ti) < 0) { h += esc(t); return; }
        total++;
        var core = wordCore(t), pre = t.slice(0, t.toLowerCase().replace(/[’‘]/g, "'").indexOf(core)), post = t.slice(pre.length + core.length);
        var id = "b" + li + "_" + ti;
        if (E.checked) {
          var got = wordCore(E.ans[id] || ""), ok = got === core || got.replace(/'/g, "") === core.replace(/'/g, "");
          if (ok) hits++;
          h += esc(pre) + (ok ? '<b class="gap-ok">' + esc(t.slice(pre.length, pre.length + core.length)) + "</b>" : (got ? "<s>" + esc(E.ans[id]) + "</s> " : "") + '<b class="gap-miss">' + esc(t.slice(pre.length, pre.length + core.length)) + "</b>") + esc(post);
        } else {
          h += esc(pre) + '<input class="gap" id="' + id + '" data-keep="1" enterkeyhint="next" autocomplete="off" autocapitalize="off" spellcheck="false" size="' + Math.max(3, core.length) + '" aria-label="Palabra que falta">' + esc(post);
        }
      });
      h += "</span></div>";
      if (li === lastSel && S.lyric && (S.lyric.res || S.lyric.busy || S.lyric.err)) h += lyricResult();
    });
    h += "</div>";
    if (E.sel.length) h += '<div class="sticky-act"><button class="btn-soft btn-block" data-act="lyric"' + (S.lyric && S.lyric.busy ? " disabled" : "") + ">" + (S.lyric && S.lyric.busy ? "Explicando…" : "Explicar " + E.sel.length + (E.sel.length === 1 ? " verso" : " versos")) + "</button></div>";
    if (!E.checked) h += total ? '<button class="btn-primary btn-block" data-act="song-check">Revisar (' + total + " palabras)</button>" : "";
    else h += '<div class="note-ok"><strong>' + hits + " de " + total + ' palabras</strong><span>En naranjo, las que se te escaparon. Repite la canción con otras palabras ocultas para seguir entrenando el oído.</span></div><button class="btn-primary btn-block" data-act="song-again">Otra vuelta con otras palabras</button>';
    h += '<button class="btn-dark" style="align-self:center;min-height:40px;padding:8px 14px;font-size:14px" data-act="song-del">Borrar esta canción</button>';
    return h;
  }
  function lyricResult() {
    var L = S.lyric;
    if (L.busy) return '<p class="small muted">Claude está revisando estos versos…</p>';
    if (L.err) return '<p class="small muted">' + esc(L.err) + "</p>";
    var r = L.res, h = '<div class="explain">';
    h += (r.lines || []).map(function (x, i) { return '<div class="mistake"><span style="font-weight:600">' + esc(x.en) + "</span><span>" + esc(x.es) + "</span>" + (x.say ? '<span class="small" style="color:var(--accent-fg)">' + esc(x.say) + "</span>" : "") + (x.en && x.es ? '<button class="btn-dark" style="min-height:34px;padding:4px 10px;font-size:13px;align-self:flex-start" data-act="lyric-save" data-v="' + i + '"' + (S.lyricSaved && S.lyricSaved[x.en] ? " disabled>Guardada en tus tarjetas" : ">Guardar como frase útil") + "</button>" : "") + "</div>"; }).join("");
    if (r.notes && r.notes.length) h += r.notes.map(function (n) { return '<p class="small">' + esc(n) + "</p>"; }).join("");
    return h + '<button class="btn-dark" style="min-height:36px;padding:6px 12px;font-size:14px;align-self:flex-start" data-act="lyric-close">Cerrar</button></div>';
  }
  function explainLyric() {
    var E = S.ex, song = S.songs.filter(function (x) { return x._id === E.id; })[0];
    if (!song || !E.sel.length || !S.sample) return;
    var all = songLines(song.text);
    var en = E.sel.slice().sort(function (a, b) { return a - b; }).map(function (i) { return all[i]; }).join("\n");
    S.lyric = { busy: true }; render();
    var prompt = "Soy chileno, nivel B1 de inglés, y aprendo con canciones. Estos versos son de \"" + song.title + "\" de " + (song.artist || "un artista") + ":\n" + en + "\n" +
      "Trabaja solo con estos versos, sin citar otros versos de la canción.\n" +
      "Responde solo con un objeto JSON con esta forma:\n" +
      '{"lines": [{"en": "el verso", "es": "traducción natural al español de Chile", "say": "cómo suena cantado, con ortografía española y tilde en la sílaba fuerte"}], ' +
      '"notes": ["2 o 3 explicaciones breves en español sobre gramática, expresiones o inglés hablado de estos versos (contracciones, -in\', slang, phrasal verbs)"]}';
    S.sample.json(prompt, { cache: true }).then(function (r) {
      if (!r || !Array.isArray(r.lines)) throw { code: "invalid_json" };
      var clip = function (x, n) { return String(x == null ? "" : x).slice(0, n); };
      S.lyric = { res: { lines: r.lines.slice(0, 6).map(function (x) { return { en: clip(x && x.en, 200), es: clip(x && x.es, 300), say: clip(x && x.say, 200) }; }),
        notes: (Array.isArray(r.notes) ? r.notes : []).slice(0, 4).map(function (n) { return clip(n, 400); }) } };
      render();
    }).catch(function (e) {
      var c = e && e.code;
      S.lyric = { err: c === "no_key" ? "Falta tu API key de Claude: agrégala en Ajustes." : c === "bad_key" ? "La API key no funciona. Revísala en Ajustes." : c === "rate_limited" ? "Claude está ocupado. Espera un minuto y vuelve a intentar." : c === "cancelled" ? "" : "No se pudo explicar. Intenta de nuevo." };
      render();
    });
  }
  function readGaps() { if (!S.ex) return; document.querySelectorAll("input.gap").forEach(function (x) { S.ex.ans[x.id] = x.value; }); }

  // ---------- render ----------
  var LINES = {
    inicio: { n: "Trayecto", c: "#0B8EA8", b: "T", s: "Tu recorrido de hoy" },
    practicar: { n: "Gramática", c: "#E0392B", b: "1", h: "Elige la correcta" },
    oido: { n: "Oído", c: "#F2A900", b: "2", dark: true },
    conversar: { n: "Conversar", c: "#1F6FEB", b: "3" },
    repaso: { n: "Repaso", c: "#7A4BD6", b: "4" },
    progreso: { n: "Progreso", c: "#14995A", b: "5" },
    prueba: { n: "Prueba de nivel", c: "#14995A", b: "5" },
    ajustes: { n: "Ajustes", c: "#14995A", b: "5" },
    canciones: { n: "Canciones", c: "#F2621F", b: "♪" },
    _: {}
  };
  var TABLINE = { inicio: "inicio", practicar: "practicar", oido: "oido", conversar: "conversar", repaso: "repaso", progreso: "progreso" };
  function bandHtml(v, sub, h1, extra) {
    var L = LINES[v], keys = ["practicar", "oido", "conversar", "repaso", "progreso"], here = keys.indexOf(v);
    var nd = v === "inicio" ? TASKS.length + 1 : 5, dots = "";
    for (var i = 0; i < nd; i++) dots += '<i class="' + (v !== "inicio" && i === here ? "here" : "") + '"></i>';
    return '<div class="in"><div class="tag"><span class="badge">' + (v === "inicio" ? '<svg viewBox="8 4 56 58" width="22" height="22" aria-hidden="true"><path d="M12 17a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9v22a9 9 0 0 1-9 9H33l-12 11v-11a9 9 0 0 1-9-9z" fill="#0B8EA8"/><path d="M20 28h32" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="36" cy="28" r="6.5" fill="#0B8EA8" stroke="#F2A900" stroke-width="4"/></svg>' : L.b) + '</span><span>' + (v === "inicio" ? "Línea Trayecto" : "Línea " + L.b + "\u00a0\u00a0·\u00a0\u00a0" + L.n) + (sub ? '<span class="sub">\u00a0\u00a0·\u00a0\u00a0' + esc(sub) + "</span>" : "") + "</span></div>" + (h1 || "") + (extra || "") + '</div><div class="dots">' + dots + "</div>";
  }
  function inicioBand() {
    var d = new Date(), st = S.state, p = st.placement;
    var dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
    var meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    var Lh = st.listen || { words: 0, hits: 0 };
    var pctL = Lh.words ? Math.round(100 * Lh.hits / Lh.words) + "%" : "—";
    return bandHtml("inicio", dias[d.getDay()] + " " + d.getDate() + " de " + meses[d.getMonth()], "<h1>Hola, Benjamín</h1>",
      '<div class="chips"><span><b>' + num(st.streak && st.streak.count) + "</b>" + (((st.streak && st.streak.count) || 0) === 1 ? "día seguido" : "días seguidos") + "</span><span><b>" + esc(p ? p.level : "—") + "</b>nivel</span><span><b>" + pctL + "</b>dictado</span></div>");
  }
  var TRAIN_SVG = '<svg viewBox="0 0 120 40" aria-hidden="true"><path d="M8 6h86c10 0 18 6 22 16l2 6v4H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill="#fff"/><path d="M4 22h114v6H4z" fill="var(--tr,#F2A900)"/><rect x="12" y="11" width="14" height="8" rx="2" fill="#1B2A44"/><rect x="31" y="11" width="14" height="8" rx="2" fill="#1B2A44"/><rect x="50" y="11" width="14" height="8" rx="2" fill="#1B2A44"/><rect x="69" y="11" width="14" height="8" rx="2" fill="#1B2A44"/><path d="M90 11h6c5 0 9 3 11 8H90z" fill="#1B2A44"/><circle cx="22" cy="34" r="4.5" fill="#1B2A44"/><circle cx="38" cy="34" r="4.5" fill="#1B2A44"/><circle cx="84" cy="34" r="4.5" fill="#1B2A44"/><circle cx="100" cy="34" r="4.5" fill="#1B2A44"/><circle cx="113" cy="25" r="2" fill="#F2B21B"/></svg>';
  function trainF() {
    if (!S.state.placement) return 0;
    var dd = day(), f = 0;
    var act = activeTasks();
    act.forEach(function (t) { f += Math.min(1, (dd[t.key] || 0) / GOAL[t.key]); });
    return f / act.length;
  }
  function showArrive() {
    var el = document.getElementById("arrive"); if (!el) return;
    var st = S.state.streak || {};
    var cols = ["#E0392B", "#F2A900", "#1F6FEB", "#7A4BD6", "#14995A", "#FFFFFF"], cf = "";
    for (var i = 0; i < 36; i++) cf += '<i class="cf" style="left:' + ((i * 37) % 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (1.6 + (i % 9) * 0.12).toFixed(2) + 's"></i>';
    el.innerHTML = cf + '<div class="sign">Estación final\u00a0\u00a0·\u00a0\u00a0Día completo</div><div class="track"><span class="st-end"></span><div class="big">' + TRAIN_SVG + '</div></div><h2>Llegaste a destino</h2><p>Hiciste Gramática, Oído, Conversar y Repaso. ' + (st.count > 1 ? "Llevas " + num(st.count) + " días seguidos: no cortes la cadena." : "Mañana sigue el recorrido.") + '</p><button class="btn" data-act="arrive-close">Bajarme del tren</button>';
    el.hidden = false;
  }
  function render() {
    var v = view();
    var focusId = document.activeElement && document.activeElement.id;
    var dictVal = document.getElementById("dict-input"); if (dictVal && S.dict) S.dict.text = dictVal.value;
    var pasteEl = document.getElementById("paste"); var pasteVal = pasteEl ? pasteEl.value : null;
    var kept = {}; document.querySelectorAll("[data-keep]").forEach(function (x) { kept[x.id] = x.value; });
    var ct0 = document.getElementById("card-try"); if (ct0) kept["card-try"] = ct0.value;
    var sumTxt = function (d) { var s0 = d.querySelector("summary"); return s0 && s0.firstChild ? s0.firstChild.textContent.trim() : ""; };
    var openD = (S.openDetails || []).slice(); S.openDetails = null;
    if (S.lastView === v) app.querySelectorAll("details[open]").forEach(function (d) { openD.push(sumTxt(d)); });
    S.lastView = v;
    var html = v === "inicio" ? vInicio() : v === "practicar" ? vPracticar() : v === "oido" ? vOido() : v === "conversar" ? vConversar() : v === "progreso" ? vProgreso() : v === "repaso" ? vRepaso() : v === "canciones" ? vCanciones() : v === "ajustes" ? vAjustes() : vPrueba();
    if (v === "oido") html += listenCard(false) + '<a class="task" href="#canciones" style="border-left:6px solid #F2621F"><b class="num" style="background:#F2621F;color:#fff">♪</b><span><strong>Canciones</strong><small>Completa la letra de canciones de la radio</small></span></a>';
    app.innerHTML = html;
    var L = LINES[v] || LINES.inicio, root = document.documentElement;
    root.style.setProperty("--lc", L.c); root.style.setProperty("--on-lc", L.dark ? "#1A1A1A" : "#FFFFFF");
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", L.c);
    var band = document.getElementById("band");
    if (band) {
      band.className = v;
      if (v === "inicio") {
        var f1 = trainF(), f0 = S.trainF == null ? f1 : S.trainF;
        band.innerHTML = inicioBand();
        var dt = band.querySelector(".dots");
        if (dt) {
          dt.insertAdjacentHTML("beforeend", '<div class="train" style="--f:' + f0 + '">' + TRAIN_SVG + "</div>");
          if (f0 !== f1) { var tr = dt.querySelector(".train"); requestAnimationFrame(function () { requestAnimationFrame(function () { tr.classList.add("go"); tr.style.setProperty("--f", f1); }); }); }
        }
        S.trainF = f1;
      }
      else {
        var eb = app.querySelector(":scope > .eyebrow"), h1 = app.querySelector(":scope > h1");
        var sub = eb ? eb.textContent.split("·").slice(1).join("·").trim() : "";
        if (sub === L.n) sub = "";
        if (eb) eb.remove();
        var h1h = h1 ? h1.outerHTML : "<h1>" + esc(L.h || L.n) + "</h1>"; if (h1) h1.remove();
        band.innerHTML = bandHtml(v, sub, h1h);
      }
    }
    syncPlayer();
    if (S.state.placement && S.loaded.cards && dayPct() >= 100) {
      var ak = "trayecto-arrive-" + today(), seen = false;
      try { seen = localStorage.getItem(ak) === "1"; localStorage.setItem(ak, "1"); } catch (er) { seen = S.arrived === today(); }
      if (!seen && S.arrived !== today()) { S.arrived = today(); showArrive(); }
      S.arrived = today();
    }
    if (openD.length) app.querySelectorAll("details").forEach(function (d) { if (openD.indexOf(sumTxt(d)) >= 0) d.open = true; });
    if (pasteVal) { var pe = document.getElementById("paste"); if (pe) pe.value = pasteVal; }
    Object.keys(kept).forEach(function (id) { var x = document.getElementById(id); if (x && kept[id]) x.value = kept[id]; });
    if (focusId) { var f = document.getElementById(focusId); if (f) f.focus(); }
    document.querySelectorAll("nav.tabs a").forEach(function (a) { var on = a.getAttribute("data-tab") === (v === "prueba" || v === "ajustes" ? "progreso" : v === "canciones" ? "oido" : v); a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  }
  function syncPlayer() {
    var dock = document.getElementById("dock"); if (!dock) return;
    var cur = view() === "canciones" && S.curSong && S.songs.filter(function (x) { return x._id === S.curSong; })[0];
    var want = cur && cur.yt ? cur.yt : "";
    if (dock.getAttribute("data-v") === want) return;
    dock.setAttribute("data-v", want);
    dock.innerHTML = want ? '<div class="player"><iframe src="https://www.youtube.com/embed/' + esc(want) + '?playsinline=1&rel=0" title="Reproductor de la canción" allow="autoplay; encrypted-media" allowfullscreen></iframe></div>' : "";
  }
  var lastView = null;
  window.addEventListener("hashchange", function () { var v = view(); if (v !== lastView) { window.scrollTo(0, 0); lastView = v; } render(); });

  // ---------- acciones ----------
  // En Canciones, Enter (o "Siguiente" del teclado) salta a la próxima palabra que falta.
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains("gap") || (e.key !== "Enter" && e.keyCode !== 13)) return;
    e.preventDefault();
    var all = Array.prototype.slice.call(document.querySelectorAll("input.gap")), i = all.indexOf(t);
    var nx = all.slice(i + 1).filter(function (x) { return !x.disabled && !x.readOnly; })[0];
    if (nx) { nx.focus(); nx.scrollIntoView({ block: "center", behavior: "smooth" }); } else t.blur();
  });
  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "scene-pick") { S.scene = +e.target.value || 0; render(); return; }
    if (e.target && e.target.id === "song-pick") {
      var sx = SONG_LIST[+e.target.value]; if (!sx || !e.target.value) return;
      var t = document.getElementById("song-title"), a = document.getElementById("song-artist");
      if (t) t.value = sx[0]; if (a) a.value = sx[1];
      S.copyMsg = ""; render();
    }
  });
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act"), k = +el.getAttribute("data-k");
    if (act === "test-pick") { S.test.answers.push(k); S.test.i++; render(); window.scrollTo(0, 0); }
    else if (act === "speak-test") { speak(S.test.items[S.test.i].audio, 1.05); }
    else if (act === "retest") { S.test = newTest(); }
    else if (act === "start-practice" || act === "new-round") { S.practice = { items: buildSession(10), i: 0, picked: null, ok: 0 }; render(); window.scrollTo(0, 0); }
    else if (act === "pick") {
      var P = S.practice; if (P.picked !== null) return;
      var it = P.items[P.i]; P.picked = k; var ok = k === it.a; if (ok) P.ok++;
      recent.push(it.p); if (recent.length > 40) recent.shift();
      if (!ok) logMistake({ kind: "g", area: it.area, c: it.c || "", p: it.p, chose: it.o[k], correct: it.o[it.a], why: it.why || "" });
      record(it.area, ok); render();
    }
    else if (act === "next") { S.practice.i++; S.practice.picked = null; render(); window.scrollTo(0, 0); }
    else if (act === "min-check") { checkMinuto(); }
    else if (act === "min-topic") { S.minuto = S.minuto || {}; S.minuto.shift = (S.minuto.shift || 0) + 1; render(); }
    else if (act === "goal-save") {
      var gt = document.getElementById("goal-text").value.trim(), gd = document.getElementById("goal-date").value, gw = document.getElementById("goal-who").value.trim();
      if (!gt || !gd) return;
      S.state.goal = { text: gt.slice(0, 120), date: gd, who: gw.slice(0, 40) }; saveState(); render();
    }
    else if (act === "goal-edit") { delete S.state.goal; saveState(); render(); }
    else if (act === "shadow") { shadow(S.dict.line); }
    else if (act === "speak-dict") { speak(S.dict.line, S.dict.slow ? 0.75 : 1.05); }
    else if (act === "speed") { S.dict.slow = el.getAttribute("data-v") === "1"; render(); }
    else if (act === "check-dict") {
      var D = S.dict; D.text = document.getElementById("dict-input").value;
      if (!D.text.trim()) return;
      if (!D.checked) {
        var res = compare(D.line, D.text);
        var L = S.state.listen || { words: 0, hits: 0 };
        S.state.listen = { words: L.words + res.total, hits: L.hits + res.hits };
        if (res.hits < res.total) logMistake({ kind: "d", area: "listening", p: D.line, chose: D.text.trim().slice(0, 200), correct: D.line, why: (res.total - res.hits) + " de " + res.total + " palabras se te escaparon" });
        if (res.hits / res.total < 0.7) { var r = areaRec("listening"); S.areas.listening = { errors: r.errors + 1, correct: r.correct, lastSeen: Date.now() }; saveArea("listening"); }
        else { var r2 = areaRec("listening"); S.areas.listening = { errors: r2.errors, correct: r2.correct + 1, lastSeen: Date.now() }; saveArea("listening"); }
        day().d++;
        touchStreak(); saveState();
      }
      D.checked = true; render();
    }
    else if (act === "next-dict") { var di = document.getElementById("dict-input"); if (di) di.value = ""; S.dict = { line: pickLine(), slow: S.dict.slow, text: "", checked: false }; render(); window.scrollTo(0, 0); }
    else if (act === "arrive-close") { var ar = document.getElementById("arrive"); if (ar) { ar.hidden = true; ar.innerHTML = ""; } if (view() !== "inicio") location.hash = "#inicio"; }
    else if (act === "scene") { S.scene = k; render(); }
    else if (act === "conv-tab") { S.convTab = el.getAttribute("data-v"); render(); }
    else if (act === "copy") {
      var src = document.getElementById(el.getAttribute("data-src"));
      var label = el.textContent;
      var done = function (msg) { el.textContent = msg; setTimeout(function () { el.textContent = label; }, 1800); };
      try {
        navigator.clipboard.writeText(src.value).then(function () { done("Copiado"); }, function () { src.focus(); src.select(); done("Texto seleccionado: cópialo"); });
      } catch (err) { src.focus(); src.select(); done("Texto seleccionado: cópialo"); }
    }
    else if (act === "go-mono") {
      var mt = document.getElementById("mono-text");
      try { navigator.clipboard.writeText(mt ? mt.value : "").catch(function () {}); } catch (er) {}
      el.textContent = ANDROID ? "Copiado: abre Claude y pégalo" : "Copiado, abriendo Claude…"; setTimeout(function () { render(); }, 3000);
      return;
    }
    else if (act === "tutor-ver-ok") { S.state.tutorVer = TUTOR_VER; saveState(); render(); }
    else if (act === "go-tutor") {
      var stx = sceneText();
      try { navigator.clipboard.writeText(stx).catch(function () {}); } catch (er) {}
      el.textContent = ANDROID ? "Copiado: abre Claude y pégalo" : "Copiado, abriendo Claude…"; setTimeout(function () { render(); }, 3000);
      return;
    }
    else if (act === "tutor-url-save") {
      var tu = (document.getElementById("tutor-url").value || "").trim();
      if (!/^https:\/\/claude\.ai\//.test(tu)) { S.pasteMsg = "Ese enlace no es de claude.ai. Debe empezar con https://claude.ai/"; render(); return; }
      S.state.tutorUrl = tu.slice(0, 300); saveState(); S.pasteMsg = ""; render();
    }
    else if (act === "tutor-url-del") { delete S.state.tutorUrl; saveState(); render(); }
    else if (act === "paste-summary") {
      var fail = function () { S.pasteMsg = "No pude leer lo copiado. Usa \"Pegarlo a mano\"."; render(); };
      try {
        navigator.clipboard.readText().then(function (t) {
          var pa = document.getElementById("paste"); if (pa) pa.value = t || "";
          saveSummary(t || "");
        }, fail);
      } catch (er) { fail(); }
    }
    else if (act === "save-summary") { saveSummary(document.getElementById("paste").value || ""); }
    else if (act === "generate") { generate(); }
    else if (act === "clear-custom") {
      var olds = S.custom.slice(); S.custom = [];
      if (db) olds.forEach(function (c) { if (c._id) db.doc("custom/" + c._id).delete().catch(function () {}); });
      render();
    }
    else if (act === "song-copy-yt") {
      var nm = el.getAttribute("data-v");
      try { navigator.clipboard.writeText(nm).then(function () { S.copyMsg = "yt"; render(); setTimeout(function () { S.copyMsg = ""; render(); }, 2000); }, function () {}); } catch (er) {}
    }
    else if (act === "song-find") {
      var stt = (document.getElementById("song-title").value || "").trim(), sar = (document.getElementById("song-artist").value || "").trim();
      if (!stt) { S.copyMsg = "Escribe el nombre de la canción (o elígela de la lista)."; render(); return; }
      S.lyrBusy = true; S.copyMsg = ""; render();
      findLyrics(stt, sar).then(function (r) {
        S.lyrBusy = false;
        if (!r) { S.copyMsg = "No encontré esa letra. Revisa el nombre y el artista, o búscala en Google."; render(); return; }
        render();
        var te = document.getElementById("song-text"), ti = document.getElementById("song-title"), ar = document.getElementById("song-artist");
        if (te) te.value = r.text; if (ti && r.title) ti.value = r.title; if (ar && r.artist) ar.value = r.artist;
        S.copyMsg = "Encontré la letra de " + r.title + " (" + r.artist + "). Revísala abajo y toca Guardar canción."; 
        var kept = { "song-text": r.text, "song-title": r.title, "song-artist": r.artist };
        render();
        Object.keys(kept).forEach(function (k) { var x = document.getElementById(k); if (x && kept[k]) x.value = kept[k]; });
      }, function () { S.lyrBusy = false; S.copyMsg = "No pude conectarme para buscar la letra. Revisa tu conexión o búscala en Google."; render(); });
    }
    else if (act === "song-copy") {
      var pk = document.getElementById("song-pick"), sx = SONG_LIST[+pk.value];
      if (!pk.value || !sx) { S.copyMsg = "Primero elige una canción de la lista."; render(); return; }
      var qq = sx[0] + " " + sx[1] + " lyrics";
      var fin = function (m) { S.copyMsg = m; render(); };
      try { navigator.clipboard.writeText(qq).then(function () { fin("Copiado: " + qq + ". Pégalo en Google."); }, function () { fin("No pude copiar. Escribe en Google: " + qq); }); }
      catch (er) { fin("No pude copiar. Escribe en Google: " + qq); }
    }
    else if (act === "song-save") {
      var ti = document.getElementById("song-title").value.trim(), ar = document.getElementById("song-artist").value.trim(), tx = document.getElementById("song-text").value.trim();
      if (!ti || songLines(tx).length < 2) { S.songMsg = "Escribe el nombre de la canción y pega la letra completa."; render(); return; }
      var doc = { title: ti.slice(0, 80), artist: ar.slice(0, 80), text: tx.slice(0, 8000), ts: Date.now() };
      ["song-title", "song-artist", "song-text"].forEach(function (id) { document.getElementById(id).value = ""; });
      S.songMsg = "";
      if (db) db.collection("songs").add(doc).then(function (ref) { S.curSong = ref && ref.id; render(); window.scrollTo(0, 0); }).catch(onDbError);
      else { doc._id = "local" + Date.now(); S.songs.unshift(doc); S.curSong = doc._id; render(); }
    }
    else if (act === "song-open") { S.curSong = el.getAttribute("data-v"); S.ex = null; S.lyric = null; render(); window.scrollTo(0, 0); }
    else if (act === "song-back") { S.curSong = null; S.lyric = null; render(); window.scrollTo(0, 0); }
    else if (act === "song-level") { readGaps(); S.ex.level = k; S.ex.lines = null; S.ex.checked = false; S.ex.ans = {}; document.querySelectorAll("input.gap").forEach(function (x) { x.value = ""; }); render(); }
    else if (act === "song-sel") {
      readGaps(); var sel = S.ex.sel, at = sel.indexOf(k);
      if (at >= 0) sel.splice(at, 1); else { if (sel.length >= 4) sel.shift(); sel.push(k); }
      S.lyric = null; render();
    }
    else if (act === "lyric-close") { S.lyric = null; S.ex.sel = []; render(); }
    else if (act === "song-check") { readGaps(); S.ex.checked = true; render(); }
    else if (act === "song-again") { document.querySelectorAll("input.gap").forEach(function (x) { x.value = ""; }); S.ex.lines = null; S.ex.checked = false; S.ex.ans = {}; render(); window.scrollTo(0, 0); }
    else if (act === "song-yt" || act === "song-yt-del") {
      var sid = S.curSong, sg = S.songs.filter(function (x) { return x._id === sid; })[0]; if (!sg) return;
      var vid = "";
      if (act === "song-yt") {
        var raw = (document.getElementById("yt-link").value || "").trim();
        var m = raw.match(/[?&]v=([A-Za-z0-9_-]{11})/) || raw.match(/youtu\.be\/([A-Za-z0-9_-]{11})/) || raw.match(/\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})/);
        if (!m) { S.ytMsg = "No reconocí ese enlace. Debe verse como music.youtube.com/watch?v=…"; render(); return; }
        vid = m[1]; document.getElementById("yt-link").value = "";
      }
      S.ytMsg = ""; setSongYt(sg, vid);
      if (!vid) { S.ytTried = S.ytTried || {}; S.ytTried[sid] = true; }
      render();
    }
    else if (act === "song-yt-next") { ytAuto(S.curSong, true); }
    else if (act === "yt-key-save") {
      var yk = (document.getElementById("yt-key").value || "").trim();
      if (!/^AIza[0-9A-Za-z_-]{30,}$/.test(yk)) { S.ytKeyMsg = "Esa clave no parece de Google. Debe empezar con AIza."; render(); return; }
      S.state.ytKey = yk; saveState(); S.ytKeyMsg = "Guardada. Abre una canción y el video aparece solo."; S.ytTried = {}; render();
    }
    else if (act === "yt-key-del") { delete S.state.ytKey; saveState(); S.ytKeyMsg = ""; render(); }
    else if (act === "song-del") {
      var id = S.curSong; S.songs = S.songs.filter(function (x) { return x._id !== id; }); S.curSong = null; S.ex = null;
      if (db && id.indexOf("local") !== 0) db.doc("songs/" + id).delete().catch(function () {});
      render(); window.scrollTo(0, 0);
    }
    else if (act === "lyric") { explainLyric(); }
    else if (act === "pron") { try { fetchPron(JSON.parse(el.getAttribute("data-v"))); } catch (er) {} }
    else if (act === "mins") { var mv = +el.getAttribute("data-v"); addMinutes(mv); }
    else if (act === "phrase-open") { S.repTab = "tarjetas"; S.guide = null; S.openDetails = ["Agregar una frase útil"]; }
    else if (act === "card-show") { if (S.rev) { var ct = document.getElementById("card-try"); S.rev.tried = ct ? ct.value.trim().slice(0, 300) : ""; S.rev.shown = true; } render(); }
    else if (act === "card-grade") { if (S.rev) gradeCard(S.rev.id, el.getAttribute("data-v") === "1"); }
    else if (act === "card-say") { var cs = S.rev && S.cards[S.rev.id]; if (cs) speak(cs.back); }
    else if (act === "phrase-add") {
      var pes = (document.getElementById("ph-es").value || "").trim(), pen = (document.getElementById("ph-en").value || "").trim();
      if (!pes || !pen) { S.phraseMsg = "Escribe las dos partes: en español y en inglés."; render(); return; }
      var pid = putCard({ kind: "f", front: pes, back: pen });
      document.getElementById("ph-es").value = ""; document.getElementById("ph-en").value = "";
      var pc = pid && S.cards[pid], pd = pc && pc.due;
      S.phraseMsg = !pid ? "Esa frase ya estaba guardada." : !pd ? "Guardada." : pd === addDays(1) ? "Guardada. Te la pregunto mañana." : "Guardada. Te la pregunto el " + +pd.slice(8) + "/" + +pd.slice(5, 7) + ", porque mañana ya tienes 8 nuevas."; render();
    }
    else if (act === "lyric-save") {
      var li = S.lyric && S.lyric.res && (S.lyric.res.lines || [])[+el.getAttribute("data-v")];
      if (li) { putCard({ kind: "f", front: li.es, back: li.en }); S.lyricSaved = S.lyricSaved || {}; S.lyricSaved[li.en] = 1; render(); }
    }
    else if (act === "rep-tab") { S.repTab = el.getAttribute("data-v"); S.guide = null; render(); window.scrollTo(0, 0); }
    else if (act === "open-guide") { S.repTab = "guias"; S.guide = el.getAttribute("data-v"); if (location.hash !== "#repaso") location.hash = "#repaso"; render(); window.scrollTo(0, 0); }
    else if (act === "close-guide") { S.guide = null; render(); window.scrollTo(0, 0); }
    else if (act === "theme") { theme = theme === "dark" ? "light" : "dark"; applyTheme(theme); try { localStorage.setItem("trayecto-theme", theme); } catch (er) {} render(); }
  });

  // ---------- Claude crea ejercicios ----------
  function generate() {
    if (!S.sample || S.genStatus === "busy") return;
    var weak = weakAreas(4).map(function (w) { return w.id + " (" + areaName(w.id) + ")"; });
    if (!weak.length) weak = ["present-perfect (Present perfect)", "prepositions (Preposiciones)"];
    var conv = [];
    S.convs.forEach(function (c) { (c.items || []).forEach(function (it) { if (conv.length < 8 && it.said) conv.push('- dijo "' + it.said + '"' + (it.correct ? ' → "' + it.correct + '"' : "") + (it.rule ? " (" + it.rule + ")" : "")); }); });
    var ids = Object.keys(B.areas).filter(function (id) { return id !== "listening"; });
    var prompt = "Crea 8 ejercicios de gramática inglesa de opción múltiple para un estudiante chileno de nivel " + ((S.state.placement && S.state.placement.level) || "B1") + ".\n" +
      "Enfócate en estas áreas débiles: " + weak.join(", ") + ".\n" +
      (conv.length ? "Errores reales de sus conversaciones (crea ejercicios que los practiquen con frases distintas):\n" + conv.join("\n") + "\n" : "") +
      "Cada ejercicio usa una situación cotidiana o de trabajo. La frase en inglés tiene un hueco marcado con ___. Usa 3 opciones plausibles con una sola correcta y varía la posición de la correcta.\n" +
      "Responde solo con un arreglo JSON de 8 objetos con esta forma exacta:\n" +
      '{"area": uno de ' + JSON.stringify(ids) + ', "c": "contexto breve en español", "p": "frase en inglés con ___", "o": ["opción", "opción", "opción"], "a": índice de la correcta (0, 1 o 2), "why": "explicación de 1 o 2 frases en español"}';
    S.genStatus = "busy"; render();
    S.sample.json(prompt, { cache: false }).then(function (arr) {
      if (!Array.isArray(arr)) throw { code: "invalid_json" };
      var good = arr.filter(function (x) {
        return x && ids.indexOf(x.area) >= 0 && typeof x.p === "string" && x.p.indexOf("___") >= 0 && Array.isArray(x.o) && x.o.length === 3 &&
          x.o.every(function (o) { return typeof o === "string" && o.length < 120; }) && [0, 1, 2].indexOf(x.a) >= 0 && typeof x.why === "string";
      }).map(function (x) { return { area: x.area, c: String(x.c || "").slice(0, 160), p: x.p.slice(0, 200), o: x.o, a: x.a, why: x.why.slice(0, 400), ts: Date.now() }; });
      good.forEach(function (x) { S.custom.push(x); if (db) db.collection("custom").add(x).catch(onDbError); });
      S.genStatus = good.length ? "Listo: " + good.length + " ejercicios nuevos entran en tu próxima ronda." : "Claude no devolvió ejercicios válidos. Intenta de nuevo.";
      if (good.length) S.practice = null;
      render();
    }).catch(function (e) {
      var c = e && e.code;
      S.genStatus = c === "no_key" ? "Falta tu API key de Claude: agrégala en Ajustes." : c === "bad_key" ? "La API key no funciona. Revísala en Ajustes." :
        c === "rate_limited" ? "Claude está ocupado. Espera un minuto antes de intentar de nuevo." :
        c === "cancelled" ? "" : "No se pudieron crear los ejercicios. Intenta de nuevo más tarde.";
      render();
    });
  }

  // ---------- conexión con la base de datos ----------
  render();
  lastView = view();
  if (window.claude && window.claude.use) {
    window.claude.use("sample").then(function (s) { S.sample = s || null; render(); }).catch(function () {});
    window.claude.use("db").then(function (d) {
      if (!d) { S.dbStatus = "off"; render(); return; }
      db = d; S.dbStatus = "on";
      db.doc("app/state").onSnapshot(function (snap) {
        if (snap.exists) { var v = snap.data(); S.state = JSON.parse(JSON.stringify(v)); if (!S.state.listen) S.state.listen = { words: 0, hits: 0 }; if (!S.state.streak) S.state.streak = { count: 0, last: null }; }
        render();
      }, function () {});
      db.collection("areas").onSnapshot(function (q) { var a = {}; q.docs.forEach(function (d) { a[d.id] = d.data(); }); S.areas = JSON.parse(JSON.stringify(a)); render(); }, function () {});
      db.collection("convs").orderBy("ts", "desc").limit(40).onSnapshot(META, function (q) { S.convs = q.docs.map(function (d) { return d.data(); }); S.loaded.convs = true; if (!fromCache(q)) S.synced.convs = true; syncCards(); render(); }, function () {});
      db.collection("pron").limit(500).onSnapshot(function (q) { q.docs.forEach(function (d) { var x = d.data(); try { if (x.t && x.w) S.pron[x.t] = JSON.parse(x.w); } catch (er) {} }); render(); }, function () {});
      db.collection("songs").orderBy("ts", "desc").limit(50).onSnapshot(function (q) { S.songs = q.docs.map(function (d) { var x = JSON.parse(JSON.stringify(d.data())); x._id = d.id; return x; }); render(); }, function () {});
      db.collection("mistakes").orderBy("ts", "desc").limit(150).onSnapshot(META, function (q) { S.mistakes = q.docs.map(function (d) { return JSON.parse(JSON.stringify(d.data())); }); S.loaded.mistakes = true; if (!fromCache(q)) S.synced.mistakes = true; syncCards(); render(); }, function () {});
      db.collection("cards").limit(2000).onSnapshot(META, function (q) { var m = {}; q.docs.forEach(function (d) { m[d.id] = JSON.parse(JSON.stringify(d.data())); }); S.cards = m; S.loaded.cards = true; if (!fromCache(q)) S.synced.cards = true; syncCards(); render(); }, function () {});
      db.collection("custom").limit(400).onSnapshot(function (q) { S.custom = q.docs.map(function (d) { var x = JSON.parse(JSON.stringify(d.data())); x._id = d.id; return x; }); render(); }, function () {});
    });
  } else { S.dbStatus = "off"; render(); }
})();
