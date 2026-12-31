// Programme phytosanitaire daté sur tout le cycle d'une culture (administrateurs). Calcul seul, sans affichage.
// Les données (matières, doses, stades, saisons, seuils) viennent de Firestore : rien de confidentiel ici.
import { isoJ } from "./ferti.js?v=61";
// Température estimée à une heure donnée, entre la moyenne de nuit (6 h 30) et celle du jour (15 h) du mois.
export const tempH = (n, x, h) => h <= 15 ? n + (x - n) * Math.sin(Math.PI / 2 * Math.max(0, h - 6.5) / 8.5) : x - (x - n) * Math.sin(Math.PI / 2 * (h - 15) / 15.5);
export function creneaux(z, m, T) { // [fin du créneau du matin, début du créneau du soir] ; null : aucun moment sous T
  let a = null, b = null; for (let h = 7; h <= 10.01; h += .5) if (tempH(z.tn[m], z.tx[m], h) < T) a = h; else break;
  for (let h = 19; h >= 16.99; h -= .5) if (tempH(z.tn[m], z.tx[m], h) < T) b = h; else break; return [a, b];
}
const LET = ["p", "v", "f", "r", "e"], INCONNU = 21; // délai prudent quand la source n'en donne pas
export const dar = r => /^\d+/.test(r.r || "") ? parseInt(r.r, 10) : null;
export const maxi = r => { const m = /^(\d+) application/.exec(r.o || ""); return m ? +m[1] : 0; };
const inter = r => { const m = /à (\d+) jours d'intervalle/i.exec(r.o || ""); return m ? +m[1] : 0; };
const auSol = (k, r) => /application au sol|plantation/i.test(r.o || "") || ["nemat", "pourBlanc", "taupin", "verBlanc", "rhizoc", "moucheOig"].includes(k);

// Stades datés : j = jours depuis la plantation (0) ; a et b compris.
export function phases(P, cy) {
  const ref = P.j.reduce((a, b) => a + b), av = P.j[0] + P.j[1] + P.j[2]; let L = P.j.map(x => x * cy / ref), s = 0; const o = [];
  if (P.h) { // cultures à récolte étalée : un cycle court raccourcit surtout la récolte, un cycle long l'allonge
    const n = cy < ref ? Math.max(av * cy / ref, Math.min(av * .85, cy * .75)) : Math.min(av * cy / ref, av * 1.15), k = [n / av, (cy - n) / (ref - av)];
    L = P.j.map((x, i) => x * k[i < 3 ? 0 : 1]);
  }
  if (P.np) o.push({ k: "p", a: -P.np, b: -1, pep: 1 });
  L.forEach((x, i) => { const a = Math.round(s); s += x; const b = Math.round(s) - 1; if (x > 0 && b >= a) o.push({ k: LET[i], a, b }); });
  return o;
}
// cr : culture {id, d} ; z : zone ; d : date de plantation (AAAA-MM-JJ) ; cy : durée du cycle en jours.
export function programme(Q, D, cr, z, d, cy) {
  const P = Q.P.c[cr.id], X = Q.P.x[cr.id] || {}, ph = phases(P, cy), mois = i => +isoJ(d, i).slice(5, 7) - 1;
  const rec = P.h ? ph.find(x => x.k === "r").a : cy, fin = cy; // première récolte, fin du cycle
  const ok = (r, u) => (r.k || []).every(x => (Q.csp?.[x] || []).includes(r.u || cr.id)) && !(r.k || []).some(x => (Q.fin?.[x] || []).includes(cr.id));
  const contact = r => !r.u && (r.k || []).length > 0 && r.k.every(x => Q.V.m.includes(x));
  const lig = k => (Q.D[k] || []).filter(r => !r.c || r.c.includes(cr.id)), ev = [], F = {};
  for (const k of cr.d) {
    if (!D[k] || k === "criquet" || ["A", "P"].includes(D[k].t)) continue; // ni troubles abiotiques, ni plantes parasites
    const s = P.k[k], [st, m] = s ? s.split(" ") : [""], mm = z.q ? z.q[k] || "" : m || Q.P.m[k] || "", rows = lig(k);
    F[k] = { k, st, mm, rows, src: mm[12], risque: i => { const f = ph.find(x => i >= x.a && i <= x.b); return f && st.includes(f.k) ? +mm[mois(i)] || 0 : 0; } };
  }
  const tri = l => l.slice().sort((a, b) => ok(b) - ok(a));
  // 1. Semences et sol : un seul produit à choisir par problème.
  const semis = P.np ? -P.np : 0, sem = {};
  for (const f of Object.values(F)) for (const r of f.rows.filter(r => r.u === "semences")) { const c = sem[r.m + r.d] ||= { r, fs: [] }; c.fs.push(f.k); }
  const ls = tri(Object.values(sem).map(x => x.r)).map(r => ({ r, fs: sem[r.m + r.d].fs, ok: ok(r) }));
  if (ls.length) ev.push({ t: "sem", j: semis, p: ls });
  for (const f of Object.values(F)) {
    const j = f.k === "fonte" ? semis : 0, l = tri(f.rows.filter(r => !r.u && auSol(f.k, r) && (dar(r) ?? 0) <= rec - j)), rq = Math.max(...Array.from({ length: 30 }, (_, i) => +f.mm[mois(j + i)] || 0));
    if (!l.length || !f.st || !rq) continue;
    const cle = l.map(r => r.m + r.d).join(), m = ev.find(e => e.t === "sol" && e.j === j && e.cle === cle); // même produit, même dose : une seule application
    if (m) { m.fs.push(f.k); m.rq = Math.max(m.rq, rq); } else ev.push({ t: "sol", j, cle, fs: [f.k], p: l.map(r => ({ r, fs: [f.k], ok: ok(r) })), rq });
  }
  // 2. Produits de contact en préventif, seulement pendant les mois à risque moyen ou élevé.
  const n = {}, der = {}, prot = {}, compte = r => Math.max(...r.k.map(x => n[x] || 0)); let last = -99, prev = "", manque = {};
  const PV = Object.values(F).filter(f => ["F", "B"].includes(D[f.k].t) && f.rows.some(r => contact(r) && !auSol(f.k, r)));
  const chaud = r => { const t = Math.min(Q.V.T, ...r.k.map(x => Q.V.k[x]?.t || 99)); return t; };
  // Applications encore possibles contre une maladie, et jours à risque restants : si le stock est court, on espace.
  const reste = f => { const v = {}; f.rows.forEach(r => { if (contact(r) && !auSol(f.k, r)) v[r.m] = Math.max(v[r.m] || 0, (maxi(r) || 3) - compte(r)); }); return Object.values(v).reduce((a, b) => a + b, 0); };
  const aVenir = (f, j) => { let c = 0; for (; j < fin; j++) if (f.risque(j) >= 2) c++; return c; };
  // En pépinière, pas de calendrier : traitement aux premiers symptômes seulement (voir les stades).
  for (let j = 7; j < fin; j++) {
    const act = PV.filter(f => f.risque(j) >= 2), du = act.filter(f => j >= (prot[f.k] ?? -999)); if (!du.length || j - last < 7) continue; // jamais plus d'un traitement préventif par semaine
    const c = {};
    for (const f of act) for (const r of f.rows) {
      if (!contact(r) || auSol(f.k, r)) continue;
      const q = dar(r) ?? INCONNU, mx = maxi(r) || 3, iv = Math.max(inter(r), 7), [a, b] = creneaux(z, mois(j), chaud(r));
      if (j < rec ? j + q > rec : q > 3) continue; // pendant la récolte : 3 jours au plus
      if (compte(r) >= mx || r.k.some(x => j - (der[x] ?? -99) < iv) || ((a == null || a <= 7) && b == null)) continue;
      const x = c[r.m] ||= { r, fs: [], du: 0, ok: ok(r) }; if (x.fs.includes(f.k)) continue;
      x.fs.push(f.k); if (du.includes(f)) x.du++; if ((dar(r) ?? INCONNU) > (dar(x.r) ?? INCONNU)) x.r = r;
    }
    let l = Object.values(c).filter(x => x.du); if (!l.length) { du.forEach(f => manque[f.k] ??= j); continue; }
    if (l.some(x => x.ok)) l = l.filter(x => x.ok);
    const b = l.sort((x, y) => (y.du - (y.r.m === prev ? .5 : 0)) - (x.du - (x.r.m === prev ? .5 : 0)) || compte(x.r) - compte(y.r))[0];
    b.r.k.forEach(x => { n[x] = (n[x] || 0) + 1; der[x] = j; });
    const rq = Math.max(...b.fs.map(k => F[k].risque(j))); b.fs.forEach(k => { const f = F[k]; prot[k] = j + Q.P.i[f.risque(j) >= 3 && reste(f) * Q.P.i[1] >= aVenir(f, j) ? 1 : 0]; });
    ev.push({ t: "prev", j, p: [b], fs: b.fs, rq, no: Math.max(...b.r.k.map(x => n[x])), mx: maxi(b.r) }); last = j; prev = b.r.m;
  }
  // 3. Dates repères fixes (riz : gonflement et 50 % d'épiaison), un même produit pour plusieurs maladies.
  if (P.kd) for (const h of P.kd) {
    const j = fin + h, c = {};
    for (const f of Object.values(F)) { if (D[f.k].t !== "F" || f.risque(j) < 1) continue; for (const r of f.rows) if (!r.u && (dar(r) ?? INCONNU) <= -h) (c[r.m] ||= { r, fs: [], ok: ok(r) }).fs.push(f.k); }
    const l = Object.values(c).sort((a, b) => b.ok - a.ok || b.fs.length - a.fs.length); if (l.length) ev.push({ t: "cle", j, p: l, fs: [...new Set(l.flatMap(x => x.fs))], rq: Math.max(...l.flatMap(x => x.fs).map(k => F[k].risque(j))) });
  }
  // 4. Stockage.
  const st = {}; for (const f of Object.values(F)) for (const r of f.rows.filter(r => r.u === "stocks")) (st[f.k] ||= []).push({ r, fs: [f.k], ok: ok(r) });
  for (const k in st) ev.push({ t: "stock", j: fin + 1, fs: [k], p: st[k].sort((a, b) => b.ok - a.ok) });
  ev.sort((a, b) => a.j - b.j); ev.forEach(e => e.d = isoJ(d, e.j));
  // 5. Par stade : à surveiller, produits seulement si le seuil est dépassé, groupes alternés.
  const S = ph.map(x => {
    const l = [], sans = [], hors = [];
    for (const f of Object.values(F)) {
      if (!f.rows.length || !f.st.includes(x.k)) continue;
      const js = []; let mx = 0; for (let j = x.a; j <= x.b; j++) { const q = f.risque(j); if (q) js.push(j); mx = Math.max(mx, q); }
      if (!js.length) { hors.push(f.k); continue; }
      const a = js[0], b = js[js.length - 1], pr0 = f.rows.filter(r => !r.u && !auSol(f.k, r)),
        prevu = ev.some(e => (e.t === "prev" || e.t === "cle") && e.j >= a && e.j <= b && e.fs.includes(f.k)), plein = r => !x.pep && maxi(r) && r.k?.some(x => n[x] >= maxi(r)), pris = r => contact(r) && prevu || plein(r), pr = pr0.filter((r, i) => !pris(r) && pr0.findIndex(y => y.m === r.m) === i); // déjà compté dans le calendrier
      const p = pr.map(r => { const q = dar(r), e = q ?? INCONNU, lim = a >= rec ? (P.h && e <= 3 ? b : null) : P.h && e <= 3 ? b : Math.min(b, rec - e); return { r, q, ok: ok(r), lim: lim != null && lim >= a ? lim : null }; }).filter(y => y.lim != null);
      const o = []; for (const g of [true, false]) { const re = p.filter(y => y.ok === g); while (re.length) { const pg = o[o.length - 1]?.r.g, i = Math.max(0, re.findIndex(y => y.r.g !== pg)); o.push(re.splice(i, 1)[0]); } }
      const t = X[f.k], v = t && (t.n ? t : t[x.k] ? { v: t[x.k], u: t.u } : null);
      l.push({ k: f.k, t: D[f.k].t, rq: mx, a, b, da: isoJ(d, a), db: isoJ(d, b), p: o, seuil: v, src: f.src, sol: ev.some(e => e.t === "sol" && e.fs.includes(f.k)), tard: pr.length > 0 && !o.length, cal: prevu, sem: f.rows.some(r => r.u === "semences"), solSeul: f.rows.some(r => auSol(f.k, r)) && !pr0.length, max: pr0.length > 0 && !pr.length && !prevu });
    }
    l.sort((q, w) => w.rq - q.rq || w.p.length - q.p.length);
    return { ...x, da: isoJ(d, x.a), db: isoJ(d, x.b), l, hors };
  });
  const sans = Object.values(F).filter(f => !f.rows.length).map(f => f.k);
  return { ph: S, ev, rec, dr: isoJ(d, rec), df: isoJ(d, fin), sans, manque: Object.keys(manque).map(k => ({ k, d: isoJ(d, manque[k]) })), n };
}
