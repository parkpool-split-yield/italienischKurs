/* Il mio quaderno – App-Logik. Alle Daten bleiben im Browser (localStorage). */
{
const TOTAL = 112;
const DN = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const DL = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- Speicher ----------
const KEY = "quaderno-v1";
const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parseDate = s => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const nextMonday = () => { const d = today(); d.setDate(d.getDate() + (8 - d.getDay()) % 7); return d; };
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  return Object.assign({ start: iso(nextMonday()), scores: {}, done: {}, errors: [], trainer: { t: ["pres"], set: "alle" } }, s || {});
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

// ---------- Kurslogik ----------
const dayToday = () => Math.max(0, Math.min(TOTAL, Math.round((today() - parseDate(S.start)) / 864e5) + 1));
function info(n) {
  if (n < 1) return { n, kind: "Einstiegstest", title: "Wo stehst du im Präsens?", week: "Vor dem Kursbeginn" };
  const w = Math.ceil(n / 7), d = (n - 1) % 7, W = COURSE[w - 1];
  const base = { n, w, d, week: "Woche " + w + ": " + W.t };
  if (d < 5) return Object.assign(base, { kind: W.d[d].mix && !W.d[d].r ? "Wiederholung" : "Lektion", title: W.d[d].t, lesson: W.d[d] });
  if (d === 5) return Object.assign(base, { kind: w === 8 ? "Halbzeit-Test" : w === 16 ? "Abschlusstest" : "Wochentest",
    title: w === 8 ? "Grosser Test: Wochen 1 bis 8" : w === 16 ? "Grosser Test: der ganze Kurs" : "Test: " + W.t });
  return Object.assign(base, { kind: "Wiederholung", title: "Fehler und Wochenrückblick: " + W.t });
}

// ---------- Übungen ----------
// Itemformen: {k:"q", w, d, i} Satzübung · {k:"dr", v, t, p} Konjugation
function qItemsOf(w, d) { const l = COURSE[w - 1].d[d]; return (l.q || []).map((_, i) => ({ k: "q", w, d, i })); }
function drillItem(dr) {
  const t = pick(dr.t), v = pick(dr.v), forms = IT.conj(v, t);
  let ps = (dr.p || [0, 1, 2, 3, 4, 5]).filter(p => forms[p]);
  if (t === "ger") ps = [0];
  return { k: "dr", v, t, p: pick(ps) };
}
function lessonPool(w, d) {
  const l = COURSE[w - 1].d[d]; const q = qItemsOf(w, d), drs = l.dr ? [l.dr] : [];
  (l.mix || []).forEach(([w2, d2]) => { q.push(...qItemsOf(w2, d2)); const l2 = COURSE[w2 - 1].d[d2]; if (l2.dr) drs.push(l2.dr); });
  return { q, drs };
}
function buildSet(pool, size, qShare) {
  const q = shuffle(pool.q).slice(0, Math.min(pool.q.length, pool.drs.length ? Math.round(size * qShare) : size));
  const out = q.slice();
  let guard = 0;
  while (out.length < size && pool.drs.length && guard++ < 200) {
    const it = drillItem(pick(pool.drs));
    if (!out.some(o => o.k === "dr" && o.v === it.v && o.t === it.t && o.p === it.p)) out.push(it);
  }
  return shuffle(out);
}
function setForDay(n) {
  const I = info(n);
  if (n < 1) return buildSet({ q: [1, 2, 3, 4].flatMap(d => qItemsOf(1, d)), drs: [COURSE[0].d[0].dr, COURSE[0].d[2].dr] }, 10, .6);
  if (I.d < 5) {
    const l = I.lesson, pool = lessonPool(I.w, I.d);
    if (l.mix) return buildSet(pool, 12, .6);
    return buildSet(pool, Math.max(8, Math.min(pool.q.length + 3, 10)), pool.q.length / (pool.q.length + 3));
  }
  const weeks = I.d === 5 && I.w === 8 ? [1, 2, 3, 4, 5, 6, 7, 8] : I.d === 5 && I.w === 16 ? COURSE.map((_, i) => i + 1) : [I.w];
  const pool = { q: [], drs: [] };
  weeks.forEach(w => [0, 1, 2, 3, 4].forEach(d => { const p = lessonPool(w, d); pool.q.push(...p.q); pool.drs.push(...p.drs); }));
  pool.q = pool.q.filter((x, i, a) => a.findIndex(y => y.w === x.w && y.d === x.d && y.i === x.i) === i);
  if (I.d === 5) return buildSet(pool, I.w === 8 ? 25 : I.w === 16 ? 30 : 15, .6);
  const errs = shuffle(S.errors).slice(0, 6);
  return errs.concat(buildSet(pool, 12 - errs.length, .6));
}
function render_item(it) {
  if (it.k === "q") {
    const x = COURSE[it.w - 1].d[it.d].q[it.i];
    if (Array.isArray(x)) return { type: "text", q: x[0], ans: x[1].split("|"), hint: x[2] || "" };
    return { type: "mc", q: x.q, o: x.o, a: x.a, hint: x.h || "" };
  }
  const forms = IT.conj(it.v, it.t)[it.p], tl = IT.TENSES[it.t];
  const who = it.t === "ger" ? "" : it.t === "imp" ? IT.PERS_IMP[it.p] : IT.PERS[it.p];
  return { type: "text", drill: true, q: (who ? "(" + who + ") " : "") + "<b>" + it.v + "</b>", tag: tl, ans: forms, hint: "" };
}
const norm = s => s.toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, " ").trim().replace(/[.!?,;]+$/, "");
const plain = s => norm(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/'$/, "");
function grade(input, ans) {
  const v = norm(input), A = ans.map(norm);
  if (!v) return null;
  if (A.includes(v) || A.some(a => a.endsWith("'") && a.slice(0, -1) === v)) return "ok";
  if (A.some(a => plain(a) === plain(v))) return "accent";
  return "no";
}
const sameItem = (a, b) => a.k === b.k && (a.k === "q" ? a.w === b.w && a.d === b.d && a.i === b.i : a.v === b.v && a.t === b.t && a.p === b.p);
function logResult(it, ok) {
  const i = S.errors.findIndex(e => sameItem(e, it));
  if (ok && i >= 0) S.errors.splice(i, 1);
  if (!ok && i < 0) S.errors.push(it);
  if (S.errors.length > 200) S.errors.shift();
  save();
}

const ACC = `<div class="accents" aria-label="Sonderzeichen">${["à", "è", "é", "ì", "ò", "ù", "'"].map(c => `<button type="button" data-c="${c}">${c}</button>`).join("")}</div>`;
// Quiz-Komponente: rendert alle Aufgaben, prüft einzeln, meldet das Ergebnis
function quiz(el, items, onDone) {
  const R = items.map(render_item), res = new Array(items.length).fill(null);
  el.innerHTML = `<ol class="quiz">${R.map((r, i) => `<li class="qa" id="qa${i}">
    <div class="qq">${r.tag ? `<span class="tag">${esc(r.tag)}</span>` : ""}${r.drill ? r.q : esc(r.q).replace(/___/g, '<span class="blank">___</span>')}</div>
    ${r.type === "mc" ? `<div class="opts">${r.o.map((o, j) => `<button class="opt" data-i="${i}" data-j="${j}">${esc(o)}</button>`).join("")}</div>`
      : `<form class="row" data-i="${i}"><input class="ans" id="in${i}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Antwort ${i + 1}" placeholder="Antwort"><button class="main">Prüfen</button></form>${ACC}`}
    <p class="fb" id="fb${i}" aria-live="polite"></p></li>`).join("")}</ol>
    <div class="result" id="result" hidden></div>`;
  const finish = (i, state, given) => {
    if (res[i] !== null) return;
    const r = R[i], ok = state === "ok";
    res[i] = ok;
    logResult(items[i], ok);
    const right = r.type === "mc" ? r.o[r.a] : r.ans[0];
    const li = $("#qa" + i); li.classList.add(ok ? "good" : "bad");
    li.querySelectorAll("input,button").forEach(b => b.disabled = true);
    $("#fb" + i).innerHTML = ok ? "✓ Richtig" + (r.ans && r.ans.length > 1 && !r.drill ? ` <span class="mute">(auch: ${esc(r.ans.slice(1).join(", "))})</span>` : "")
      : (state === "accent" ? "Fast – achte auf den Akzent. " : "✗ ") + "Richtig: <b>" + esc(right) + "</b>" + (r.hint ? ` <span class="mute">· ${esc(r.hint)}</span>` : "");
    const nxt = $("#in" + (i + 1)); if (nxt && !nxt.disabled) nxt.focus({ preventScroll: false });
    if (res.every(x => x !== null)) {
      const n = res.filter(Boolean).length, pct = Math.round(n / res.length * 100);
      const box = $("#result"); box.hidden = false;
      box.innerHTML = `<p class="big">${n} / ${res.length}</p><p>${pct >= 80 ? "Bravissimo! Das sitzt." : pct >= 60 ? "Gut – schau dir die Fehler noch einmal an." : "Das Thema braucht noch Übung. Lies die Regel nochmal und versuch es erneut."}</p>
        <p class="mute">Falsche Antworten landen automatisch im Fehlerheft.</p><div class="row"><button class="main" id="again">Neue Aufgaben</button><a class="btn" href="#fehler">Zum Fehlerheft</a></div>`;
      $("#again").onclick = () => onDone(pct, true);
      onDone(pct, false);
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };
  el.querySelectorAll("form").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault(); const i = +f.dataset.i, inp = $("#in" + i), g = grade(inp.value, R[i].ans);
    if (g) finish(i, g, inp.value); else inp.focus();
  }));
  el.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.i, j = +b.dataset.j; b.classList.add("picked"); finish(i, j === R[i].a ? "ok" : "no");
  }));
  el.querySelectorAll(".accents button").forEach(b => b.addEventListener("click", () => {
    const inp = b.closest(".qa").querySelector(".ans"); if (!inp || inp.disabled) return;
    const s = inp.selectionStart ?? inp.value.length, e2 = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + b.dataset.c + inp.value.slice(e2); inp.focus(); inp.setSelectionRange(s + 1, s + 1);
  }));
}

