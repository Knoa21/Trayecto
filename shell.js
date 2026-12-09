// Capa que conecta Trayecto con Firebase (progreso) y con la API de Claude (explicaciones).
// Expone window.claude.use("db") y window.claude.use("sample") con la misma forma que usaba la versión de claude.ai,
// así el resto de la app no cambia.
(function () {
  "use strict";
  // Versión de la app: súbela en cada publicación (1.1 → 1.2 para cambios pequeños, 2.0 para cambios grandes).
  var APP_VERSION = "1.7";
  var CFG = window.TRAYECTO_FIREBASE || null;
  var KEY_STORE = "trayecto-api-key", MODEL_STORE = "trayecto-model";
  var MODELS = [
    { id: "claude-opus-5-5", name: "Claude Opus 5.5 (mejor calidad)" },
    { id: "claude-haiku-5-5", name: "Claude Haiku 5.5 (mucho más barato)" }
  ];
  function lsGet(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rerender() { window.dispatchEvent(new HashChangeEvent("hashchange")); }

  // ---------- Firebase ----------
  var fs = null, auth = null, user = null, dbResolve, dbPromise = new Promise(function (r) { dbResolve = r; });
  var gate = document.getElementById("gate");
  function showGate(msg) {
    if (!gate) return;
    gate.hidden = false;
    gate.innerHTML = '<div class="gate-in"><svg class="gate-logo" viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" rx="17" fill="#0B8EA8"/><path d="M12 17a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9v22a9 9 0 0 1-9 9H33l-12 11v-11a9 9 0 0 1-9-9z" fill="#fff"/><path d="M20 28h32" stroke="#0B8EA8" stroke-width="6" stroke-linecap="round"/><circle cx="20" cy="28" r="4" fill="#fff" stroke="#0B8EA8" stroke-width="3"/><circle cx="52" cy="28" r="4" fill="#fff" stroke="#0B8EA8" stroke-width="3"/><circle cx="36" cy="28" r="6.5" fill="#fff" stroke="#F2A900" stroke-width="4"/></svg><h1>Trayecto</h1><p class="muted">Tu inglés, estación por estación.</p>' +
      (CFG ? '<button class="btn-primary btn-block" id="gate-login">Entrar con Google</button>' : '<p class="note-warn">Falta configurar Firebase (config.js).</p>') +
      (msg ? '<p class="small muted">' + esc(msg) + "</p>" : "") + "</div>";
    var b = document.getElementById("gate-login");
    if (b) b.onclick = login;
  }
  function login() {
    var p = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(p).catch(function (e) {
      if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment" || e.code === "auth/cancelled-popup-request")) return auth.signInWithRedirect(p);
      showGate("No se pudo entrar: " + ((e && e.message) || e));
    });
  }
  function scoped(u) {
    var base = "users/" + u.uid + "/";
    return {
      doc: function (p) { return fs.doc(base + p); },
      collection: function (p) { return fs.collection(base + p); },
      batch: function () { return fs.batch(); }
    };
  }
  if (CFG && window.firebase) {
    firebase.initializeApp(CFG);
    auth = firebase.auth();
    fs = firebase.firestore();
    try { fs.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
    auth.getRedirectResult().catch(function (e) { showGate("No se pudo entrar: " + ((e && e.message) || e)); });
    auth.onAuthStateChanged(function (u) {
      if (u) {
        user = u; if (gate) gate.hidden = true;
        dbResolve(scoped(u));
        rerender();
      } else { user = null; showGate(""); }
    });
  } else { showGate(""); dbResolve(null); }

  // ---------- Claude (API) ----------
  // Llama directo a la API de Claude con fetch (sin cargar librerías de terceros que podrían leer la key).
  function callClaude(body) {
    var key = lsGet(KEY_STORE);
    if (!key) return Promise.reject({ code: "no_key" });
    return fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok) throw { status: res.status, message: (j && j.error && j.error.message) || ("HTTP " + res.status) };
        return j;
      });
    });
  }
  function parseJson(text) {
    var t = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    try { return JSON.parse(t); } catch (e) {}
    var a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw { code: "invalid_json" };
  }
  var cache = {};
  var sample = {
    json: function (prompt, opts) {
      var useCache = opts && opts.cache;
      if (useCache && cache[prompt]) return Promise.resolve(JSON.parse(cache[prompt]));
      return Promise.resolve().then(function () {
        return callClaude({
          model: lsGet(MODEL_STORE) || MODELS[0].id,
          max_tokens: 16000,
          output_config: { effort: "low" },
          system: "Eres el motor de una app personal para aprender inglés. Responde solo con JSON válido, sin texto antes ni después y sin bloques de código.",
          messages: [{ role: "user", content: prompt }]
        });
      }).then(function (r) {
        if (r.stop_reason === "refusal") throw { code: "refusal" };
        var text = (r.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
        var out = parseJson(text);
        if (useCache) cache[prompt] = JSON.stringify(out);
        return out;
      }).catch(function (e) {
        if (e && e.code) throw e;
        var st = e && e.status;
        throw { code: st === 429 ? "rate_limited" : st === 401 ? "bad_key" : "error", message: e && e.message };
      });
    }
  };

  window.TRAYECTO_VERSION = APP_VERSION;
  window.claude = {
    use: function (name) {
      if (name === "db") return dbPromise;
      if (name === "sample") return Promise.resolve(sample);
      return Promise.resolve(null);
    }
  };

  // ---------- Ajustes (se muestran en Progreso) ----------
  var msg = "";
  window.shellSettingsHtml = function () {
    var key = lsGet(KEY_STORE), model = lsGet(MODEL_STORE) || MODELS[0].id;
    return '<div class="card"><h3>Ajustes de la app</h3>' +
      (user ? '<p class="small muted">Conectado como ' + esc(user.email || user.displayName || "") + "</p>" : "") +
      '<label for="api-key">API key de Claude</label>' +
      (key ? '<p class="small">Guardada en este celular (termina en …' + esc(key.slice(-4)) + ')</p><button class="btn-dark" data-act="key-del">Borrar API key</button>'
        : '<input id="api-key" type="password" autocomplete="off" placeholder="sk-ant-…"><button class="btn-primary btn-block" data-act="key-save">Guardar API key</button><p class="small muted">Queda solo en este celular. Se usa para explicaciones, pronunciación, ejercicios nuevos y revisar tu minuto.</p>') +
      '<label for="api-model">Modelo</label><select id="api-model" data-act-change="model">' + MODELS.map(function (m) { return '<option value="' + m.id + '"' + (m.id === model ? " selected" : "") + ">" + esc(m.name) + "</option>"; }).join("") + "</select>" +
      '<label for="imp-file">Traspasar progreso desde la versión anterior</label><input id="imp-file" type="file" accept="application/json,.json"><button class="btn-soft btn-block" data-act="import">Importar progreso</button>' +
      (msg ? '<p class="small muted">' + esc(msg) + "</p>" : "") +
      (user ? '<button class="btn-dark" data-act="logout">Cerrar sesión</button>' : "") +
      '<p class="small muted" style="text-align:center;margin-top:12px">Trayecto versión ' + APP_VERSION + "</p></div>";
  };
  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "api-model") { lsSet(MODEL_STORE, e.target.value); msg = "Modelo cambiado."; rerender(); }
  });
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]"); if (!el) return;
    var act = el.getAttribute("data-act");
    if (act === "key-save") {
      var v = (document.getElementById("api-key").value || "").trim();
      if (!/^sk-ant-/.test(v)) { msg = "Esa no parece una API key de Claude (empieza con sk-ant-)."; rerender(); return; }
      lsSet(KEY_STORE, v); msg = "API key guardada."; rerender();
    } else if (act === "key-del") { lsSet(KEY_STORE, ""); msg = "API key borrada."; rerender(); }
    else if (act === "logout") { if (auth) auth.signOut().then(function () { location.reload(); }); }
    else if (act === "import") { importFile(); }
  });
  function importFile() {
    var inp = document.getElementById("imp-file"), f = inp && inp.files && inp.files[0];
    if (!f) { msg = "Primero elige el archivo trayecto-progreso.json."; rerender(); return; }
    if (!user) { msg = "Primero entra con Google."; rerender(); return; }
    var r = new FileReader();
    r.onload = function () {
      var data; try { data = JSON.parse(r.result); } catch (e) { msg = "El archivo no es válido."; rerender(); return; }
      if (!data || !data.docs) { msg = "Ese no es un archivo de progreso de Trayecto."; rerender(); return; }
      dbPromise.then(function (db) {
        var paths = Object.keys(data.docs).filter(function (p) {
          var d = data.docs[p];
          return /^[a-z]+\/[A-Za-z0-9_-]+$/.test(p) && d && typeof d === "object" && !Array.isArray(d);
        });
        var chunks = [];
        for (var i = 0; i < paths.length; i += 400) chunks.push(paths.slice(i, i + 400));
        return chunks.reduce(function (pr, ch) {
          return pr.then(function () { var b = db.batch(); ch.forEach(function (p) { b.set(db.doc(p), data.docs[p]); }); return b.commit(); });
        }, Promise.resolve()).then(function () { msg = "Listo: traspasé " + paths.length + " registros. Tu progreso ya está aquí."; rerender(); });
      }).catch(function (e) { msg = "No se pudo importar: " + ((e && e.message) || e); rerender(); });
    };
    r.readAsText(f);
  }

  // ---------- App instalable ----------
  if ("serviceWorker" in navigator) { window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); }); }
})();
