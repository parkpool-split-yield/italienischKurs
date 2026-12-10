/* Italienische Konjugations-Engine
   conj(infinitiv, zeit) → Array mit 6 Einträgen (io, tu, lui/lei, noi, voi, loro).
   Jeder Eintrag ist ein Array akzeptierter Formen; die erste ist die Anzeigeform.
   null = Form existiert nicht (z. B. Imperativ io). */
(function (root) {
  const PERS = ["io", "tu", "lui/lei", "noi", "voi", "loro"];
  const PERS_IMP = [null, "tu", "Lei", "noi", "voi", null];

  const TENSES = {
    pres: "Presente", pp: "Passato prossimo", impf: "Imperfetto", trap: "Trapassato prossimo",
    fut: "Futuro semplice", futant: "Futuro anteriore", cond: "Condizionale presente",
    condp: "Condizionale passato", imp: "Imperativo", cp: "Congiuntivo presente",
    cpp: "Congiuntivo passato", ci: "Congiuntivo imperfetto", ct: "Congiuntivo trapassato",
    pr: "Passato remoto", ger: "Gerundio", prog: "stare + Gerundio (Präsens)",
    progi: "stare + Gerundio (Imperfetto)"
  };

  // ---------- Verb-Daten ----------
  // cls: are | ere | ire | isc ; aux: a (avere) | e (essere) | b (beides)
  const V = {};
  const reg = (cls, aux, list) => list.split(" ").forEach(v => V[v] = { cls, aux, regular: true });
  reg("are", "a", "parlare lavorare mangiare cercare pagare studiare comprare ascoltare aspettare giocare lasciare abitare cantare viaggiare cucinare chiamare guardare trovare pensare dimenticare spiegare accettare");
  reg("are", "e", "arrivare tornare entrare restare diventare");
  reg("are", "b", "cominciare passare cambiare");
  reg("ere", "a", "credere vendere ripetere ricevere");
  reg("ire", "a", "dormire sentire seguire servire");
  reg("ire", "e", "partire");
  reg("isc", "a", "capire preferire pulire spedire costruire");
  reg("isc", "b", "finire");

  const irr = (inf, o) => V[inf] = Object.assign({ regular: false }, o);
  irr("essere", { cls: "ere", aux: "e", part: "stato",
    pres: "sono sei è siamo siete sono", fut: "sar",
    impf: "ero eri era eravamo eravate erano", ci: "fossi fossi fosse fossimo foste fossero",
    pr: "fui fosti fu fummo foste furono", cp: "sia sia sia siamo siate siano",
    impTu: ["sii"], impVoi: ["siate"], ger: "essendo" });
  irr("avere", { cls: "ere", aux: "a", part: "avuto", pres: "ho hai ha abbiamo avete hanno",
    fut: "avr", prS: "ebb", cp: "abbia abbia abbia abbiamo abbiate abbiano",
    impTu: ["abbi"], impVoi: ["abbiate"] });
  irr("andare", { cls: "are", aux: "e", pres: "vado vai va andiamo andate vanno", fut: "andr",
    cp: "vada vada vada andiamo andiate vadano", impTu: ["va'", "vai", "va"] });
  irr("fare", { cls: "ere", aux: "a", part: "fatto", pres: "faccio fai fa facciamo fate fanno",
    fut: "far", base: "face", prS: "fec", cp: "faccia faccia faccia facciamo facciate facciano",
    impTu: ["fa'", "fai", "fa"] });
  irr("dare", { cls: "are", aux: "a", part: "dato", pres: "do dai dà diamo date danno", fut: "dar",
    ci: "dessi dessi desse dessimo deste dessero",
    pr: ["diedi|detti", "desti", "diede|dette", "demmo", "deste", "diedero|dettero"],
    cp: "dia dia dia diamo diate diano", impTu: ["da'", "dai", "da"] });
  irr("stare", { cls: "are", aux: "e", part: "stato", pres: "sto stai sta stiamo state stanno",
    fut: "star", ci: "stessi stessi stesse stessimo steste stessero",
    pr: "stetti stesti stette stemmo steste stettero", cp: "stia stia stia stiamo stiate stiano",
    impTu: ["sta'", "stai", "sta"] });
  irr("dire", { cls: "ire", aux: "a", part: "detto", pres: "dico dici dice diciamo dite dicono",
    fut: "dir", base: "dice", prS: "diss", impTu: ["di'"] });
  irr("venire", { cls: "ire", aux: "e", part: "venuto", pres: "vengo vieni viene veniamo venite vengono",
    fut: "verr", prS: "venn" });
  irr("uscire", { cls: "ire", aux: "e", pres: "esco esci esce usciamo uscite escono" });
  irr("potere", { cls: "ere", aux: "a", pres: "posso puoi può possiamo potete possono", fut: "potr", noImp: true });
  irr("volere", { cls: "ere", aux: "a", pres: "voglio vuoi vuole vogliamo volete vogliono", fut: "vorr", prS: "voll", noImp: true });
  irr("dovere", { cls: "ere", aux: "a", pres: "devo devi deve dobbiamo dovete devono", fut: "dovr",
    cp: ["debba|deva", "debba|deva", "debba|deva", "dobbiamo", "dobbiate", "debbano|devano"], noImp: true });
  irr("sapere", { cls: "ere", aux: "a", pres: "so sai sa sappiamo sapete sanno", fut: "sapr", prS: "sepp",
    cp: "sappia sappia sappia sappiamo sappiate sappiano", impTu: ["sappi"], impVoi: ["sappiate"] });
  irr("bere", { cls: "ere", aux: "a", part: "bevuto", pres: "bevo bevi beve beviamo bevete bevono",
    fut: "berr", base: "beve", prS: "bevv" });
  irr("rimanere", { cls: "ere", aux: "e", part: "rimasto", pres: "rimango rimani rimane rimaniamo rimanete rimangono",
    fut: "rimarr", prS: "rimas" });
  irr("tenere", { cls: "ere", aux: "a", pres: "tengo tieni tiene teniamo tenete tengono", fut: "terr", prS: "tenn" });
  irr("salire", { cls: "ire", aux: "b", pres: "salgo sali sale saliamo salite salgono" });
  irr("scegliere", { cls: "ere", aux: "a", part: "scelto", pres: "scelgo scegli sceglie scegliamo scegliete scelgono", prS: "scels" });
  irr("tradurre", { cls: "ere", aux: "a", part: "tradotto", pres: "traduco traduci traduce traduciamo traducete traducono",
    fut: "tradurr", base: "traduce", prS: "traduss" });
  irr("piacere", { cls: "ere", aux: "e", part: "piaciuto", pres: "piaccio piaci piace piacciamo piacete piacciono", prS: "piacqu" });
  irr("morire", { cls: "ire", aux: "e", part: "morto", pres: "muoio muori muore moriamo morite muoiono" });
  irr("nascere", { cls: "ere", aux: "e", part: "nato", prS: "nacqu" });
  irr("vedere", { cls: "ere", aux: "a", part: ["visto", "veduto"], fut: "vedr", prS: "vid" });
  irr("vivere", { cls: "ere", aux: "b", part: "vissuto", fut: "vivr", prS: "viss" });
  irr("leggere", { cls: "ere", aux: "a", part: "letto", prS: "less" });
  irr("scrivere", { cls: "ere", aux: "a", part: "scritto", prS: "scriss" });
  irr("prendere", { cls: "ere", aux: "a", part: "preso", prS: "pres" });
  irr("mettere", { cls: "ere", aux: "a", part: "messo", prS: "mis" });
  irr("chiudere", { cls: "ere", aux: "a", part: "chiuso", prS: "chius" });
  irr("chiedere", { cls: "ere", aux: "a", part: "chiesto", prS: "chies" });
  irr("rispondere", { cls: "ere", aux: "a", part: "risposto", prS: "rispos" });
  irr("correre", { cls: "ere", aux: "b", part: "corso", prS: "cors" });
  irr("perdere", { cls: "ere", aux: "a", part: ["perso", "perduto"], prS: "pers", prReg: true });
  irr("scendere", { cls: "ere", aux: "b", part: "sceso", prS: "sces" });
  irr("spendere", { cls: "ere", aux: "a", part: "speso", prS: "spes" });
  irr("cadere", { cls: "ere", aux: "e", fut: "cadr", prS: "cadd" });
  irr("conoscere", { cls: "ere", aux: "a", part: "conosciuto", prS: "conobb" });
  irr("aprire", { cls: "ire", aux: "a", part: "aperto" });
  irr("offrire", { cls: "ire", aux: "a", part: "offerto" });

  // ---------- Hilfsfunktionen ----------
  const sp = s => Array.isArray(s) ? s : s.split(" ");
  const alts = s => s.split("|");
  // Stamm + Endung mit Rechtschreibregeln
  function join(stem, end, cls) {
    if (cls === "are" && /[cg]$/.test(stem) && /^[ie]/.test(end)) stem += "h";
    if (/i$/.test(stem) && /^i/.test(end)) stem = stem.slice(0, -1);
    return stem + end;
  }
  const info = inf => V[inf] || guess(inf);
  function guess(inf) {
    const cls = inf.endsWith("are") ? "are" : inf.endsWith("ere") ? "ere" : "ire";
    return { cls, aux: "a", regular: true };
  }
  const stemOf = inf => inf.slice(0, -3);
  const baseOf = (inf, v) => v.base || inf.slice(0, -2); // parla, crede, dormi
  const wrap = arr => arr.map(x => x == null ? null : (Array.isArray(x) ? x : alts(x)));

  const END = {
    pres: { are: "o i a iamo ate ano", ere: "o i e iamo ete ono", ire: "o i e iamo ite ono", isc: "isco isci isce iamo ite iscono" },
    cp: { are: "i i i iamo iate ino" }
  };

  function pres(inf) {
    const v = info(inf);
    if (v.pres) return wrap(sp(v.pres));
    return wrap(sp(END.pres[v.cls]).map(e => join(stemOf(inf), e, v.cls)));
  }
  function impf(inf) {
    const v = info(inf);
    if (v.impf) return wrap(sp(v.impf));
    const b = baseOf(inf, v);
    return wrap("vo vi va vamo vate vano".split(" ").map(e => b + e));
  }
  function futStem(inf) {
    const v = info(inf);
    if (v.fut) return v.fut;
    if (v.cls === "are") {
      let s = stemOf(inf);
      if (/[cg]$/.test(s)) s += "h";
      if (/[cg]i$/.test(s)) s = s.slice(0, -1);
      return s + "er";
    }
    return inf.slice(0, -1);
  }
  const fut = inf => wrap("ò ai à emo ete anno".split(" ").map(e => futStem(inf) + e));
  const cond = inf => wrap("ei esti ebbe emmo este ebbero".split(" ").map(e => futStem(inf) + e));
  function cp(inf) {
    const v = info(inf);
    if (v.cp) return wrap(sp(v.cp));
    if (v.cls === "are") return wrap(sp(END.cp.are).map(e => join(stemOf(inf), e, "are")));
    const p = pres(inf), s = p[0][0].slice(0, -1), noi = p[3][0];
    return wrap([s + "a", s + "a", s + "a", noi, noi.slice(0, -2) + "te", s + "ano"]);
  }
  function ci(inf) {
    const v = info(inf);
    if (v.ci) return wrap(sp(v.ci));
    const b = baseOf(inf, v);
    return wrap("ssi ssi sse ssimo ste ssero".split(" ").map(e => b + e));
  }
  function prReg(inf, v) {
    const b = baseOf(inf, v), s = b.slice(0, -1), c = v.cls === "isc" ? "ire" : v.cls;
    const E = { are: "ai asti ò ammo aste arono", ere: "ei|etti esti é|ette emmo este erono|ettero", ire: "ii isti ì immo iste irono" }[c];
    return E.split(" ").map(e => e.split("|").map(x => s + x).join("|"));
  }
  function pr(inf) {
    const v = info(inf);
    if (v.pr) return wrap(sp(v.pr));
    if (v.prS) {
      const b = baseOf(inf, v), S = v.prS;
      const f = [S + "i", b + "sti", S + "e", b + "mmo", b + "ste", S + "ero"];
      if (v.prReg) { const r = prReg(inf, v); [0, 2, 5].forEach(i => f[i] += "|" + r[i]); }
      return wrap(f);
    }
    return wrap(prReg(inf, v));
  }
  function part(inf) {
    const v = info(inf);
    if (v.part) return Array.isArray(v.part) ? v.part : [v.part];
    return [stemOf(inf) + { are: "ato", ere: "uto", ire: "ito", isc: "ito" }[v.cls]];
  }
  function ger(inf) {
    const v = info(inf);
    if (v.ger) return v.ger;
    const b = baseOf(inf, v);
    return b.endsWith("a") ? b + "ndo" : b.slice(0, -1) + "endo";
  }
  function imp(inf) {
    const v = info(inf);
    if (v.noImp) return [null, null, null, null, null, null];
    const p = pres(inf), c = cp(inf);
    const tu = v.impTu || (v.cls === "are" ? p[2] : p[1]);
    return [null, tu, c[2], p[3], v.impVoi || p[4], null];
  }
  // Partizip mit Angleichung: sg = o/a, pl = i/e
  function agree(parts, person) {
    const out = [];
    parts.forEach(pt => {
      const s = pt.slice(0, -1);
      if (person < 3) out.push(s + "o", s + "a"); else out.push(s + "i", s + "e");
    });
    return out;
  }
  const AUXT = { pp: pres, trap: impf, futant: fut, condp: cond, cpp: cp, ct: ci };
  function compound(inf, t) {
    const v = info(inf), f = AUXT[t], pa = part(inf);
    const av = f("avere"), es = f("essere");
    return [0, 1, 2, 3, 4, 5].map(i => {
      const forms = [];
      if (v.aux === "a" || v.aux === "b") pa.forEach(p => forms.push(av[i][0] + " " + p));
      if (v.aux === "e" || v.aux === "b") agree(pa, i).forEach(p => forms.push(es[i][0] + " " + p));
      return forms;
    });
  }
  function prog(inf, t) {
    const st = (t === "prog" ? pres : impf)("stare"), g = ger(inf);
    return st.map(f => [f[0] + " " + g]);
  }

  function conj(inf, t) {
    switch (t) {
      case "pres": return pres(inf);
      case "impf": return impf(inf);
      case "fut": return fut(inf);
      case "cond": return cond(inf);
      case "cp": return cp(inf);
      case "ci": return ci(inf);
      case "pr": return pr(inf);
      case "imp": return imp(inf);
      case "ger": return [[ger(inf)]];
      case "prog": case "progi": return prog(inf, t);
      default: return compound(inf, t);
    }
  }
  // Anzeigeform für Tabellen: bei essere-Verben "andato/a" statt Liste
  function display(inf, t, i) {
    const f = conj(inf, t)[i];
    if (!f) return "–";
    const v = info(inf);
    if (AUXT[t] && (v.aux === "e" || v.aux === "b")) {
      const auxE = AUXT[t]("essere")[i][0], auxA = AUXT[t]("avere")[i][0], p = part(inf)[0].slice(0, -1);
      const e = auxE + " " + p + (i < 3 ? "o/a" : "i/e");
      return v.aux === "e" ? e : auxA + " " + part(inf)[0] + " · " + e;
    }
    return f.join(" / ");
  }

  root.IT = { V, PERS, PERS_IMP, TENSES, conj, display, part, ger, info, verbs: () => Object.keys(V).sort() };
})(typeof window !== "undefined" ? window : globalThis);