// ---------- Bausteine ----------
function table(v, t) {
  const P = t === "imp" ? IT.PERS_IMP : IT.PERS;
  const rows = [0, 1, 2, 3, 4, 5].filter(i => P[i] && IT.conj(v, t)[i]).map(i => `<tr><th>${P[i]}</th><td>${esc(IT.display(v, t, i))}</td></tr>`).join("");
  return `<div class="ctab"><p class="ct"><b>${esc(v)}</b> · ${esc(IT.TENSES[t])}</p><table>${rows || "<tr><td>–</td></tr>"}</table></div>`;
}
function claudePrompt(I) {
  const topic = I.lesson ? I.lesson.t : I.title;
  return `Du bist mein Italienisch-Grammatiklehrer. Ich bin deutschsprachig und lerne gerade (Tag ${I.n} meines Kurses, ${I.week}): „${topic}“.
Gib mir bitte:
1. eine kurze Erklärung auf Deutsch mit 3 neuen Beispielsätzen,
2. 2 Übersetzungen Deutsch → Italienisch und 1 kurzen Schreibauftrag (3–4 Sätze) zu diesem Thema.
Zeig keine Lösungen, bevor ich geantwortet habe. Danach korrigierst du jede Antwort mit ✅/❌ und erklärst Fehler in einem Satz.`;
}
async function copyText(text, btn) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = "Kopiert ✓"; }
  catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); btn.textContent = "Kopiert ✓"; } catch (e2) { btn.textContent = "Kopieren nicht möglich"; } ta.remove(); }
  setTimeout(() => btn.textContent = old, 2200);
}
const doneCount = () => Object.keys(S.done).filter(k => S.done[k]).length;

