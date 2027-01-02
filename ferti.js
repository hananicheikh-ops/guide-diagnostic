// Calcul de l'irrigation et de la fertigation d'une parcelle (aucun affichage ici).
// p : parcelle saisie ; e : paramètres de la culture (Q.E.c) ; z : zone (Q.E.z) ; G : besoins, courbes, engrais (Q.G).
// Les coefficients agronomiques viennent de la base réservée aux administrateurs, pas de ce fichier.
export const EQ = { ca: 20.04, mg: 12.15, na: 22.99, k: 39.1, hco3: 61.02, cl: 35.45, so4: 48.03, no3: 62 };
const JOUR = 864e5, KGPPM = 4.2; // 30 cm de sol à 1,4 t/m³ : 1 mg/kg = 4,2 kg/ha
export const dateJ = (d, i) => new Date(Date.parse(d + "T00:00:00Z") + i * JOUR);
export const isoJ = (d, i) => dateJ(d, i).toISOString().slice(0, 10);
// Bornes de saisie : [minimum, maximum, unité, nom français, nom arabe].
export const BORNES = {
  ha: [.001, 500, "ha", "Surface", "المساحة"], cy: [30, 400, "", "Durée du cycle", "مدة الدورة"], fum: [0, 60, "t/ha", "Fumier", "السماد العضوي"], deb: [.05, 500, "m³/h", "Débit", "التدفق"],
  "sol.ph": [3, 11, "", "pH du sol", "pH التربة"], "sol.ce": [0, 40, "dS/m", "Salinité du sol (CEe)", "ملوحة التربة (CEe)"], "sol.mo": [0, 20, "%", "Matière organique", "المادة العضوية"], "sol.nmin": [0, 200, "mg/kg", "Azote minéral du sol", "آزوت التربة المعدني"],
  "sol.p": [0, 300, "mg/kg", "Phosphore Olsen", "فوسفور Olsen"], "sol.k": [0, 3000, "mg/kg", "Potassium du sol", "بوتاسيوم التربة"], "sol.ca": [0, 40000, "mg/kg", "Calcium du sol", "كالسيوم التربة"], "sol.mg": [0, 5000, "mg/kg", "Magnésium du sol", "مغنيسيوم التربة"], "sol.cec": [.5, 80, "méq/100 g", "CEC", "CEC"],
  "sol.fe": [0, 300, "mg/kg", "Fer du sol", "حديد التربة"], "sol.mn": [0, 300, "mg/kg", "Manganèse du sol", "منغنيز التربة"], "sol.zn": [0, 100, "mg/kg", "Zinc du sol", "زنك التربة"], "sol.cu": [0, 100, "mg/kg", "Cuivre du sol", "نحاس التربة"], "sol.b": [0, 30, "mg/kg", "Bore du sol", "بور التربة"],
  "eau.ce": [.01, 15, "dS/m", "Salinité de l'eau (CE)", "ملوحة الماء (CE)"], "eau.ph": [4, 11, "", "pH de l'eau", "pH الماء"], "eau.ca": [0, 1500, "mg/L", "Calcium de l'eau", "كالسيوم الماء"], "eau.mg": [0, 1000, "mg/L", "Magnésium de l'eau", "مغنيسيوم الماء"], "eau.na": [0, 4000, "mg/L", "Sodium de l'eau", "صوديوم الماء"], "eau.k": [0, 300, "mg/L", "Potassium de l'eau", "بوتاسيوم الماء"],
  "eau.hco3": [0, 2000, "mg/L", "Bicarbonates de l'eau", "بيكربونات الماء"], "eau.cl": [0, 6000, "mg/L", "Chlorures de l'eau", "كلوريدات الماء"], "eau.so4": [0, 5000, "mg/L", "Sulfates de l'eau", "كبريتات الماء"], "eau.no3": [0, 500, "mg/L", "Nitrates de l'eau", "نترات الماء"], "eau.b": [0, 30, "mg/L", "Bore de l'eau", "بور الماء"],
};
// Rendement maximum accepté et rendement de chaque conduite (petite, équipée, intensive) ; valeurs propres à la serre quand elles existent.
const serre = p => p.ab === "s";
export const maxiY = (g, p) => (serre(p) && g.yms) || g.ym;
export const niveaux = (g, p) => (serre(p) && g.nis) || g.ni || null;
const fini = v => typeof v === "number" && Number.isFinite(v);
// Valeurs ramenées à une seule unité : mg/L pour l'eau, mg/kg (élément pur) pour le sol.
export const FMAX = 10; // t/ha de fumier déduites au plus
export function normal(p) {
  const s = { ...(p.sol || {}) }, w = { ...(p.eau || {}) };
  if (p.eau?.u === "meq") for (const x in EQ) if (fini(w[x])) w[x] *= EQ[x];
  if (p.eau?.cu === "uS" && fini(w.ce)) w.ce /= 1000;
  if (s.pu === "ox" && fini(s.p)) s.p *= .4364;
  if (s.ku === "ox" && fini(s.k)) s.k *= .8302; if (s.ku === "meq" && fini(s.k)) s.k *= 391;
  if (s.cu2 === "meq") { if (fini(s.ca)) s.ca *= 200.4; if (fini(s.mg)) s.mg *= 121.5; }
  return { ...p, sol: s, eau: w };
}
// Refuse les saisies manquantes ou impossibles : liste de [français, arabe].
export function verifie(p, e, z, G) {
  const E = [], g = G?.c?.[p.c], q = normal(p), n = v => String(+(+v).toFixed(2)).replace(".", ",");
  if (!e || !g) E.push(["Choisissez une culture.", "اختر زراعة."]);
  if (!z) E.push(["Choisissez une zone.", "اختر منطقة."]);
  if (!/^\d{4}-\d\d-\d\d$/.test(p.d || "") || isNaN(Date.parse(p.d))) E.push(["Indiquez la date de plantation ou de semis.", "حدد تاريخ الغرس أو البذر."]);
  const req = { ha: ["Indiquez la surface.", "حدد المساحة."], y: ["Indiquez le rendement visé.", "حدد المردود المستهدف."], cy: ["Indiquez la durée du cycle.", "حدد مدة الدورة."] };
  for (const k in req) if (!fini(p[k])) E.push(req[k]);
  if (g && fini(p.y) && (p.y <= 0 || p.y > maxiY(g, p))) E.push([`Rendement visé : entrez une valeur entre 0 et ${n(maxiY(g, p))} t/ha pour cette culture.`, `المردود المستهدف: أدخل قيمة بين 0 و ${n(maxiY(g, p))} طن/هكتار لهذه الزراعة.`]);
  const cr = g && e ? cycle(e, g) : null;
  if (cr && fini(p.cy) && (p.cy < .6 * cr || p.cy > 2 * cr)) E.push([`Durée du cycle : entrez une valeur entre ${Math.ceil(.6 * cr)} et ${2 * cr} jours pour cette culture.`, `مدة الدورة: أدخل قيمة بين ${Math.ceil(.6 * cr)} و ${2 * cr} يوما لهذه الزراعة.`]);
  for (const k in BORNES) {
    const [o, x] = k.split("."), v = x ? q[o]?.[x] : q[o]; if (v == null) continue; const [a, b, u, f, r] = BORNES[k];
    if (!fini(v)) E.push([`${f} : écrivez un nombre, par exemple 1,5.`, `${r}: اكتب رقما، مثلا 1,5.`]);
    else if (v < a || v > b) E.push([`${f} : ${n(v)} ${u} est hors limites (${n(a)} à ${n(b)}). Vérifiez l'unité.`, `${r}: القيمة ${n(v)} ${u} خارج الحدود (${n(a)} إلى ${n(b)}). تحقق من الوحدة.`]);
  }
  return E;
}
// Durée des 4 stades (début, croissance, pleine végétation, fin), proportionnelle à celle de la FAO.
export function stades(e, g, cy) {
  const j = e.j || g.j, T = j.reduce((a, b) => a + b), L = j.map(x => Math.round(x * cy / T)); L[2] += cy - L.reduce((a, b) => a + b); return L;
}
export const cycle = (e, g) => g.cy || (e.j ? e.j.reduce((a, b) => a + b) : null);