// ---------- Ansichten ----------
const V = {};
V.heute = () => {
  const n = dayToday(), I = info(n);
  const pct = Math.round(doneCount() / TOTAL * 100);
  return `<div class="hero">
    <div><p class="hand">${n < 1 ? "Tag 0 · vor dem Start" : "Tag " + n + " von " + TOTAL + " · " + DL[I.d]}</p>
      <h2 class="title">${esc(I.title)}</h2><span class="kind">${esc(I.kind)}</span><p class="mute">${esc(I.week)}</p>
      <div class="row gap"><a class="btn main" href="#tag-${n}">${S.done[n] ? "Nochmal üben" : "Jetzt starten"}</a><a class="btn" href="#trainer">Verbtrainer</a></div></div>
    <div class="stats">
      <div class="stat"><p class="num">${pct}%</p><p>Kurs geschafft</p><div class="bar"><div style="width:${pct}%"></div></div></div>
      <div class="stat"><p class="num">${doneCount()}</p><p>Tage erledigt</p></div>
      <div class="stat"><p class="num">${S.errors.length}</p><p>Fehler im Heft</p>${S.errors.length ? '<a href="#fehler">üben →</a>' : ""}</div>
    </div></div>
    <h3 class="sub">Diese Woche</h3>${n >= 1 ? weekCard(I.w, n) : weekCard(1, 0)}
    <h3 class="sub">So funktioniert's</h3>
    <ol class="steps"><li><b>Regel lesen</b>Jede Lektion erklärt eine Zeitform mit Tabellen, Ausnahmen und Beispielen.</li>
    <li><b>Üben</b>8–12 Aufgaben, sofort korrigiert. Samstags gibt es einen Test, sonntags eine Wiederholung.</li>
    <li><b>Fehler wiederholen</b>Jeder Fehler landet im Fehlerheft, bis du ihn richtig hast.</li></ol>`;
};
function weekCard(w, cur) {
  const W = COURSE[w - 1];
  return `<div class="wk"><h3><span>${w}</span>${esc(W.t)}</h3><ul>${[0, 1, 2, 3, 4, 5, 6].map(j => {
    const n = (w - 1) * 7 + j + 1, I = info(n), sc = S.scores[n];
    return `<li><a href="#tag-${n}" class="${n === cur ? "cur" : ""}"><span class="d">${DN[j]}</span><span>${esc(j < 5 ? I.title : I.kind)}</span><span class="t">${S.done[n] ? "✓" : ""}${sc != null ? " " + sc + "%" : ""}</span></a></li>`;
  }).join("")}</ul></div>`;
}
V.plan = () => {
  const n = dayToday();
  return `<h2 class="title">Der Lehrplan</h2><p class="mute">${doneCount()} von ${TOTAL} Tagen erledigt · Kursbeginn ${parseDate(S.start).toLocaleDateString("de-CH")}</p>
    <div class="bar wide"><div style="width:${doneCount() / TOTAL * 100}%"></div></div>
    <p><a href="#tag-0">Einstiegstest (Tag 0)</a></p>
    <div class="weeks">${COURSE.map((_, i) => weekCard(i + 1, n)).join("")}</div>
    <h3 class="sub" id="einstellungen">Einstellungen</h3>
    <div class="settings">
      <label>Kursbeginn (am besten ein Montag) <input type="date" id="start" value="${S.start}"></label>
      <div class="row gap"><button id="exp">Fortschritt kopieren</button><button id="imp">Fortschritt einfügen</button><button id="reset" class="warn">Alles zurücksetzen</button></div>
      <textarea id="io" rows="3" placeholder="Hier den kopierten Fortschritt einfügen und nochmal auf „Fortschritt einfügen“ tippen." hidden></textarea>
      <p class="mute" id="msg" aria-live="polite">Dein Fortschritt wird nur in diesem Browser gespeichert. Mit „kopieren“ und „einfügen“ nimmst du ihn auf ein anderes Gerät mit.</p>
    </div>`;
};
V.plan.after = () => {
  $("#start").onchange = e => { if (e.target.value) { S.start = e.target.value; save(); route(); } };
  $("#exp").onclick = e => copyText(JSON.stringify(S), e.target);
  $("#imp").onclick = () => {
    const ta = $("#io");
    if (ta.hidden) { ta.hidden = false; ta.focus(); return; }
    try { const d = JSON.parse(ta.value); if (!d.start) throw 0; S = Object.assign(load(), d); save(); route(); } catch (e) { $("#msg").textContent = "Das sieht nicht nach einem gültigen Fortschritt aus."; }
  };
  let armed = false;
  $("#reset").onclick = e => {
    if (!armed) { armed = true; e.target.textContent = "Wirklich? Nochmal tippen"; setTimeout(() => { armed = false; e.target.textContent = "Alles zurücksetzen"; }, 4000); return; }
    S = { start: iso(nextMonday()), scores: {}, done: {}, errors: [], trainer: S.trainer }; save(); route();
  };
};
V.tag = n => {
  n = Math.max(0, Math.min(TOTAL, n)); const I = info(n), l = I.lesson;
  let theory = "";
  if (l && l.r) theory = `<section class="theory"><h3>📘 Regel</h3><div class="rule">${l.r}</div>
      ${l.tb ? `<div class="tabs">${l.tb.map(([v, t]) => table(v, t)).join("")}</div>` : ""}
      ${l.x ? `<h3>⚠️ Ausnahmen und Fallen</h3><ul class="x">${l.x.map(x => `<li>${x}</li>`).join("")}</ul>` : ""}
      ${l.e ? `<h3>💬 Beispiele</h3><ul class="ex">${l.e.map(([it, de]) => `<li><i>${esc(it)}</i><br><span class="mute">${esc(de)}</span></li>`).join("")}</ul>` : ""}</section>`;
  else if (l && l.mix) theory = `<section class="theory"><p>Heute wiederholst du gemischt: ${[...new Set(l.mix.map(([w, d]) => COURSE[w - 1].d[d].t))].map(esc).join(" · ")}. Bei Unsicherheit öffne die Lektion im <a href="#plan">Lehrplan</a>.</p></section>`;
  else if (n < 1) theory = `<section class="theory"><p>Bevor es losgeht: 10 Aufgaben zum Präsens. Keine Sorge, wenn nicht alles klappt – genau dafür ist der Kurs da.</p></section>`;
  else if (I.d === 5) theory = `<section class="theory"><p>Ohne Regeln, ohne Hinweise: Zeig, was du diese ${I.w === 8 || I.w === 16 ? "Wochen" : "Woche"} gelernt hast. Ziel: <b>80 %</b>.</p></section>`;
  else theory = `<section class="theory"><p>Zuerst kommen bis zu 6 Aufgaben aus deinem Fehlerheft, dann gemischte Aufgaben der Woche. Zum Schluss kannst du mit Claude einen kurzen Text schreiben und korrigieren lassen.</p></section>`;
  return `<div class="lhead"><p class="hand">${n < 1 ? "Tag 0" : "Tag " + n + " · " + DL[I.d]}</p><h2 class="title">${esc(I.title)}</h2>
      <p><span class="kind">${esc(I.kind)}</span> <span class="mute">${esc(I.week)}</span></p>
      <div class="row gap"><a class="btn" href="#tag-${Math.max(0, n - 1)}" aria-label="Vorheriger Tag">← Zurück</a><a class="btn" href="#tag-${Math.min(TOTAL, n + 1)}" aria-label="Nächster Tag">Weiter →</a></div></div>
    ${theory}
    <section><h3>✍️ Übungen</h3><div id="quiz"></div></section>
    ${n >= 1 ? `<section class="claude"><h3>Mit Claude vertiefen</h3><p class="mute">Für freies Schreiben und Übersetzen: Text kopieren und auf <a href="https://claude.ai/new">claude.ai</a> einfügen.</p><button id="cp">Text für Claude kopieren</button></section>` : ""}`;
};
V.tag.after = n => {
  n = Math.max(0, Math.min(TOTAL, n));
  const run = () => quiz($("#quiz"), setForDay(n), (pct, again) => {
    if (again) { run(); $("#quiz").scrollIntoView({ behavior: "smooth" }); return; }
    S.scores[n] = Math.max(S.scores[n] || 0, pct); S.done[n] = true; save();
  });
  run();
  const b = $("#cp"); if (b) b.onclick = () => copyText(claudePrompt(info(n)), b);
};
V.trainer = () => {
  const T = ["pres", "pp", "impf", "trap", "fut", "futant", "cond", "condp", "imp", "cp", "cpp", "ci", "ct", "pr", "ger"];
  return `<h2 class="title">Verbtrainer</h2><p class="mute">Endlos üben: Wähle Zeitformen und Verben. Jeder Fehler kommt ins Fehlerheft.</p>
    <div class="card trainer" id="tcard"></div><p class="mute" id="tstat"></p>
    <h3 class="sub">Was willst du üben?</h3>
    <div class="row"><label>Verben <select id="vset"><option value="alle">alle</option><option value="reg">nur regelmässige</option><option value="irr">nur unregelmässige</option></select></label></div>
    <div class="chips" id="tchips">${T.map(t => `<label class="chip"><input type="checkbox" value="${t}" ${S.trainer.t.includes(t) ? "checked" : ""}> ${IT.TENSES[t]}</label>`).join("")}</div>`;
};
V.trainer.after = () => {
  $("#vset").value = S.trainer.set;
  let right = 0, total = 0, streak = 0;
  const verbs = () => IT.verbs().filter(v => S.trainer.set === "alle" || (S.trainer.set === "reg") === !!IT.V[v].regular);
  const next = () => {
    if (!S.trainer.t.length) { $("#tcard").innerHTML = "<p>Wähle mindestens eine Zeitform.</p>"; return; }
    let it, guard = 0;
    do { it = drillItem({ t: S.trainer.t, v: verbs() }); } while (!IT.conj(it.v, it.t)[it.p] && guard++ < 50);
    const r = render_item(it);
    $("#tcard").innerHTML = `<p class="tag">${esc(r.tag)}</p><p class="tq">${r.q}</p>
      <form class="row" id="tf"><input class="ans" id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Antwort" placeholder="Antwort"><button class="main">Prüfen</button></form>
      <p class="fb" id="tfb" aria-live="polite"></p>
      <div class="accents">${["à", "è", "é", "ì", "ò", "ù", "'"].map(c => `<button type="button" data-c="${c}">${c}</button>`).join("")}</div>`;
    const inp = $("#tin"); inp.focus();
    document.querySelectorAll("#tcard .accents button").forEach(b => b.onclick = () => { const s = inp.selectionStart ?? inp.value.length; inp.value = inp.value.slice(0, s) + b.dataset.c + inp.value.slice(inp.selectionEnd ?? s); inp.focus(); inp.setSelectionRange(s + 1, s + 1); });
    let answered = false;
    $("#tf").onsubmit = e => {
      e.preventDefault();
      if (answered) { next(); return; }
      const g = grade(inp.value, r.ans); if (!g) return;
      answered = true; total++; const ok = g === "ok"; if (ok) { right++; streak++; } else streak = 0;
      logResult(it, ok);
      $("#tfb").innerHTML = ok ? "✓ Richtig" + (r.ans.length > 1 ? ` <span class="mute">(auch: ${esc(r.ans.slice(1).join(", "))})</span>` : "") : (g === "accent" ? "Fast – Akzent! " : "✗ ") + "Richtig: <b>" + esc(r.ans[0]) + "</b>";
      $("#tcard").classList.toggle("good", ok); $("#tcard").classList.toggle("bad", !ok);
      inp.readOnly = true; $("#tf button").textContent = "Weiter →"; $("#tf button").focus();
      $("#tstat").textContent = `${right} von ${total} richtig · Serie: ${streak}`;
    };
    $("#tcard").classList.remove("good", "bad");
  };
  document.querySelectorAll("#tchips input").forEach(c => c.onchange = () => { S.trainer.t = [...document.querySelectorAll("#tchips input:checked")].map(x => x.value); save(); next(); });
  $("#vset").onchange = e => { S.trainer.set = e.target.value; save(); next(); };
  next();
};
V.verben = v => {
  const all = IT.verbs(); v = all.includes(v) ? v : "essere";
  const T = ["pres", "pp", "impf", "trap", "fut", "futant", "cond", "condp", "cp", "cpp", "ci", "ct", "pr", "imp"];
  const I = IT.info(v);
  return `<h2 class="title">Verbtabellen</h2>
    <div class="row gap"><label>Verb <select id="vsel">${all.map(x => `<option ${x === v ? "selected" : ""}>${x}</option>`).join("")}</select></label></div>
    <p class="mute">${I.regular ? "regelmässig" : "unregelmässig"} · Hilfsverb: ${{ a: "avere", e: "essere", b: "avere oder essere" }[I.aux]} · Partizip: <b>${esc(IT.part(v).join(" / "))}</b> · Gerundio: <b>${esc(IT.ger(v))}</b></p>
    <div class="tabs all">${T.map(t => table(v, t)).join("")}</div>`;
};
V.verben.after = () => { $("#vsel").onchange = e => location.hash = "verben-" + e.target.value; };
V.fehler = () => `<h2 class="title">Fehlerheft</h2>
  ${S.errors.length ? `<p class="mute">${S.errors.length} Aufgaben warten. Wenn du eine richtig löst, verschwindet sie aus dem Heft.</p><div id="quiz"></div>`
    : `<div class="empty"><p class="hand">Niente errori!</p><p>Dein Fehlerheft ist leer. Falsche Antworten aus Lektionen, Tests und dem Verbtrainer landen hier.</p><a class="btn main" href="#heute">Zur heutigen Lektion</a></div>`}`;
V.fehler.after = () => { if (S.errors.length) quiz($("#quiz"), shuffle(S.errors).slice(0, 12), (p, again) => { if (again) route(); }); };

// ---------- Router ----------
function route() {
  const h = (location.hash || "#heute").slice(1);
  let name = h, arg;
  const m = h.match(/^(tag|verben)-(.+)$/);
  if (m) { name = m[1]; arg = name === "tag" ? +m[2] : m[2]; }
  if (!V[name]) name = "heute";
  $("#view").innerHTML = V[name](arg);
  if (V[name].after) V[name].after(arg);
  document.querySelectorAll(".nav a").forEach(a => a.setAttribute("aria-current", a.dataset.v === name || (name === "tag" && a.dataset.v === "heute") ? "page" : "false"));
  if (!m || name !== "verben") window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