/* ---------- Température du jour (facultative) ----------
   L'ETo du mois est corrigée par le rapport de Hargreaves (FAO-56, équation 52) entre le jour et la normale du mois :
   (Tmoy + 17,8) × √(Tmax − Tmin). Sans température de nuit, elle est supposée s'écarter de la normale moitié moins que celle du jour.
   Vérifié sur 20 ans de données journalières, 8 zones : erreur moyenne 0,6 mm/jour, contre 0,8 avec la moyenne du mois (jours très chauds : 0,5 à 0,7 contre 1,2). */
const harg = (x, n) => ((x + n) / 2 + 17.8) * Math.sqrt(Math.max(1, x - n));
export function tempJour(a, b, z, m) {
  const lit = v => { const s = String(v ?? "").replace(/[\s\u00a0\u202f]/g, "").replace(",", "."); return s === "" ? null : /^-?\d+(\.\d*)?$/.test(s) ? parseFloat(s) : NaN; }, x = lit(a), n0 = lit(b), tx = z.tx[m], tn = z.tn[m];
  if (x == null && n0 == null) return null;
  if (x == null) return { err: ["Écrivez aussi la température la plus haute du jour.", "اكتب أيضا أعلى حرارة في اليوم."] };
  if (!(x >= 5 && x <= 55)) return { err: ["Température du jour : écrivez un nombre entre 5 et 55 °C.", "حرارة النهار: اكتب رقما بين 5 و 55 درجة."] };
  if (n0 != null && !(n0 >= -10 && n0 < x)) return { err: ["Température de la nuit : écrivez un nombre plus petit que celle du jour.", "حرارة الليل: اكتب رقما أصغر من حرارة النهار."] };
  const n = n0 ?? Math.min(x - 1, tn + (x - tx) / 2), k = harg(x, n) / harg(tx, tn);
  return { x, n, est: n0 == null, k, et: z.m[m] * k, tx, tn, loin: Math.abs(x - tx) > 12 };
}
export function texteT(q, ar) {
  const f = v => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 1 }), d = Math.round((q.k - 1) * 100), b = Math.abs(d);
  return ar ? `الحساب مع ${f(q.x)} درجة نهارا و ${f(q.n)} ليلا${q.est ? " (مقدرة)" : ""}. المعتاد في هذا الشهر: ${q.tx} و ${q.tn} درجة. حاجة النبات من الماء: ${b < 2 ? "مثل متوسط الشهر" : d > 0 ? `أكثر من متوسط الشهر بنسبة ${b} %` : `أقل من متوسط الشهر بنسبة ${b} %`}.${q.loin ? " هذه الحرارة بعيدة عن المعتاد: تحقق منها." : ""}`
    : `Calcul avec ${f(q.x)} °C le jour et ${f(q.n)} °C la nuit${q.est ? " (estimée)" : ""}. Habituel ce mois-ci : ${q.tx} °C et ${q.tn} °C. Besoin de la plante : ${b < 2 ? "comme la moyenne du mois" : `${b} % de ${d > 0 ? "plus" : "moins"} que la moyenne du mois`}.${q.loin ? " Cette température est loin de la normale : vérifiez-la." : ""}`;
}
// Arrosage du jour i quand la demande en eau est multipliée par k ; à la raie, jusqu'au prochain arrosage si ce temps dure.
export function arrose(r, p, e, i, k) {
  const x = r.J[i]; if (!x.irr) return { irr: 0, nj: 0 };
  if (r.riz) return { irr: (x.et * k + e.r) * 10 * r.ha, nj: 1 };
  if (r.goutte) return { irr: x.irr * k, nj: 1 };
  const [zr, pp] = e.R, z0 = Math.min(.2, zr), au = p.tx === "s" ? 80 : 155, d2 = r.L[0] + r.L[1], zz = i >= d2 ? zr : z0 + (zr - z0) * i / d2; let n = 0, c = 0, b = 0;
  while (i + n < r.cy && n < 10) { const y = r.J[i + n], et = y.et * k, q = Math.min(.8, Math.max(.1, pp + .04 * (5 - et))) * au * zz; if (n && c + et > q) break; c += et; b += y.br * k; n++; }
  return { irr: b * r.ha, nj: n };
}

export function calcule(p0, e, z, G) {
  const p = normal(p0), g0 = G.c[p.c], g = serre(p) && g0.ds ? { ...g0, nm: g0.ds[0], km: g0.ds[1] } : g0, // sous serre : doses maximales propres, si publiées
    int = p.nv === "i", s = p.sol, w = p.eau, A = [], cy = Math.round(p.cy), ha = p.ha, goutte = p.irr === "g", riz = !!e.r;
  const al = (n, f, a) => A.push({ n, f, a }), nf = (v, d = 1) => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: d });
  const av = new Set((p.pr || Object.keys(G.pr).filter(k => !G.pr[k].o)).filter(k => G.pr[k])), npk0 = av.has("npk");
  if (riz) { av.delete("can"); av.delete("kno"); av.delete("npk"); } // rizière inondée : pas d'engrais nitrique, l'azote s'y perd (IFA)
  // Serre plastique : demande en eau réduite et coefficients mesurés sous serre (FAO 217). Le début garde le coefficient du plein champ : le 0,2 de la FAO vaut pour un sol couvert de sable.
  const se = p.ab === "s" && G.se && p.c in G.se.k ? G.se : null, ks = se?.k[p.c], ro = se ? se.r : 1;
  const L = stades(e, g, cy), ki = e.k[0], km = ks ? ks[0] : e.k[1], kf = ks ? ks[1] : e.k[2], d1 = L[0], d2 = d1 + L[1], d3 = d2 + L[2];

  /* ---------- Eau ---------- */
  const kc = i => i < d1 ? ki : i < d2 ? ki + (km - ki) * (i - d1 + .5) / L[1] : i < d3 ? km : km + (kf - km) * (i - d3 + .5) / L[3];
  const eff = goutte ? .9 : .6;
  // Part de lessivage (FAO 29, équation 9), avec la salinité du sol tolérée par la culture.
  let lr = 0; const tol = e.e ? (w.ce > 1.5 ? e.e[0] : e.e[1]) : e.t ? { S: 1.3, MS: 1.3, MT: 3 }[e.t] : null;
  if (!riz && fini(w.ce)) {
    if (tol) { const den = 5 * tol - w.ce; lr = den > 0 ? w.ce / den : 9; } else lr = w.ce > .7 ? .15 : 0;
    if (lr > .3) { al("r", `Eau trop salée pour cette culture : ${nf(w.ce, 2)} dS/m. Il faudrait plus de 30 % d'eau en plus pour lessiver les sels. Mélangez avec une eau douce ou choisissez une culture plus tolérante. Le calcul est limité à 30 %.`, `الماء مالح جدا لهذه الزراعة: ${nf(w.ce, 2)} dS/m. يلزم أكثر من 30 % ماء إضافي لغسل الأملاح. اخلطه بماء عذب أو اختر زراعة أكثر تحملا. حدد الحساب في 30 %.`); lr = .3; }
  }
  const J = []; let etc = 0;
  for (let i = 0; i < cy; i++) { const dt = dateJ(p.d, i), m = dt.getUTCMonth(), et = z.m[m] * ro * kc(i); etc += et; J.push({ i, d: isoJ(p.d, i), m, kc: kc(i), et, br: (riz ? et + e.r : et / (eff * (1 - lr))) * 10, irr: 0, eng: null }); } // et en mm, br en m³/ha
  // Arrosages : chaque jour en goutte-à-goutte et en rizière ; sinon quand la réserve facilement utilisable est épuisée (FAO 56).
  const ev = [];
  if (goutte || riz) J.forEach(x => { x.irr = x.br * ha; x.nj = 1; ev.push(x.i); });
  else { const [zr, pp] = e.R, z0 = Math.min(.2, zr), au = p.tx === "s" ? 80 : 155;
    for (let i = 0; i < cy;) { const zz = i >= d2 ? zr : z0 + (zr - z0) * i / d2; let n = 0, c = 0, b = 0;
      while (i + n < cy && n < 10) { const x = J[i + n], q = Math.min(.8, Math.max(.1, pp + .04 * (5 - x.et))) * au * zz; if (n && c + x.et > q) break; c += x.et; b += x.br; n++; }
      J[i].irr = b * ha; J[i].nj = n; ev.push(i); i += n; } }
  const V = etc * 10; // eau réellement consommée, m³/ha : seule part dont les éléments sont comptés

  /* ---------- Besoins et réserves (kg/ha) ---------- */
  const B = { N: (g.n || 0) * p.y, P: (g.p || 0) * p.y, K: (g.k || 0) * p.y, Mg: (g.mg || 0) * p.y, Ca: (g.ca || 0) * p.y };
  // Fumier : ses éléments se libèrent lentement et sa teneur varie beaucoup. Au-delà de FMAX t/ha, il améliore le sol mais n'est plus déduit des engrais.
  const fm = Math.min(p.fum || 0, FMAX), fu = { N: fm * G.fu.n, P: fm * G.fu.p, K: fm * G.fu.k };
  const ea = { N: (w.no3 || 0) * .2259 * V / 1000, K: (w.k || 0) * 1.2046 * V / 1000, Ca: (w.ca || 0) * 1.3992 * V / 1000, Mg: (w.mg || 0) * 1.6583 * V / 1000 };
  const so = { N: (s.nmin || 0) * KGPPM }, effN = riz ? .45 : goutte ? .75 : .6;
  const gc = g.kf || g.lg, cl = (v, a, b, h = 2 * b) => !fini(v) ? "x" : v < a ? "f" : v <= b ? "m" : v <= h ? "e" : "t", F = { x: 1, f: 1.5, m: 1, e: .5, t: 0 }, FP = { x: 1, f: 1, m: .5, e: 0, t: 0 }, lim = {}, FK = { x: 1, f: 1.3, m: 1, e: .5, t: 0 };
  // Phosphore Olsen : les légumes demandent un sol plus riche que les céréales et le niébé.
  const cP = gc ? cl(s.p, 4.5, 11) : cl(s.p, 11, 20, 30), cK = cl(s.k, 48, 125), D = {};
  // Azote : besoin / efficacité, moins ce que donnent le sol, l'eau et le fumier (manuel IFA).
  if (g.lg) { B.N = g.lg; D.N = Math.max(0, g.lg - so.N - ea.N - fu.N); }
  else { D.N = Math.max(0, Math.max(0, B.N - (g.sn || 0)) / effN - so.N - ea.N - fu.N); if (g.nm && D.N > g.nm) { lim.N = D.N; D.N = g.nm; } }
  // Phosphore : le sol en bloque une grande partie. En sol pauvre ou non analysé, au moins la dose conseillée (pr), la moitié en sol moyen.
  const pMin = (g.pr || 0) * Math.min(1, p.y / g.y) * FP[cP];
  D.P = Math.max(0, Math.max(B.P * F[cP], pMin) - fu.P); D.K = Math.max(0, B.K * FK[cK] - ea.K - fu.K); if (g.km && D.K > g.km) { lim.K = D.K; D.K = g.km; }
  const pc = (v, q) => fini(v) && s.cec ? v / q / s.cec * 100 : null, cap = pc(s.ca, 200.4), mgp = pc(s.mg, 121.5);
  // Calcium et magnésium : le sol suffit au-dessus de 25 % et 4 % de la CEC (FAO), ou quand il est calcaire (pH ≥ 7,5) pour le calcium.
  // Céréales et niébé : calcium et magnésium seulement si l'analyse du sol montre un manque.
  const caOk = cap != null ? cap >= 25 : gc || s.ph >= 7.5, mgOk = mgp != null ? mgp >= 4 : !!gc;
  D.Ca = caOk ? 0 : Math.max(0, B.Ca - ea.Ca); D.Mg = mgOk ? 0 : Math.max(0, B.Mg - ea.Mg);

  /* ---------- Avant plantation : 20 % de N et K, tout le phosphore (ou rien si injecté) ---------- */
  const inj = p.pm === "i" && goutte && av.has("map"), fond = {}, put = (o, k, v) => { if (v > .0005) o[k] = (o[k] || 0) + v; }, X = { ...D };
  const reste = { N: 0, P: 0, K: 0 }; let nb = g.lg ? D.N : riz ? 0 : D.N * .2, Pb = inj ? 0 : D.P, kb = gc ? D.K : D.K * .2, nt = 0, n0 = 0;
  // NPK en granulés, utilisé en premier s'il est coché : au sol avant plantation, au plus un tiers de l'azote (la moitié pour les céréales) et 400 kg/ha.
  // Sans autre engrais phosphaté, le reste se donne pendant la première moitié du cycle, en irrigation à la raie seulement : il ne se dissout pas bien.
  if (av.has("npk")) { const c = G.pr.npk.N, Qn = Math.min(D.N, D.P, D.K) / c, q0 = Math.min(Qn, 400, D.N * (g.lg ? 1 : g.kf ? .5 : 1 / 3) / c); put(fond, "npk", q0); n0 = q0 * c;
    if (!goutte && !["dap", "tsp", "map"].some(k => av.has(k))) nt = Math.min(Qn - q0, Math.max(0, D.P - n0) / c) * c;
    nb = Math.max(0, nb - n0); Pb = inj ? 0 : Math.max(0, D.P - n0 - nt); kb = Math.max(0, Math.min(kb - n0, D.K - n0 - nt)); X.P = Math.max(0, D.P - n0 - nt); X.K = Math.max(0, D.K - n0 - nt); }
  if (Pb > .001) { let r = Pb;
    if (av.has("dap")) { const q = av.has("tsp") ? Math.min(r / .46, (riz ? D.N : nb) / .18) : r / .46; put(fond, "dap", q); r -= q * .46; }
    if (r > .01 && av.has("tsp")) { put(fond, "tsp", r / .46); r = 0; }
    if (r > .01 && av.has("map")) { put(fond, "map", r / .61); r = 0; }
    if (r > .01) reste.P += r; X.P = 0; }
  const nP = (fond.dap || 0) * .18 + (fond.map || 0) * .12;
  if (nb - nP > .01 && av.has("ure")) put(fond, "ure", (nb - nP) / .46);
  X.N = Math.max(0, D.N - n0 - nt - nP - (fond.ure || 0) * .46);
  if (kb > .01 && av.has("sop")) { put(fond, "sop", kb / .5); X.K -= kb; }
  if (g.lg && X.N > .01) { reste.N += X.N; X.N = 0; }
  if (!inj) X.P = 0;

  /* ---------- Pendant la culture ---------- */
  const fin = Math.max(2, Math.floor(cy * g.f)), cv = G.cv[g.cv], poids = k => { const a = J.map((x, i) => i >= fin ? 0 : cv ? cv[k][Math.min(4, Math.floor(i * 5 / cy))] / (cy / 5) : x.et), t = a.reduce((u, v) => u + v, 0); return a.map(v => v / t); };
  const wn = poids("n"), wp = poids("p"), wk = poids("k");
  let dates;
  if (riz) dates = [20, cy - 62, cy - 43].filter((v, i, a) => v > (i ? a[i - 1] : 0) && v < cy);
  else { const pas = Math.max(1, Math.round(p.fq || (goutte ? 1 : 15))); dates = []; for (let t = 0; t < fin; t += pas) { const x = goutte ? t : ev.find(i => i >= t); if (x != null && x < fin && x !== dates[dates.length - 1]) dates.push(x); } if (!goutte && dates.length > 1) dates.shift(); }
  const alloue = q => { const o = {}; let { N, P, K, Ca, Mg } = q;
    if (P > .001) { const x = P / .61; put(o, "map", x); N -= x * .12; }
    if (Mg > .001) { if (av.has("mgs")) put(o, "mgs", Mg / .16); else reste.Mg = (reste.Mg || 0) + Mg; }
    N = Math.max(0, N);
    if (Ca > .001 && av.has("can")) { const x = Math.min(Ca / .263, N / .155); put(o, "can", x); N -= x * .155; Ca -= x * .263; }
    if (Ca > .001) reste.Ca = (reste.Ca || 0) + Ca;
    if (K > .001 && av.has("kno")) { const x = Math.min(K / .46, N / .13); put(o, "kno", x); N -= x * .13; K -= x * .46; }
    if (K > .001 && av.has("sop")) { put(o, "sop", K / .5); K = 0; }
    if (N > .001 && av.has("ure")) { put(o, "ure", N / .46); N = 0; }
    if (N > .001 && av.has("can")) { put(o, "can", N / .155); N = 0; }
    reste.N += Math.max(0, N); reste.K += Math.max(0, K); return o; };
  const som = (a, i, j) => { let t = 0; for (let k = i; k < j; k++) t += a[k]; return t; };
  if (X.N + X.P + X.K + X.Ca + X.Mg > .01) dates.forEach((t, i) => {
    const a = i ? t : 0, b = i + 1 < dates.length ? dates[i + 1] : cy, r = riz ? [.4, .4, .2][i] / [.4, .4, .2].slice(0, dates.length).reduce((u, v) => u + v) : null;
    const q = { N: X.N * (r ?? som(wn, a, b)), P: X.P * (r ?? som(wp, a, b)), K: X.K * (r ?? som(wk, a, b)), Ca: X.Ca * (r ?? som(wn, a, b)), Mg: X.Mg * (r ?? som(wn, a, b)) };
    const o = alloue(q); for (const k in o) o[k] *= ha; J[t].eng = o; });
  if (nt > .001) { const a = dates.filter(t => t <= cy / 2), b = a.length ? a : dates.slice(0, 1); b.forEach(t => { (J[t].eng ??= {}).npk = nt / G.pr.npk.N / b.length * ha; }); }

  /* ---------- Oligo-éléments ---------- */
  const bEau = (w.b || 0) * V / 1000, O = G.ol.map(x => {
    const v = s[x.i]; let st, d = 0;
    if (x.i === "mo") { st = !fini(s.ph) ? "x" : s.ph < 6 ? "c" : "ok"; d = st === "c" ? x.d[1] : 0; }
    else if (fini(v)) { st = v < x.c ? "c" : x.h && v <= x.h ? "m" : "ok"; d = st === "c" ? x.d[1] : st === "m" ? x.d[0] : 0; }
    else { st = "x"; d = x.i === "b" ? 0 : s.ph >= 7.5 ? x.d[1] : x.d[0]; }
    if (x.i === "b" && d && bEau >= d) { st = "w"; d = 0; }
    const alt = x.i === "fe" && s.ph < 6.5; return { i: x.i, n: x.n, na: x.na, st, d, prod: alt ? x.p2 : x.p, t: alt ? x.t2 : x.t };
  });
  // En goutte-à-goutte : réparti sur tous les jours de fertigation après l'installation ; sinon quatre pulvérisations foliaires.
  const jo = goutte ? dates.filter(t => t >= cy * .1) : [.2, .35, .5, .65].map(f => Math.round(cy * f));
  O.forEach(x => { x.g = x.d && jo.length ? x.d * 1000 * ha / jo.length : 0; x.gp = x.g / x.t; x.tot = x.d * 1000 * ha; x.ptot = x.tot / x.t; });
  jo.forEach(t => { J[t].oli = true; });

  /* ---------- Totaux et concentration ---------- */
  const tf = {}, ti = {}; for (const k in fond) tf[k] = fond[k] * ha;
  J.forEach(x => { for (const k in x.eng || {}) ti[k] = (ti[k] || 0) + x.eng[k]; });
  const elt = o => { const r = { N: 0, P: 0, K: 0, Ca: 0, Mg: 0 }; for (const k in o) for (const x in r) r[x] += o[k] * (G.pr[k][x] || 0); return r; };
  let ecm = 0; if (goutte) J.forEach(x => { if (x.eng && x.irr) { let kg = 0; for (const k in x.eng) if (k !== "ure") kg += x.eng[k]; x.ec = kg / x.irr / .64; ecm = Math.max(ecm, x.ec); } });

  /* ---------- Alertes ---------- */
  const mq = k => fini(w[k]) ? w[k] / EQ[k] : null, sar = [w.na, w.ca, w.mg].every(fini) && w.ca + w.mg > 0 ? mq("na") / Math.sqrt((mq("ca") + mq("mg")) / 2) : null;
  const rsc = [w.hco3, w.ca, w.mg].every(fini) ? mq("hco3") - mq("ca") - mq("mg") : null;
  if (["ca", "mg", "na", "hco3", "cl", "so4"].every(k => fini(w[k]))) { const c = mq("ca") + mq("mg") + mq("na") + (mq("k") || 0), a = mq("hco3") + mq("cl") + mq("so4") + (mq("no3") || 0);
    if (c + a > 0 && Math.abs(c - a) / (c + a) > .1) al("r", `Analyse d'eau incohérente : ${nf(c)} méq/L de cations contre ${nf(a)} méq/L d'anions. Vérifiez les chiffres et l'unité (mg/L ou méq/L).`, `تحليل الماء غير متوازن: ${nf(c)} ملي مكافئ/ل من الكاتيونات مقابل ${nf(a)} من الأنيونات. تحقق من الأرقام والوحدة.`);
    if (fini(w.ce) && (c < w.ce * 6 || c > w.ce * 15)) al("o", `La salinité (${nf(w.ce, 2)} dS/m) ne correspond pas à la somme des cations (${nf(c)} méq/L) : on attend environ 10 méq/L pour 1 dS/m. Vérifiez l'unité de la CE.`, `الملوحة (${nf(w.ce, 2)} dS/m) لا تتوافق مع مجموع الكاتيونات (${nf(c)} ملي مكافئ/ل): المنتظر حوالي 10 لكل 1 dS/m. تحقق من وحدة CE.`); }
  if (!fini(w.ce)) al("o", "Salinité de l'eau (CE) non saisie : aucune eau de lessivage n'est ajoutée.", "لم تدخل ملوحة الماء (CE): لم يضف ماء لغسل الأملاح.");
  else if (w.ce > 3) al("r", "Eau très salée (plus de 3 dS/m) : usage fortement limité selon la FAO.", "ماء شديد الملوحة (أكثر من 3 dS/m): استعماله محدود جدا حسب الفاو."); else if (w.ce >= .7) al("o", "Eau légèrement à moyennement salée (0,7 à 3 dS/m) : surveillez la salinité du sol.", "ماء خفيف إلى متوسط الملوحة (0,7 إلى 3 dS/m): راقب ملوحة التربة.");
  if (sar != null && fini(w.ce)) { const T = [[3, .7, .2], [6, 1.2, .3], [12, 1.9, .5], [20, 2.9, 1.3], [40, 5, 2.9]].find(x => sar <= x[0]);
    if (!T || w.ce < T[2]) al("r", `Sodium : SAR de ${nf(sar)} avec une CE de ${nf(w.ce, 2)} dS/m. L'eau risque fortement de fermer le sol (mauvaise infiltration). Apport de gypse à étudier avec un technicien.`, `الصوديوم: SAR يساوي ${nf(sar)} مع CE ${nf(w.ce, 2)} dS/m. خطر كبير لانسداد التربة وضعف تسرب الماء. ادرس إضافة الجبس مع تقني.`); else if (w.ce <= T[1]) al("o", `Sodium : SAR de ${nf(sar)}. Risque moyen de mauvaise infiltration de l'eau dans le sol.`, `الصوديوم: SAR يساوي ${nf(sar)}. خطر متوسط لضعف تسرب الماء في التربة.`); }
  if (rsc != null && rsc > 1.25) al(rsc > 2.5 ? "r" : "o", `Carbonate de sodium résiduel : ${nf(rsc, 2)} méq/L (bon en dessous de 1,25, nuisible au-dessus de 2,5).`, `كربونات الصوديوم المتبقية: ${nf(rsc, 2)} ملي مكافئ/ل (جيد تحت 1,25، ضار فوق 2,5).`);
  if (fini(w.cl) && mq("cl") >= 4) al(mq("cl") > 10 ? "r" : "o", `Chlorures : ${nf(mq("cl"))} méq/L, risque de brûlure sur les cultures sensibles. N'utilisez pas de chlorure de potassium.`, `الكلوريدات: ${nf(mq("cl"))} ملي مكافئ/ل، خطر احتراق الزراعات الحساسة. لا تستعمل كلوريد البوتاسيوم.`);
  if (w.b >= .7) al(w.b > 3 ? "r" : "o", `Bore de l'eau : ${nf(w.b, 2)} mg/L, risque de toxicité pour les cultures sensibles. N'ajoutez pas de bore.`, `بور الماء: ${nf(w.b, 2)} ملغ/ل، خطر تسمم الزراعات الحساسة. لا تضف البور.`);
  if (goutte && w.ph > 7.5 && mq("hco3") > 5) al("o", "Risque de dépôt de calcaire dans les goutteurs (pH au-dessus de 7,5 et bicarbonates au-dessus de 5 méq/L) : acidification de l'eau à étudier avec un technicien.", "خطر ترسب الكلس في النقاطات (pH فوق 7,5 وبيكربونات فوق 5 ملي مكافئ/ل): ادرس تحميض الماء مع تقني.");
  if (inj && (!fini(w.ph) || w.ph > 5.5) && !(w.ca < 20)) al("o", "Phosphore injecté : avec une eau calcaire et peu acide, il se dépose et bouche les goutteurs. L'apport avant plantation est plus sûr.", "الفوسفور المحقون: مع ماء كلسي وقليل الحموضة يترسب ويسد النقاطات. إضافته قبل الغرس أكثر أمانا.");
  if (fini(s.ph) && (s.ph < e.p[2] || s.ph > e.p[3])) al("r", `pH du sol ${nf(s.ph)} : hors des limites supportées par la culture (${nf(e.p[2])} à ${nf(e.p[3])}).`, `pH التربة ${nf(s.ph)}: خارج الحدود التي تحتملها الزراعة (${nf(e.p[2])} إلى ${nf(e.p[3])}).`); else if (fini(s.ph) && (s.ph < e.p[0] || s.ph > e.p[1])) al("o", `pH du sol ${nf(s.ph)} : supporté, mais hors de l'idéal (${nf(e.p[0])} à ${nf(e.p[1])}).`, `pH التربة ${nf(s.ph)}: محتمل لكنه خارج المثالي (${nf(e.p[0])} إلى ${nf(e.p[1])}).`);
  if (fini(s.ce) && e.e) { const P = [0, 10, 25, 50]; let q = s.ce <= e.e[0] ? 0 : 50; for (let i = 0; i < 3; i++) if (s.ce > e.e[i] && s.ce <= e.e[i + 1]) q = P[i] + (P[i + 1] - P[i]) * (s.ce - e.e[i]) / (e.e[i + 1] - e.e[i]);
    if (q >= 1) al(q >= 25 ? "r" : "o", `Sol salé (CEe ${nf(s.ce)} dS/m) : perte de rendement attendue ${s.ce > e.e[3] ? "de plus de 50" : "d'environ " + nf(q, 0)} %. Un lessivage avant plantation est à prévoir.`, `تربة مالحة (CEe ${nf(s.ce)} dS/m): نقص متوقع في المردود ${s.ce > e.e[3] ? "أكثر من 50" : "حوالي " + nf(q, 0)} %. يلزم غسل التربة قبل الغرس.`); }
  if (fini(s.mo) && s.mo / 1.724 < .5) al("o", `Sol pauvre en matière organique (${nf(s.mo)} %) : apportez du fumier bien décomposé.`, `تربة فقيرة بالمادة العضوية (${nf(s.mo)} %): أضف سمادا عضويا متحللا جيدا.`);
  if (ecm > .5) al(ecm > 1.5 ? "r" : "o", `Les engrais ajoutent jusqu'à ${nf(ecm, 2)} dS/m à l'eau, au-dessus du repère de 0,5 (FAO). ${p.fq > 1 ? "Fertilisez plus souvent, à plus petites doses." : "Vérifiez le rendement visé et surveillez la salinité du sol."}`, `الأسمدة تضيف حتى ${nf(ecm, 2)} dS/m إلى الماء، فوق المرجع 0,5 (الفاو). ${p.fq > 1 ? "سمد أكثر تواترا وبجرعات أصغر." : "تحقق من المردود المستهدف وراقب ملوحة التربة."}`);
  if (e.T) { const ms = [...new Set(J.map(x => x.m))].filter(m => (z.tn[m] + z.tx[m]) / 2 > e.T[3]); if (ms.length) al("r", "Une partie du cycle tombe dans des mois trop chauds pour cette culture dans cette zone : changez la date de plantation.", "جزء من الدورة يقع في أشهر حارة جدا لهذه الزراعة في هذه المنطقة: غير تاريخ الغرس."); }
  const nomM = (l, ar) => l.map(m => new Date(2024, m, 15).toLocaleDateString(ar ? "ar-MR-u-nu-latn" : "fr-FR", { month: "long" })).join(ar ? "، " : ", "), mois = [...new Set(J.map(x => x.m))];
  if (e.T && !se) { const ms = mois.filter(m => z.tn[m] < e.T[2]); if (ms.length) al("o", `Nuits trop froides pour cette culture (moins de ${nf(e.T[2])} °C en moyenne) : ${nomM(ms)}. La croissance s'arrête presque : changez la date ou protégez la culture.`, `ليال باردة جدا لهذه الزراعة (أقل من ${nf(e.T[2])} درجة في المتوسط): ${nomM(ms, 1)}. يكاد النمو يتوقف: غير التاريخ أو احم الزراعة.`); }
  // Calendrier de semis de la zone (FAO) : 15 jours de marge, et le temps de la pépinière pour les cultures repiquées.
  const cal = !se && (e.S || []).filter(x => x.z === z.s) || [], fen = cal.filter(x => x.a);
  if (fen.length && !cal.some(x => x.an)) {
    const an = +p.d.slice(0, 4), jr = (v, y) => { const [j, m] = v.split("/"); return Date.UTC(y, m - 1, j) / JOUR; }, t0 = Date.parse(p.d) / JOUR, dans = x => [an - 1, an].some(y => { const a = jr(x.a, y); let b = jr(x.b, y); if (b < a) b = jr(x.b, y + 1); return t0 >= a - 15 && t0 <= b + (e.rp ? 60 : 15); });
    if (!fen.some(dans)) { const ch = e.T && mois.filter(m => (z.tn[m] + z.tx[m]) / 2 > e.T[1] + 3) || [], jm = (v, ar) => { const [j, m] = v.split("/"); return new Date(Date.UTC(2024, m - 1, j)).toLocaleDateString(ar ? "ar-MR-u-nu-latn" : "fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }); };
      al(ch.length ? "r" : "o", `Date hors saison pour cette zone. Calendrier FAO : ${e.rp ? "semis en pépinière" : "semis ou plantation"} du ${fen.map(x => jm(x.a) + " au " + jm(x.b)).join(" ; du ")}.${ch.length ? ` Mois bien trop chauds pour cette culture : ${nomM(ch)}.` : ""} Le rendement visé n'est plus sûr : faites un petit essai avant d'engager votre argent.`, `تاريخ خارج الموسم في هذه المنطقة. تقويم الفاو: ${e.rp ? "البذر في المشتل" : "البذر أو الغرس"} من ${fen.map(x => jm(x.a, 1) + " إلى " + jm(x.b, 1)).join("، ومن ")}.${ch.length ? ` أشهر حارة جدا لهذه الزراعة: ${nomM(ch, 1)}.` : ""} لم يعد المردود المستهدف مضمونا: قم بتجربة صغيرة قبل إنفاق مالك.`); } }
  // Cycle plus long que le calendrier local : l'eau des jours en trop serait payée pour rien.
  const cl2 = se ? [] : cal.filter(x => x.c), cM = Math.max(0, ...cl2.map(x => x.c[1]));
  if (cM && cy > cM) { const c0 = Math.min(...cl2.map(x => x.c[0])), jw = J.reduce((t, x) => t + x.br, 0) * ha / cy;
    al("o", `Durée au champ : ${cy} jours, alors que le calendrier local donne ${c0} à ${cM} jours${e.rp ? ", pépinière comprise" : ""}. Mettez la durée de votre variété : chaque jour compté en trop ajoute environ ${nf(jw, jw < 10 ? 1 : 0)} m³ d'eau.`, `المدة في الحقل: ${cy} يوما، بينما يعطي التقويم المحلي ${c0} إلى ${cM} يوما${e.rp ? " مع المشتل" : ""}. اكتب مدة صنفك: كل يوم زائد يضيف حوالي ${nf(jw, jw < 10 ? 1 : 0)} م³ من الماء.`); }
  // Pompe : durée de fonctionnement par jour au moment le plus exigeant.
  if (p.deb > 0) { const mx = Math.max(...J.filter(x => x.irr).map(x => x.irr / (x.nj || 1))), h = mx / p.deb;
    if (h > 12) { const sm = ha * 10 / h, dm = mx / 10;
      al(h > 20 ? "r" : "o", `Pompe trop faible : au moment le plus chaud il faudrait ${nf(mx, mx < 10 ? 1 : 0)} m³ par jour, soit ${nf(h)} heures de pompage${h > 24 ? ", plus qu'une journée entière" : ""}. ${h > 20 ? "La culture manquera d'eau. " : ""}En pompant 10 heures par jour, ce débit suffit pour ${nf(sm, sm < 1 ? 2 : 1)} ha environ ; pour toute la parcelle, il faut ${nf(dm)} m³/h.`, `المضخة ضعيفة: في أشد الأيام يلزم ${nf(mx, mx < 10 ? 1 : 0)} م³ في اليوم، أي ${nf(h)} ساعة ضخ${h > 24 ? "، أكثر من يوم كامل" : ""}. ${h > 20 ? "ستعاني الزراعة من نقص الماء. " : ""}بالضخ 10 ساعات في اليوم يكفي هذا التدفق حوالي ${nf(sm, sm < 1 ? 2 : 1)} هكتار؛ ولكل الحقل يلزم ${nf(dm)} م³/ساعة.`); } }
  // Nitrate de calcium compté faute d'analyse du calcium.
  if (ti.can > 1 && cap == null && !caOk && av.has("ure")) al("i", `Nitrate de calcium : ${nf(ti.can, ti.can < 10 ? 1 : 0)} kg sont comptés parce que le calcium du sol n'est pas analysé (calcium et CEC). Si l'analyse montre qu'il y en a assez, ${nf(ti.can * .155 / .46, ti.can < 30 ? 1 : 0)} kg d'urée apportent le même azote : comparez les prix.`, `نترات الكالسيوم: حسبت ${nf(ti.can, ti.can < 10 ? 1 : 0)} كغ لأن كالسيوم التربة لم يحلل (الكالسيوم و CEC). إذا أظهر التحليل أنه كاف، فإن ${nf(ti.can * .155 / .46, ti.can < 30 ? 1 : 0)} كغ من اليوريا تعطي نفس الآزوت: قارن الأسعار.`);
  // Pluie mensuelle moyenne de la zone (champ r), quand elle est connue.
  if (z.r && !se) { const ms = mois.filter(m => { const l = J.filter(x => x.m === m); return z.r[m] / 30.4 >= l.reduce((t, x) => t + x.et, 0) / l.length; }); if (ms.length) al("o", `Pluie : en ${nomM(ms)}, il pleut en moyenne plus que ce que la culture consomme (jusqu'à ${nf(Math.max(...ms.map(m => z.r[m])), 0)} mm par mois). Les quantités d'eau du tableau sont calculées sans pluie : n'arrosez que pendant les périodes sèches, drainez la parcelle et fractionnez l'azote, que la pluie emporte.`, `المطر: في ${nomM(ms, 1)} يفوق متوسط المطر استهلاك الزراعة (حتى ${nf(Math.max(...ms.map(m => z.r[m])), 0)} مم في الشهر). كميات الماء في الجدول محسوبة دون مطر: لا تسق إلا في الفترات الجافة، وصرف ماء الحقل، وقسم الآزوت الذي يجرفه المطر.`); }
  if (se) { const tm = Math.max(...J.map(x => z.tx[x.m]));
    if (tm > se.t) al(tm >= 35 ? "r" : "o", `Serre trop chaude : dehors, le maximum moyen atteint ${nf(tm, 0)} °C pendant ce cycle. Au-dessus de 27 à 28 °C, l'aération ne suffit plus toujours (FAO). Ouvrez les côtés et le toit, blanchissez le plastique, évitez les mois les plus chauds, ou préférez un abri en filet.`, `البيت المحمي حار جدا: في الخارج يبلغ متوسط الحرارة القصوى ${nf(tm, 0)} درجة خلال هذه الدورة. فوق 27 إلى 28 درجة لا تكفي التهوية دائما (الفاو). افتح الجوانب والسقف، وبيض البلاستيك، وتجنب الأشهر الأكثر حرارة، أو فضل مأوى من الشباك.`);
    al("i", "Sous serre, la pluie ne lave pas le sol : les sels s'accumulent. Mesurez la salinité du sol à chaque culture et lessivez entre deux cultures si elle monte.", "في البيت المحمي لا يغسل المطر التربة فتتراكم الأملاح. قس ملوحة التربة مع كل زراعة واغسلها بين زراعتين إذا ارتفعت."); }
  const NM = { N: ["azote", "الآزوت"], P: ["phosphore (P₂O₅)", "الفوسفور (P₂O₅)"], K: ["potasse (K₂O)", "البوتاس (K₂O)"], Ca: ["calcium (CaO)", "الكالسيوم (CaO)"], Mg: ["magnésium (MgO)", "المغنيسيوم (MgO)"] };
  for (const k in reste) if (reste[k] * ha > Math.max(.05, .03 * D[k] * ha)) al(k === "Ca" ? "i" : "o", `Il manque ${nf(reste[k])} kg/ha de ${NM[k][0]} : ${k === "Ca" ? "en apporter plus donnerait trop d'azote. Le sol en fournit le plus souvent ; du gypse avant plantation peut compléter." : "les engrais cochés ne suffisent pas. Cochez un autre engrais."}`, `ينقص ${nf(reste[k])} كغ/هكتار من ${NM[k][1]}: ${k === "Ca" ? "زيادته تعطي آزوتا أكثر من اللازم. التربة توفره غالبا، ويمكن إكماله بالجبس قبل الغرس." : "الأسمدة المختارة لا تكفي. اختر سمادا آخر."}`);
  if (!g.fx && lim.N || lim.K && !gc) { const f = [], a = []; if (lim.N && !g.fx) { f.push(`${nf(lim.N, 0)} kg/ha d'azote (limite : ${nf(g.nm, 0)})`); a.push(`${nf(lim.N, 0)} كغ/هكتار من الآزوت (الحد: ${nf(g.nm, 0)})`); } if (lim.K && !gc) { f.push(`${nf(lim.K, 0)} kg/ha de potasse (limite : ${nf(g.km, 0)})`); a.push(`${nf(lim.K, 0)} كغ/هكتار من البوتاس (الحد: ${nf(g.km, 0)})`); }
    al("o", `Rendement visé élevé : il faudrait ${f.join(" et ")}. Le calcul s'arrête au haut des doses conseillées. ${int ? "En culture intensive, la plante a souvent besoin de moins d'éléments par tonne : suivez la culture avec des analyses de feuilles." : "Entrez un rendement déjà obtenu dans votre zone."}`, `المردود المستهدف مرتفع: يلزم ${a.join(" و ")}. يتوقف الحساب عند أعلى الجرعات الموصى بها. ${int ? "في الزراعة المكثفة تحتاج النبتة غالبا عناصر أقل لكل طن: تابع الزراعة بتحاليل الأوراق." : "أدخل مردودا سبق تحقيقه في منطقتك."}`); }
  if (![s.p, s.k].every(fini)) al("o", "Phosphore ou potassium du sol non saisi. Pour le phosphore, le calcul prend la dose d'un sol pauvre ; pour la potasse, ce que la récolte emporte. Une analyse du sol peut réduire la dépense.", "لم يدخل فوسفور أو بوتاسيوم التربة. للفوسفور يأخذ الحساب جرعة تربة فقيرة، وللبوتاس ما تأخذه الغلة. تحليل التربة قد يخفض التكلفة.");
  if (p.fum > FMAX) al("i", `Fumier : vous en apportez ${nf(p.fum)} t/ha, le calcul n'en déduit que ${FMAX} t/ha des engrais. Il se décompose lentement et sa richesse varie : le reste nourrit surtout le sol pour les cultures suivantes.`, `السماد العضوي: تضيف ${nf(p.fum)} طن/هكتار، والحساب لا يخصم من الأسمدة إلا ${FMAX} طن/هكتار. فهو يتحلل ببطء وتختلف قيمته: والباقي يغذي التربة خاصة للزراعات القادمة.`);
  if (npk0) { if (riz) al("i", "NPK non utilisé pour le riz : une partie de son azote se perd dans l'eau de la rizière. Le calcul garde le DAP et l'urée.", "لا يستعمل NPK للأرز: يضيع جزء من آزوته في ماء الحقل. يحتفظ الحساب بـ DAP واليوريا.");
    else if (fond.npk) al("i", `NPK 15-15-15 : à mélanger au sol ou à épandre${goutte ? ", jamais dans la cuve du goutte-à-goutte : il bouche les goutteurs" : ""}.${p.c === "fraise" || mq("cl") >= 4 || s.ce > 2 ? " Prenez un NPK à base de sulfate, sans chlore." : ""}`, `NPK 15-15-15: يخلط بالتربة أو ينثر${goutte ? "، ولا يوضع أبدا في خزان التنقيط لأنه يسد النقاطات" : ""}.${p.c === "fraise" || mq("cl") >= 4 || s.ce > 2 ? " اختر NPK من نوع الكبريتات، دون كلور." : ""}`); }
  A.sort((a, b) => "roi".indexOf(a.n) - "roi".indexOf(b.n));

  return { se: !!se, kcs: !!ks, J, L, dates, fin, lr, eff, V, etc, eau: J.reduce((t, x) => t + x.br, 0) * ha, B, D, lim, pMin, so, ea, fu, cP, cK, caOk, mgOk, cap, mgp, effN, fond: tf, inj: ti, tot: elt(Object.fromEntries([...new Set([...Object.keys(tf), ...Object.keys(ti)])].map(k => [k, (tf[k] || 0) + (ti[k] || 0)]))), reste, O, jo, ecm, sar, rsc, A, goutte, riz, cy, ha };
}
