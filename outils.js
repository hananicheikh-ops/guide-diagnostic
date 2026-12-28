// Outils du tableau de bord (administrateurs) : fertigation et irrigation, phytosanitaires.
import { calcule, verifie, stades, cycle, isoJ, BORNES } from "./ferti.js?v=50";
import { programme, creneaux } from "./prog.js?v=50";
const $ = i => document.getElementById(i);
let X, esc, AR, t, cur = null, res = null, L = {}, chargees = false, phy = { c: "", f: "", d: "", dp: "", cy: "", pl: "", vue: "" };
const nf = (v, d = 1) => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: d });
const u = v => `<bdi dir="ltr">${v}</bdi>`;
const nom = o => esc((AR && o.na) || o.n);
const jourA = (iso, o = { day: "numeric", month: "long", year: "numeric" }) => new Date(iso + "T00:00:00Z").toLocaleDateString(AR ? "ar-MR-u-nu-latn" : "fr-FR", { ...o, timeZone: "UTC" });
const auj = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const poids = kg => kg >= 100 ? `${u(nf(kg, 0))} ${t("kg", "كغ")}` : kg >= 1 ? `${u(nf(kg, 1))} ${t("kg", "كغ")}` : `${u(nf(kg * 1000, kg < .01 ? 1 : 0))} ${t("g", "غ")}`;
const vol = m => m >= 1 ? `${u(nf(m, m < 100 ? 1 : 0))} ${t("m³", "م³")}` : `${u(nf(m * 1000, 0))} ${t("litres", "لتر")}`;
const table = (h, r, c = "stack") => `<div class="tscroll"><table class="${c}"><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${r.map(l => `<tr>${l.map((x, i) => `<td data-l="${h[i]}">${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const crop = c => X.C().find(x => x.id === c), zone = z => X.Q().E.z.find(x => x.id === z);

export function initOutils(ctx) {
  X = ctx; ({ esc, AR } = ctx); t = (f, a) => AR ? a : f;
  const b = $("outils"), Q = X.Q();
  if (!Q?.G || !Q?.V) { b.innerHTML = Q ? `<p class="small">${t("Les outils Fertigation et Phytosanitaires apparaîtront ici après l'import du nouveau fichier contenu-guide.json.", "ستظهر أداتا الري التسميدي والمكافحة هنا بعد استيراد ملف contenu-guide.json الجديد.")}</p>` : ""; return; }
  b.innerHTML = `<button type="button" class="outb" data-o="ferti" aria-expanded="false"><b>${t("Fertigation et irrigation", "الري والتسميد")}</b><span>${t("Vos parcelles, l'eau et les engrais de chaque jour", "حقولك، الماء والأسمدة لكل يوم")}</span></button><button type="button" class="outb" data-o="phyto" aria-expanded="false"><b>${t("Phytosanitaires", "المكافحة")}</b><span>${t("Programme du cycle, prévention, traitement, heure", "برنامج الدورة، الوقاية، العلاج، الساعة")}</span></button>`;
  b.onclick = e => { const o = e.target.closest("[data-o]"); if (o) ouvre(o.dataset.o === b.dataset.a ? "" : o.dataset.o); };
  if (b.dataset.a) ouvre(b.dataset.a, true);
}
export function fermeOutils() { const b = $("outils"); if (b) { b.dataset.a = ""; b.innerHTML = ""; $("outil").innerHTML = ""; $("outil").hidden = true; } cur = res = null; L = {}; chargees = false; phy = { c: "", f: "", d: "", dp: "", cy: "", pl: "", vue: "" }; }
async function ouvre(o, garde) {
  const b = $("outils"); b.dataset.a = o; b.querySelectorAll("[data-o]").forEach(x => { x.classList.toggle("on", x.dataset.o === o); x.setAttribute("aria-expanded", x.dataset.o === o); });
  $("outil").hidden = !o; if (garde && $("outil").innerHTML) return;
  if (o === "phyto") return phyto();
  if (o === "ferti") { cur = res = null; await charge(); liste(); }
}

/* ---------- Parcelles ---------- */
async function charge() {
  if (chargees) return;
  $("outil").innerHTML = `<p class="small">${t("Chargement…", "جار التحميل…")}</p>`;
  try { const s = await X.lire(); L = {}; for (const [k, v] of Object.entries(s || {})) if (v) L[k] = v; chargees = true; }
  catch (e) { L = {}; $("outil").dataset.e = "1"; }
}
const vide = () => ({ n: "", c: "", z: "rosso", d: auj(), ha: null, y: null, cy: null, irr: "g", tx: "s", fq: null, fum: null, deb: null, pm: "f", pr: Object.keys(X.Q().G.pr), sol: { pu: "el", ku: "el", cu2: "mg" }, eau: { u: "mg", cu: "dS" } });
function liste() {
  const l = Object.entries(L).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)), err = !chargees;
  $("outil").innerHTML = `<div class="outh"><h3>${t("Fertigation et irrigation", "الري والتسميد")}</h3><button type="button" class="btn" id="pNew">${t("Nouvelle parcelle", "حقل جديد")}</button></div>
  ${err ? `<p class="al r">${t("Les parcelles enregistrées n'ont pas pu être lues. Vérifiez la connexion et rechargez la page.", "تعذرت قراءة الحقول المسجلة. تحقق من الاتصال وأعد تحميل الصفحة.")}</p>` : ""}
  ${l.length ? `<div class="parcs">${l.map(([k, p]) => { const c = crop(p.c), z = zone(p.z), j = Math.round((Date.parse(auj()) - Date.parse(p.d)) / 864e5) + 1; return `<div class="parc"><div><b>${esc(p.n || t("Sans nom", "دون اسم"))}</b><br><span class="small">${esc(c?.n || p.c)} · ${z ? nom(z) : ""} · ${u(nf(p.ha, 3))} ${t("ha", "هكتار")}<br>${j < 1 ? t("Plantation le ", "الغرس يوم ") + jourA(p.d) : j > p.cy ? t("Cycle terminé", "انتهت الدورة") : `${t("Jour", "اليوم")} ${u(j + " / " + p.cy)}`}</span></div><div class="parcb"><button type="button" class="btn sm" data-p="${esc(k)}">${t("Ouvrir", "فتح")}</button><button type="button" class="btn ghost sm" data-s="${esc(k)}">${t("Supprimer", "حذف")}</button></div></div>`; }).join("")}</div>` : err ? "" : `<p>${t("Aucune parcelle pour le moment. Faites analyser le sol et l'eau, puis créez votre première parcelle.", "لا يوجد حقل بعد. حلل التربة والماء ثم أنشئ أول حقل.")}</p>`}`;
  $("pNew").onclick = () => { cur = { id: null, p: vide() }; form(); };
  $("outil").querySelectorAll("[data-p]").forEach(b => b.onclick = () => { cur = { id: b.dataset.p, p: JSON.parse(JSON.stringify(L[b.dataset.p])) }; form(); lance(); });
  $("outil").querySelectorAll("[data-s]").forEach(b => b.onclick = async () => { const p = L[b.dataset.s]; if (!await X.confirme(t(`Supprimer la parcelle « ${p.n || "Sans nom"} » ?`, `حذف الحقل «${p.n || "دون اسم"}»؟`))) return; try { await X.ecrire(b.dataset.s, null); delete L[b.dataset.s]; } catch (e) { alert(t("Suppression impossible. Réessayez.", "تعذر الحذف. أعد المحاولة.")); } liste(); });
}
const SOL = ["ph", "ce", "mo", "nmin", "p", "k", "ca", "mg", "cec", "fe", "mn", "zn", "cu", "b"], EAU = ["ce", "ph", "ca", "mg", "na", "k", "hco3", "cl", "so4", "no3", "b"];
function form() {
  const p = cur.p, Q = X.Q(), G = Q.G, lire = k => k.split(".").reduce((o, x) => o?.[x], p);
  const num = (k, l, un, aide) => `<label class="fc"><span>${l}${un ? ` <small>(${u(un)})</small>` : ""}</span><input type="text" inputmode="decimal" autocomplete="off" data-k="${k}" value="${lire(k) == null ? "" : esc(String(lire(k)).replace(".", ","))}">${aide ? `<small id="h-${k}">${aide}</small>` : ""}</label>`;
  const sel = (k, l, o) => `<label class="fc"><span>${l}</span><select data-k="${k}">${o.map(([v, n]) => `<option value="${esc(v)}"${String(lire(k) ?? "") === v ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
  const an = (o, k) => { const [, , un, f, a] = BORNES[o + "." + k]; return num(o + "." + k, t(f, a).replace(/ (du sol|de l'eau)$| (التربة|الماء)$/, ""), o === "eau" ? (k === "ce" || k === "ph" || k === "b" ? (k === "b" ? "mg/L" : "") : "") : ["p", "k", "ca", "mg"].includes(k) ? "" : un); };
  $("outil").innerHTML = `<div class="outh"><h3>${cur.id ? esc(p.n || t("Parcelle", "الحقل")) : t("Nouvelle parcelle", "حقل جديد")}</h3><button type="button" class="btn ghost" id="pBack">${t("Toutes les parcelles", "كل الحقول")}</button></div>
  <form id="pForm" novalidate>
  <fieldset><legend>${t("La parcelle", "الحقل")}</legend><div class="fg">
    <label class="fc"><span>${t("Nom de la parcelle", "اسم الحقل")}</span><input type="text" data-k="n" maxlength="60" value="${esc(p.n)}"></label>
    ${sel("c", t("Culture", "الزراعة"), [["", t("Choisir…", "اختر…")], ...X.C().map(c => [c.id, c.n])])}
    ${sel("z", t("Zone", "المنطقة"), Q.E.z.map(z => [z.id, (AR && z.na) || z.n]))}
    <label class="fc"><span id="lDate">${t("Date de plantation ou de semis au champ", "تاريخ الغرس أو البذر في الحقل")}</span><input type="date" data-k="d" value="${esc(p.d)}"></label>
    ${num("ha", t("Surface", "المساحة"), "ha", t("1 000 m² = 0,1 ha", "1000 م² = 0,1 هكتار"))}
    ${num("y", t("Rendement visé", "المردود المستهدف"), "t/ha", " ")}
    ${num("cy", t("Durée au champ, jusqu'à la fin de la récolte", "المدة في الحقل حتى نهاية الجني"), t("jours", "أيام"), " ")}
    ${sel("tx", t("Type de sol", "نوع التربة"), [["s", t("Sableux", "رملية")], ["l", t("Limoneux", "طميية")], ["a", t("Argileux", "طينية")]])}
    ${sel("irr", t("Irrigation", "الري"), [["g", t("Goutte-à-goutte", "بالتنقيط")], ["r", t("Raie ou bassin", "خطوط أو أحواض")]])}
    ${num("deb", t("Débit de l'installation (facultatif)", "تدفق التجهيز (اختياري)"), "m³/h")}
    ${num("fum", t("Fumier de bovins apporté avant plantation", "سماد الأبقار المضاف قبل الغرس"), "t/ha")}
  </div></fieldset>
  <fieldset><legend>${t("Analyse du sol", "تحليل التربة")}</legend><p class="small">${t("Laissez vide ce qui n'a pas été analysé. Recopiez les chiffres du laboratoire et choisissez son unité.", "اترك فارغا ما لم يحلل. انقل أرقام المختبر واختر وحدته.")}</p><div class="fg">
    ${SOL.map(k => an("sol", k)).join("")}
    ${sel("sol.pu", t("Unité du phosphore", "وحدة الفوسفور"), [["el", t("mg/kg de P", "ملغ/كغ من P")], ["ox", t("mg/kg de P₂O₅", "ملغ/كغ من P₂O₅")]])}
    ${sel("sol.ku", t("Unité du potassium", "وحدة البوتاسيوم"), [["el", t("mg/kg de K", "ملغ/كغ من K")], ["ox", t("mg/kg de K₂O", "ملغ/كغ من K₂O")], ["meq", t("méq/100 g", "ملي مكافئ/100 غ")]])}
    ${sel("sol.cu2", t("Unité du calcium et du magnésium", "وحدة الكالسيوم والمغنيسيوم"), [["mg", t("mg/kg", "ملغ/كغ")], ["meq", t("méq/100 g", "ملي مكافئ/100 غ")]])}
  </div><p class="small">${t("Méthodes attendues : phosphore Olsen, potassium à l'acétate d'ammonium, oligo-éléments au DTPA, bore à l'eau chaude, CEe sur extrait de sol saturé.", "الطرق المطلوبة: فوسفور Olsen، بوتاسيوم بأسيتات الأمونيوم، العناصر الصغرى DTPA، البور بالماء الساخن، CEe على مستخلص تربة مشبعة.")}</p></fieldset>
  <fieldset><legend>${t("Analyse de l'eau", "تحليل الماء")}</legend><div class="fg">
    ${EAU.map(k => an("eau", k)).join("")}
    ${sel("eau.cu", t("Unité de la CE", "وحدة CE"), [["dS", "dS/m = mS/cm"], ["uS", "µS/cm"]])}
    ${sel("eau.u", t("Unité des éléments (sauf bore)", "وحدة العناصر (ما عدا البور)"), [["mg", t("mg/L", "ملغ/ل")], ["meq", t("méq/L", "ملي مكافئ/ل")]])}
  </div></fieldset>
  <fieldset><legend>${t("Les engrais", "الأسمدة")}</legend><div class="fg">
    <label class="fc" id="fFq"><span>${t("Fertiliser", "التسميد")}</span><select data-k="fq"></select></label>
    <label class="fc" id="fPm"><span>${t("Phosphore", "الفوسفور")}</span><select data-k="pm"><option value="f"${p.pm !== "i" ? " selected" : ""}>${t("Avant plantation (conseillé)", "قبل الغرس (موصى به)")}</option><option value="i"${p.pm === "i" ? " selected" : ""}>${t("Injecté avec du MAP", "محقون بسماد MAP")}</option></select></label></div>
    <p class="small">${t("Cochez les engrais que vous pouvez acheter :", "حدد الأسمدة التي يمكنك شراؤها:")}</p><div class="chk">${Object.entries(G.pr).map(([k, x]) => `<label><input type="checkbox" data-pr="${k}"${p.pr.includes(k) ? " checked" : ""}> <span>${nom(x)}</span></label>`).join("")}</div></fieldset>
  <div class="fa"><button type="submit" class="btn">${t("Calculer", "احسب")}</button><button type="button" class="btn ghost" id="pSave">${t("Enregistrer la parcelle", "سجل الحقل")}</button><span id="pMsg" role="status"></span></div></form><div id="pRes"></div>`;
  const F = $("pForm"), fq = () => { const g = p.irr === "g", o = g ? [1, 2, 3, 7] : [10, 15, 21, 30], v = o.includes(+p.fq) ? +p.fq : g ? 1 : 15; p.fq = v; $("fFq").querySelector("select").innerHTML = o.map(n => `<option value="${n}"${n === v ? " selected" : ""}>${n === 1 ? t("Chaque jour", "كل يوم") : n === 7 ? t("Chaque semaine", "كل أسبوع") : t(`Tous les ${n} jours`, `كل ${n} ${n <= 10 ? "أيام" : "يوما"}`)}</option>`).join(""); $("fPm").hidden = !g; $("fFq").hidden = p.c === "riz"; };
  const defs = force => { const g = G.c[p.c], e = Q.E.c[p.c]; if (!g) return; const cy = cycle(e, g), set = (k, v) => { p[k] = v; F.querySelector(`[data-k="${k}"]`).value = v == null ? "" : String(v).replace(".", ","); };
    if (force) { set("y", g.y); set("cy", g.jn && !g.cy ? null : cy); p.irr = g.kf || g.lg ? "r" : "g"; p.fq = null; F.querySelector('[data-k="irr"]').value = p.irr; }
    $("h-y").textContent = t(`Maximum accepté : ${nf(g.ym)} t/ha`, `الحد الأقصى المقبول: ${nf(g.ym)} طن/هكتار`);
    const S = (e.S || []).filter(x => x.z === zone(p.z)?.s); $("h-cy").textContent = g.jn ? t(`Repère : ${g.jn}`, `مرجع: ${g.jna}`) : t(`FAO : ${cy} jours`, `الفاو: ${cy} يوما`) + (S.length ? t(` ; calendrier local : ${S[0].c[0]} à ${S[0].c[1]} jours${e.rp ? ", pépinière comprise" : ""}`, `؛ التقويم المحلي: ${S[0].c[0]} إلى ${S[0].c[1]} يوما${e.rp ? " مع المشتل" : ""}`) : "");
    $("lDate").textContent = e.rp ? t("Date de repiquage au champ", "تاريخ الشتل في الحقل") : t("Date de plantation ou de semis au champ", "تاريخ الغرس أو البذر في الحقل"); fq(); };
  F.addEventListener("input", ev => { const k = ev.target.dataset.k; $("pMsg").textContent = ""; if (ev.target.dataset.pr) { p.pr = [...F.querySelectorAll("[data-pr]:checked")].map(x => x.dataset.pr); return perime(); } if (!k) return;
    let v = ev.target.value; if (ev.target.inputMode === "decimal") { const s = v.replace(/[\s\u00a0\u202f]/g, "").replace(",", "."); v = s === "" ? null : /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN; ev.target.setAttribute("aria-invalid", Number.isNaN(v)); }
    const [a, b] = k.split("."); if (b) p[a] = { ...p[a], [b]: v }; else p[k] = k === "fq" ? +v : v;
    if (k === "c") defs(true); if (k === "z") defs(); if (k === "irr") { if (p.c === "riz") { p.irr = "r"; ev.target.value = "r"; } p.fq = null; fq(); } perime(); });
  F.onsubmit = ev => { ev.preventDefault(); if (lance()) $("pRes").scrollIntoView({ block: "start", behavior: "smooth" }); };
  $("pBack").onclick = () => { cur = res = null; liste(); };
  $("pSave").onclick = async () => { const E = verifie(p, Q.E.c[p.c], zone(p.z), G); if (E.length) return erreurs(E); const id = cur.id || "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), v = JSON.parse(JSON.stringify({ ...p, t: Date.now() })); $("pSave").disabled = true;
    try { await X.ecrire(id, v); L[id] = v; cur.id = id; $("pMsg").textContent = t("Parcelle enregistrée.", "تم تسجيل الحقل."); lance(); } catch (e) { $("pMsg").textContent = t("Enregistrement impossible. Vérifiez la connexion et réessayez.", "تعذر التسجيل. تحقق من الاتصال وأعد المحاولة."); } $("pSave").disabled = false; };
  fq(); defs();
}
const perime = () => { if (res) { res = null; $("pRes").innerHTML = `<p class="al o">${t("Les données ont changé : appuyez sur « Calculer » pour mettre à jour le résultat.", "تغيرت المعطيات: اضغط «احسب» لتحديث النتيجة.")}</p>`; } };
const erreurs = E => { res = null; $("pRes").innerHTML = `<div class="al r"><b>${t("À corriger avant le calcul :", "يجب التصحيح قبل الحساب:")}</b><ul>${E.map(x => `<li>${esc(x[AR ? 1 : 0])}</li>`).join("")}</ul></div>`; $("pRes").scrollIntoView({ block: "nearest" }); };
function lance() {
  const p = cur.p, Q = X.Q(), e = Q.E.c[p.c], z = zone(p.z), E = verifie(p, e, z, Q.G); if (E.length) { erreurs(E); return false; }
  res = calcule(p, e, z, Q.G); resultat(); return true;
}
const ST = () => [t("Début", "البداية"), t("Croissance", "النمو"), t("Pleine végétation", "ذروة النمو"), t("Fin de cycle", "نهاية الدورة")];
const engrais = o => Object.entries(o || {}).map(([k, v]) => `${nom(X.Q().G.pr[k])}${t(" : ", ": ")}<b>${poids(v)}</b>`);
function jour(i) {
  const r = res, x = r.J[i], G = X.Q().G, p = cur.p; let c = 0; const st = r.L.findIndex(l => (c += l) > i);
  const cuve = b => Object.entries(x.eng || {}).filter(([k]) => G.pr[k].b === b), ol = x.oli ? r.O.filter(o => o.g) : [], eauC = l => Math.ceil(l.reduce((s, [k, v]) => s + v * (G.pr[k].l || 1), 0));
  const bac = (n, l, o) => l.length || o.length ? `<div class="cuve"><h5>${n}</h5><ul>${l.map(([k, v]) => `<li>${nom(G.pr[k])}${t(" : ", ": ")}<b>${poids(v)}</b></li>`).join("")}${o.map(q => `<li>${nom(q)}${t(", ", "، ")}${u(esc(q.prod))}${t(" : ", ": ")}<b>${poids(q.gp / 1000)}</b></li>`).join("")}</ul>${l.length ? `<p class="small">${t("Dissoudre dans au moins", "يذاب في")} ${u(nf(Math.max(1, eauC(l)), 0))} ${t("litres d'eau.", "لترا من الماء على الأقل.")}</p>` : ""}</div>` : "";
  const A = cuve("A"), B = cuve("B");
  return `<p class="jt"><b>${t("Jour", "اليوم")} ${u(i + 1 + " / " + r.cy)}</b> · ${jourA(x.d)} · ${ST()[st]}</p>
  <p class="jeau">${x.irr ? `${t("Eau à apporter :", "الماء المطلوب:")} <b class="eaun">${vol(x.irr)}</b>${x.nj > 1 ? ` <span class="small">${t(`pour les ${x.nj} jours qui viennent`, `للأيام ${x.nj} القادمة`)}</span>` : ""}${p.deb ? `<br><span class="small">${t("Durée d'arrosage :", "مدة الري:")} ${u(duree(x.irr / p.deb))}</span>` : ""}` : `<b>${t("Pas d'arrosage ce jour.", "لا ري في هذا اليوم.")}</b>`}</p>
  ${r.goutte ? (A.length || B.length || ol.length ? `<div class="eaug">${bac(t("Cuve A", "الخزان A"), A, [])}${bac(t("Cuve B, à part", "الخزان B، منفصل"), B, ol)}</div>` : `<p>${t("Pas d'engrais ce jour.", "لا تسميد في هذا اليوم.")}</p>`)
    : `${x.eng ? `<p><b>${t("Engrais à épandre avant l'arrosage :", "الأسمدة التي تنثر قبل الري:")}</b></p><ul>${engrais(x.eng).map(s => `<li>${s}</li>`).join("")}</ul>` : `<p>${t("Pas d'engrais ce jour.", "لا تسميد في هذا اليوم.")}</p>`}${ol.length ? `<p><b>${t("Oligo-éléments, en pulvérisation sur les feuilles le soir :", "العناصر الصغرى رشا على الأوراق مساء:")}</b></p><ul>${ol.map(q => `<li>${nom(q)}${t(", ", "، ")}${u(esc(q.prod))}${t(" : ", ": ")}<b>${poids(q.gp / 1000)}</b></li>`).join("")}</ul>` : ""}`}`;
}
const duree = h => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`; };
function resultat() {
  const r = res, p = cur.p, Q = X.Q(), G = Q.G, g = G.c[p.c], e = Q.E.c[p.c], pr = G.pr, h = x => x / r.ha;
  const now = Math.round((Date.parse(auj()) - Date.parse(p.d)) / 864e5), i0 = Math.min(r.cy - 1, Math.max(0, now));
  const CL = { x: t("non analysé", "لم يحلل"), f: t("pauvre", "فقير"), m: t("moyen", "متوسط"), e: t("riche", "غني"), t: t("très riche", "غني جدا") }, kg = v => v == null ? "–" : u(nf(v, 0));
  const OS = { h: t("non analysé, sol calcaire : dose pleine", "لم يحلل، تربة كلسية: جرعة كاملة"), x: t("non analysé : petite dose d'entretien", "لم يحلل: جرعة صيانة صغيرة"), c: t("carence", "نقص"), m: t("réserve moyenne", "رصيد متوسط"), ok: t("suffisant", "كاف"), w: t("fourni par l'eau", "يوفره الماء") };
  const bl = [["N", t("Azote (N)", "الآزوت (N)"), r.so.N, r.ea.N, r.fu.N, g.sn || p.sol?.nmin != null ? null : CL.x], ["P", t("Phosphore (P₂O₅)", "الفوسفور (P₂O₅)"), null, 0, r.fu.P, CL[r.cP]], ["K", t("Potasse (K₂O)", "البوتاس (K₂O)"), null, r.ea.K, r.fu.K, CL[r.cK]], ["Ca", t("Calcium (CaO)", "الكالسيوم (CaO)"), null, r.ea.Ca, null, r.caOk ? (r.cap == null && !(p.sol?.ph >= 7.5) ? CL.x : t("suffisant", "كاف")) : r.cap == null ? CL.x : CL.f], ["Mg", t("Magnésium (MgO)", "المغنيسيوم (MgO)"), null, r.ea.Mg, null, r.mgp == null ? CL.x : r.mgOk ? t("suffisant", "كاف") : CL.f]];
  const tk = Object.keys(pr).filter(k => (r.fond[k] || 0) + (r.inj[k] || 0) > .0005);
  // Une ligne par semaine : eau, engrais.
  const sem = []; for (let a = 0; a < r.cy; a += 7) { const J = r.J.slice(a, a + 7), o = {}; let w = 0, n = 0; J.forEach(x => { w += x.irr; if (x.irr) n++; for (const k in x.eng || {}) o[k] = (o[k] || 0) + x.eng[k]; }); sem.push([`<b>${u(sem.length + 1)}</b>`, jourA(J[0].d, { day: "numeric", month: "short" }), `${vol(w)}${r.goutte || r.riz ? "" : ` <span class="small">(${n} ${t("arrosages", "ريات")})</span>`}`, engrais(o).join("<br>") || "–"]); }
  const F = e.F || {}, rep = F.g || F.u;
  $("pRes").innerHTML = `<h3>${t("Résultat", "النتيجة")}${p.n ? " · " + esc(p.n) : ""}</h3>
  ${r.A.map(a => `<p class="al ${a.n}">${esc(AR ? a.a : a.f)}</p>`).join("")}
  <div class="kpis"><div class="kpi"><b>${vol(r.eau)}</b><span>${t("d'eau pour tout le cycle", "ماء لكل الدورة")}</span></div><div class="kpi"><b>${u(nf(h(r.eau), 0))}</b><span>${t("m³ d'eau par hectare", "م³ ماء في الهكتار")}</span></div><div class="kpi"><b>${u([r.D.N, r.D.P, r.D.K].map(v => nf(v, 0)).join(" – "))}</b><span>${t("N – P₂O₅ – K₂O à apporter (kg/ha)", "N – P₂O₅ – K₂O المطلوبة (كغ/هكتار)")}</span></div></div>
  <section class="bloc"><h4>${t("Avant la plantation", "قبل الغرس")}</h4>${Object.keys(r.fond).length ? `<p>${t("À mélanger au sol, pour toute la parcelle :", "تخلط بالتربة، لكل الحقل:")}</p><ul>${engrais(r.fond).map(s => `<li>${s}</li>`).join("")}</ul>` : `<p>${t("Aucun engrais minéral à apporter avant la plantation.", "لا سماد معدني قبل الغرس.")}</p>`}${p.fum ? `<p>${t("Fumier :", "السماد العضوي:")} <b>${u(nf(p.fum * r.ha, 2))} ${t("tonnes", "طن")}</b></p>` : ""}<p class="small">${r.riz ? "" : t("Arrosez pour bien remplir le sol avant de planter : cette eau n'est pas comptée ici.", "اسق لملء التربة جيدا قبل الغرس: هذا الماء غير محسوب هنا.")}</p></section>
  <section class="bloc"><h4>${t("Chaque jour", "كل يوم")}</h4><div class="jnav"><button type="button" class="btn ghost sm" id="jm" aria-label="${t("Jour précédent", "اليوم السابق")}">${t("Veille", "السابق")}</button><input type="date" id="jd" min="${r.J[0].d}" max="${r.J[r.cy - 1].d}" value="${r.J[i0].d}" aria-label="${t("Choisir le jour", "اختر اليوم")}"><button type="button" class="btn ghost sm" id="jp" aria-label="${t("Jour suivant", "اليوم التالي")}">${t("Lendemain", "التالي")}</button></div><div id="jx">${jour(i0)}</div>
  ${r.goutte ? `<p class="small">${t("Ne mélangez jamais les cuves A et B : le calcium forme un dépôt avec les sulfates et les phosphates. Injectez A puis B, ou avec deux injecteurs. Commencez l'injection après la mise en eau et arrêtez-la quelques minutes avant la fin, pour rincer. Avant la première fois, mélangez 50 ml de solution dans 1 litre de votre eau : si elle se trouble en 1 à 2 heures, n'utilisez pas ce mélange.", "لا تخلط أبدا الخزانين A و B: الكالسيوم يترسب مع الكبريتات والفوسفات. احقن A ثم B أو بحاقنين. ابدأ الحقن بعد امتلاء الشبكة بالماء وأوقفه قبل النهاية ببضع دقائق للشطف. قبل أول مرة، اخلط 50 مل من المحلول في لتر من مائك: إذا تعكر خلال ساعة إلى ساعتين فلا تستعمل هذا الخليط.")}</p>` : ""}</section>
  <section class="bloc"><h4>${t("Semaine par semaine", "أسبوعا بأسبوع")}</h4>${table([t("Semaine", "الأسبوع"), t("À partir du", "ابتداء من"), t("Eau", "الماء"), t("Engrais", "الأسمدة")], sem)}</section>
  <section class="bloc"><h4>${t("Total des engrais pour le cycle", "مجموع الأسمدة للدورة")}</h4>${tk.length ? table([t("Engrais", "السماد"), t("Avant plantation", "قبل الغرس"), t("Pendant la culture", "أثناء الزراعة"), t("Total", "المجموع")], tk.map(k => [nom(pr[k]), r.fond[k] ? poids(r.fond[k]) : "–", r.inj[k] ? poids(r.inj[k]) : "–", `<b>${poids((r.fond[k] || 0) + (r.inj[k] || 0))}</b>`])) : `<p>${t("Le sol, l'eau et le fumier couvrent les besoins.", "التربة والماء والسماد العضوي تغطي الحاجات.")}</p>`}${rep ? `<p class="small">${t("Repère local, sans analyse de sol :", "مرجع محلي دون تحليل التربة:")} ${[F.g && `NPK ${u(F.g[0] + " – " + F.g[1])}`, F.u && `${t("urée", "يوريا")} ${u(F.u[0] + " – " + F.u[1])}`, F.d && `DAP ${u(F.d[0])}`].filter(Boolean).join(" ; ")} ${t("kg/ha.", "كغ/هكتار.")}</p>` : ""}</section>
  <section class="bloc"><h4>${t("Oligo-éléments", "العناصر الصغرى")}</h4>${table([t("Élément", "العنصر"), t("Sol", "التربة"), t("Produit", "المنتج"), r.goutte ? t("Par jour de fertigation", "في كل يوم تسميد") : t("Par pulvérisation (4 en tout)", "لكل رشة (4 في المجموع)"), t("Total", "المجموع")], r.O.map(o => [`<b>${nom(o)}</b>`, o.i === "b" && o.st === "x" ? t("non analysé : pas d'apport, l'excès est toxique", "لم يحلل: لا إضافة، الفائض سام") : o.i === "mo" ? (o.st === "c" ? t("sol acide", "تربة حامضة") : o.st === "x" ? t("pH non saisi", "pH غير مدخل") : t("suffisant (sol non acide)", "كاف (تربة غير حامضة)")) : OS[o.st === "x" && p.sol?.ph >= 7.5 ? "h" : o.st], o.g ? u(esc(o.prod)) : "–", o.g ? poids(o.gp / 1000) : "–", o.g ? poids(o.ptot / 1000) : "–"]))}<p class="small">${t("Quantités de produit pour toute la parcelle. Faites analyser les oligo-éléments : sans analyse, la dose est une estimation prudente.", "كميات المنتج لكل الحقل. حلل العناصر الصغرى: دون تحليل، الجرعة تقدير حذر.")}</p></section>
  <details class="bloc"><summary>${t("Comment ce résultat est calculé", "كيف حسبت هذه النتيجة")}</summary>
  ${table([t("kg/ha", "كغ/هكتار"), t("Besoin de la culture", "حاجة الزراعة"), t("Sol", "التربة"), t("Eau", "الماء"), t("Fumier", "السماد العضوي"), t("À apporter", "المطلوب")], bl.map(([k, n, s, w, f, c]) => [`<b>${n}</b>`, k === "N" && !g.lg ? `${g.sn ? `(${u(nf(r.B.N, 0))} – ${u(g.sn)})` : u(nf(r.B.N, 0))} ÷ ${u(nf(r.effN * 100, 0) + " %")} = ${u(nf(Math.max(0, r.B.N - (g.sn || 0)) / r.effN, 0))}` : k === "P" && r.pMin > r.B.P ? `${kg(r.B.P)} <span class="small">(${t("dose minimale", "الجرعة الدنيا")} ${kg(r.pMin)})</span>` : kg(r.B[k] || null), c ?? (k === "N" && g.sn && !s ? "–" : kg(s)), kg(w), kg(f), `<b>${kg(r.D[k])}</b>`]))}
  <ul class="small"><li>${t(`Eau : évapotranspiration de la zone × coefficient de la culture (FAO 56), soit ${nf(r.etc, 0)} mm consommés. Efficacité ${nf(r.eff * 100, 0)} %${r.lr ? `, plus ${nf(r.lr * 100, 0)} % pour lessiver les sels (FAO 29)` : ""}. La pluie n'est pas déduite.`, `الماء: تبخر المنطقة × معامل الزراعة (FAO 56)، أي ${nf(r.etc, 0)} مم مستهلكة. الكفاءة ${nf(r.eff * 100, 0)} %${r.lr ? `، زائد ${nf(r.lr * 100, 0)} % لغسل الأملاح (FAO 29)` : ""}. المطر غير مخصوم.`)}</li>
  <li>${t(`Besoins : ce que la plante prélève par tonne récoltée, valeur médiane des sources${g.n0 != null && g.n0 !== g.n1 ? ` (azote : ${nf(g.n)} kg/t, de ${nf(g.n0)} à ${nf(g.n1)} selon la source)` : ""}. Sources : ${g.s}.`, `الحاجات: ما تمتصه النبتة لكل طن، القيمة الوسطى للمصادر${g.n0 != null && g.n0 !== g.n1 ? ` (الآزوت: ${nf(g.n)} كغ/طن، من ${nf(g.n0)} إلى ${nf(g.n1)} حسب المصدر)` : ""}. المصادر: ${g.s}.`)}</li>
  ${g.h ? `<li>${esc((AR && g.ha) || g.h)}</li>` : ""}
  <li>${g.lg ? t("Azote : dose de départ seulement.", "الآزوت: جرعة بداية فقط.") : t(`Azote : ${nf(r.effN * 100, 0)} % de l'engrais est utilisé par la plante.`, `الآزوت: يستعمل النبات ${nf(r.effN * 100, 0)} % من السماد.`)} ${t("Phosphore et potasse : on remplace ce que la récolte emporte, davantage en sol pauvre (× 1,5 et × 1,3), moins en sol riche (× 0,5), rien en sol très riche. Ces coefficients sont un choix de calcul.", "الفوسفور والبوتاس: نعوض ما تأخذه الغلة، أكثر في التربة الفقيرة (× 1,5 و × 1,3)، أقل في الغنية (× 0,5)، ولا شيء في الغنية جدا. هذه المعاملات اختيار حسابي.")}</li>
  ${g.pr ? `<li>${t(`Phosphore : le sol en bloque une grande partie. En sol pauvre ou non analysé, le calcul apporte au moins ${nf(g.pr, 0)} kg/ha de P₂O₅ pour ${nf(g.y)} t/ha (dose conseillée, IFA et COLEAD), la moitié en sol moyen, avant de retirer le fumier.`, `الفوسفور: تثبت التربة جزءا كبيرا منه. في تربة فقيرة أو غير محللة يعطي الحساب على الأقل ${nf(g.pr, 0)} كغ/هكتار من P₂O₅ لمردود ${nf(g.y)} طن/هكتار (جرعة موصى بها، IFA و COLEAD)، والنصف في تربة متوسطة، قبل خصم السماد العضوي.`)}</li>` : ""}
  ${g.nm && g.km && !g.kf ? `<li>${t(`Doses maximales pour cette culture : ${nf(g.nm, 0)} kg/ha d'azote et ${nf(g.km, 0)} kg/ha de potasse, le haut des doses conseillées.`, `الجرعات القصوى لهذه الزراعة: ${nf(g.nm, 0)} كغ/هكتار من الآزوت و ${nf(g.km, 0)} كغ/هكتار من البوتاس، أعلى الجرعات الموصى بها.`)}</li>` : ""}
  <li>${g.cv ? t("Répartition dans le temps : courbe d'absorption mesurée (IFA), de cette culture ou d'une culture de la même famille.", "التوزيع في الزمن: منحنى امتصاص مقاس (IFA) لهذه الزراعة أو لزراعة من نفس العائلة.") : t("Répartition dans le temps : proportionnelle à l'eau consommée, faute de courbe publiée pour cette culture.", "التوزيع في الزمن: متناسب مع الماء المستهلك لعدم وجود منحنى منشور لهذه الزراعة.")} ${r.riz ? t("Urée du riz : 40 % au début du tallage, 40 % à l'initiation de la panicule, 20 % à la montaison ; les dates sont des repères, suivez le stade réel.", "يوريا الأرز: 40 % عند بداية الإشطاء، 40 % عند بداية تكون السنبلة، 20 % عند الحمل؛ التواريخ مرجعية، اتبع المرحلة الفعلية.") : t(`La fertigation s'arrête au jour ${r.fin}, pour bien mûrir.`, `يتوقف التسميد في اليوم ${r.fin} من أجل نضج جيد.`)}</li>
  ${g.jn ? `<li>${t("Stades : ", "المراحل: ")}${esc(AR ? g.jna : g.jn)}.</li>` : ""}</ul>
  <p class="small">${t("Documents :", "الوثائق:")} ${G.s.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.n)}</a>`).join(", ")}.</p></details>
  <p class="al i">${t("Ce résultat est un calcul, pas une mesure. Un écart de 20 % ou plus est possible. Faites-le valider par un technicien avant la première application, contrôlez l'humidité du sol à la main et baissez l'eau après une pluie.", "هذه النتيجة حساب وليست قياسا. قد يبلغ الفرق 20 % أو أكثر. اعرضها على تقني قبل أول تطبيق، وراقب رطوبة التربة باليد، وخفض الماء بعد المطر.")}</p>
  <p class="fa"><button type="button" class="btn ghost" id="pCsv">${t("Télécharger le calendrier jour par jour (CSV)", "تنزيل الجدول اليومي (CSV)")}</button></p>`;
  const va = i => { i = Math.min(r.cy - 1, Math.max(0, i)); $("jd").value = r.J[i].d; $("jx").innerHTML = jour(i); }, ici = () => { const i = Math.round((Date.parse($("jd").value) - Date.parse(p.d)) / 864e5); return Number.isFinite(i) ? i : i0; };
  $("jm").onclick = () => va(ici() - 1); $("jp").onclick = () => va(ici() + 1); $("jd").onchange = () => va(ici());
  $("pCsv").onclick = csv;
}
function csv() {
  const r = res, pr = X.Q().G.pr, ks = Object.keys(r.inj), ol = r.O.filter(o => o.g), n = v => String(+v.toFixed(3)).replace(".", ","), q = s => `"${String(s).replace(/"/g, '""')}"`;
  const ls = [[t("Jour", "اليوم"), t("Date", "التاريخ"), t("Eau (m³)", "الماء (م³)"), ...ks.map(k => ((AR && pr[k].na) || pr[k].n) + t(" (kg)", " (كغ)")), ...ol.map(o => o.prod + t(" (g)", " (غ)"))].map(q).join(";"), ...r.J.map(x => [x.i + 1, x.d, n(x.irr), ...ks.map(k => n(x.eng?.[k] || 0)), ...ol.map(o => n(x.oli ? o.gp : 0))].join(";"))];
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + ls.join("\r\n")], { type: "text/csv" })); a.download = `fertigation-${(cur.p.n || cur.p.c).normalize("NFD").replace(/[^\w-]+/g, "-").slice(0, 40)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- Phytosanitaires ---------- */
const hh = h => u(`${Math.floor(h)} h${h % 1 ? " 30" : ""}`);
function moment(z, m, T, soir) {
  const [a, b] = creneaux(z, m, T), mt = a == null || a <= 7 ? null : `${t("de", "من")} ${hh(7)} ${t("à", "إلى")} ${hh(a)}`, sr = b == null ? null : `${t("après", "بعد")} ${hh(b)}`;
  if (soir) return sr || t(`il fait encore plus de ${T} °C à 19 h en moyenne ; attendez que la température descende, thermomètre en main`, `تبقى الحرارة فوق ${T} درجة في الساعة 19 في المتوسط؛ انتظر انخفاضها واستعمل ميزان حرارة`);
  return [mt, sr].filter(Boolean).join(t(" ou ", " أو ")) || t(`aucun créneau sûr en moyenne ; traitez seulement quand il fait moins de ${T} °C`, `لا وقت آمن في المتوسط؛ عالج فقط عندما تقل الحرارة عن ${T} درجة`);
}
const onglets = () => `<div class="outh"><h3>${t("Phytosanitaires", "المكافحة")}</h3></div><div class="ong">${[["", t("Par maladie ou ravageur", "حسب المرض أو الآفة")], ["cycle", t("Programme du cycle", "برنامج الدورة")]].map(([v, x]) => `<button type="button" class="btn sm${phy.vue === v ? "" : " ghost"}" data-v="${v}" aria-pressed="${phy.vue === v}">${x}</button>`).join("")}</div>`;
const lieOnglets = () => $("outil").querySelectorAll("[data-v]").forEach(b => b.onclick = async () => { phy.vue = b.dataset.v; if (phy.vue) await charge(); phyto(); });
function phyto() {
  if (phy.vue === "cycle") return prog();
  const C = X.C(), D = X.D(), Q = X.Q(), V = Q.V, z = phy.z || "rosso", ms = [...Array(12).keys()], m = phy.m ?? new Date().getMonth(), c = crop(phy.c);
  const mois = i => new Date(2024, i, 15).toLocaleDateString(AR ? "ar-MR-u-nu-latn" : "fr-FR", { month: "long" }), G = X.TYPES;
  const fs = c ? c.d.filter(k => D[k] && D[k].t !== "P") : [];
  $("outil").innerHTML = `${onglets()}<div class="fg">
  <label class="fc"><span>${t("Culture", "الزراعة")}</span><select id="yC"><option value="">${t("Choisir…", "اختر…")}</option>${C.map(x => `<option value="${esc(x.id)}"${x.id === phy.c ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>
  <label class="fc"><span>${t("Ce que vous cherchez", "ما تبحث عنه")}</span><select id="yF"${c ? "" : " disabled"}><option value="">${t("Programme préventif", "برنامج الوقاية")}</option>${["F", "B", "V", "N", "R", "A"].map(g => { const l = fs.filter(k => D[k].t === g); return l.length ? `<optgroup label="${esc(G[g])}">${l.map(k => `<option value="${esc(k)}"${k === phy.f ? " selected" : ""}>${esc(D[k].n)}</option>`).join("")}</optgroup>` : ""; }).join("")}</select></label>
  <label class="fc"><span>${t("Zone", "المنطقة")}</span><select id="yZ">${Q.E.z.map(x => `<option value="${esc(x.id)}"${x.id === z ? " selected" : ""}>${nom(x)}</option>`).join("")}</select></label>
  <label class="fc"><span>${t("Mois", "الشهر")}</span><select id="yM">${ms.map(i => `<option value="${i}"${i === m ? " selected" : ""}>${esc(mois(i))}</option>`).join("")}</select></label></div>
  ${quand(zone(z), m, mois(m))}<div id="yR">${!c ? `<p>${t("Choisissez une culture pour voir les traitements.", "اختر زراعة لرؤية المعالجات.")}</p>` : phy.f ? traite(c, phy.f, zone(z), m) : previent(c, fs)}</div>`;
  lieOnglets(); $("yC").onchange = e => { phy.c = e.target.value; phy.f = phy.cy = phy.pl = ""; phyto(); }; $("yF").onchange = e => { phy.f = e.target.value; phyto(); };
  $("yZ").onchange = e => { phy.z = e.target.value; phyto(); }; $("yM").onchange = e => { phy.m = +e.target.value; phyto(); };
  $("yR").querySelectorAll("[data-f]").forEach(b => b.onclick = () => { phy.f = b.dataset.f; phyto(); $("outil").scrollIntoView({ block: "start" }); });
  if ($("yD")) $("yD").onchange = e => { phy.d = e.target.value; $("yDr").innerHTML = recolte(); };
}
function quand(z, m, mn) {
  const T = X.Q().V.T;
  return `<section class="bloc quand"><h4>${t("Quand traiter", "متى تعالج")}</h4><p>${nom(z)}${t(", ", "، ")}${esc(mn)}${t(" : ", ": ")}<b class="eaun">${moment(z, m, T)}</b></p>
  <ul><li><b>${t("Heure :", "الساعة:")}</b> ${t("de 7 h à 10 h, ou après 17 h. Jamais entre 10 h et 16 h.", "من 7 إلى 10، أو بعد 17. أبدا بين 10 و16.")}</li>
  <li><b>${t("Température :", "الحرارة:")}</b> ${t(`ne traitez pas à ${T} °C ou plus. Les feuilles doivent être sèches avant 29 à 32 °C, sinon elles brûlent.`, `لا تعالج عند ${T} درجة أو أكثر. يجب أن تجف الأوراق قبل بلوغ 29 إلى 32 درجة وإلا احترقت.`)}${Object.entries(X.Q().V.k).filter(([, y]) => y.t).map(([k, y]) => ` ${esc((AR && X.Q().ma?.[k]) || k).replace(/^./, c => c.toUpperCase())}${t(", ", "، ")}${esc((AR && y.na) || y.n).replace(/^./, c => c.toLowerCase())}`).join("")}</li>
  <li><b>${t("Vent :", "الريح:")}</b> ${t("idéal de 3 à 7 km/h (les feuilles bougent un peu). Ne traitez ni sans vent du tout, ni au-dessus de 10 km/h.", "المثالي من 3 إلى 7 كم/س (الأوراق تتحرك قليلا). لا تعالج دون ريح تماما ولا فوق 10 كم/س.")}</li>
  <li><b>${t("Pluie :", "المطر:")}</b> ${t("ne traitez pas si la pluie menace. Un produit de contact est à renouveler après plus de 20 mm de pluie, en respectant l'intervalle et le nombre maximal d'applications.", "لا تعالج إذا كان المطر وشيكا. يجدد المنتج الملامس بعد أكثر من 20 مم من المطر، مع احترام الفاصل والعدد الأقصى للمعاملات.")}</li>
  <li><b>${t("Abeilles :", "النحل:")}</b> ${t("pendant la floraison, évitez les insecticides ; sinon traitez le soir, quand elles sont rentrées.", "أثناء الإزهار تجنب المبيدات الحشرية؛ وإلا فعالج مساء بعد عودة النحل.")}</li></ul>
  <p class="small">${t("Le créneau est estimé avec les températures moyennes du mois : mesurez toujours la température avant de traiter. Sources : COLEAD (gombo, concombre, haricot), FAO (matériel de traitement), universités de Floride et du Connecticut.", "الوقت مقدر من متوسط حرارة الشهر: قس الحرارة دائما قبل المعالجة. المصادر: COLEAD (البامية، الخيار، الفاصوليا)، الفاو (معدات المعالجة)، جامعتا فلوريدا وكونيتيكت.")}</p></section>`;
}
const lignes = (k, c) => (X.Q().D[k] || []).filter(r => !r.c || r.c.includes(c));
const contact = r => r.u === "semences" || (r.k || []).length && r.k.every(x => X.Q().V.m.includes(x));
const sahel = s => { const i = AR ? -1 : (s || "").indexOf("Au Sahel : "); return i < 0 ? s || "" : s[i + 11].toUpperCase() + s.slice(i + 12); };
function previent(c, fs) {
  const D = X.D(), G = X.TYPES, et = [
    [t("Avant de planter", "قبل الغرس"), t("Arrachez et sortez les restes de la culture précédente, changez de famille de culture, choisissez des semences ou des plants sains et des variétés résistantes.", "اقلع بقايا الزراعة السابقة وأخرجها، غير عائلة الزراعة، اختر بذورا أو شتلات سليمة وأصنافا مقاومة.")],
    [t("Pépinière et levée", "المشتل والإنبات"), t("Protégez les jeunes plants avec un filet anti-insectes, arrosez sans excès, éliminez les plants malades.", "احم الشتلات بشباك مانعة للحشرات، اسق دون إفراط، وتخلص من الشتلات المريضة.")],
    [t("Pendant la culture", "أثناء الزراعة"), t("Observez la parcelle chaque semaine, dessous des feuilles compris. Un traitement préventif se décide sur un risque réel (temps favorable à la maladie, foyer voisin), pas sur un calendrier fixe.", "راقب الحقل كل أسبوع، بما فيه أسفل الأوراق. تقرر المعالجة الوقائية حسب خطر حقيقي (طقس ملائم للمرض، بؤرة مجاورة) وليس حسب جدول ثابت.")],
    [t("Si vous traitez", "إذا عالجت"), t("Alternez les groupes FRAC ou IRAC, respectez la dose, le nombre d'applications et le délai avant récolte.", "ناوب بين مجموعات FRAC أو IRAC، واحترم الجرعة وعدد المعاملات والمهلة قبل الجني.")],
    [t("Après la récolte", "بعد الجني"), t("Détruisez vite les restes de culture et laissez la parcelle sans plante hôte.", "تخلص بسرعة من بقايا الزراعة واترك الحقل دون نبات عائل.")]];
  return `<section class="bloc"><h4>${t("Programme préventif", "برنامج الوقاية")} · ${esc(c.n)}</h4><ol class="etp">${et.map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join("")}</ol></section>
  ${["F", "B", "V", "N", "R", "A"].map(g => { const l = fs.filter(k => D[k].t === g); if (!l.length) return ""; return `<section class="bloc"><h4>${esc(G[g])}</h4>${l.map(k => { const r = lignes(k, c.id).filter(contact), autre = lignes(k, c.id).length; return `<details class="fp"><summary><b>${esc(D[k].n)}</b>${r.length ? ` <span class="csp ok">${t("produit préventif", "منتج وقائي")}</span>` : ""}</summary><p><b>${t("Quand le risque est fort :", "متى يكون الخطر كبيرا:")}</b> ${esc(sahel(D[k].c))}</p><p><b>${t("Prévention :", "الوقاية:")}</b> ${esc(D[k].l)}</p>${r.length ? X.lutte(k, c.id, r, t("Produits préventifs", "المنتجات الوقائية")) : `<p class="small">${g === "R" ? t("Pas d'insecticide en préventif : traitez seulement si le ravageur est présent.", "لا مبيد حشري وقائي: عالج فقط عند وجود الآفة.") : t("Pas de produit préventif de contact retenu pour cette fiche.", "لا يوجد منتج وقائي ملامس معتمد لهذه البطاقة.")}</p>`}${autre ? `<button type="button" class="btn ghost sm" data-f="${esc(k)}">${t("Voir le traitement", "عرض العلاج")}</button>` : ""}</details>`; }).join("")}</section>`; }).join("")}`;
}
function traite(c, k, z, m) {
  const Q = X.Q(), D = X.D(), V = Q.V, d = D[k], r = lignes(k, c.id), f = V.f[k], ks = [...new Set(r.filter(x => !x.u).flatMap(x => x.k || []))], nt = (AR && Q.NA?.[k]) || Q.N?.[k] || "";
  const sp = ks.filter(x => V.k[x]).map(x => { const y = V.k[x]; return `<li><b>${esc((AR && Q.ma?.[x]) || x)}</b>${t(" : ", ": ")}${esc((AR && y.na) || y.n)}${y.t || y.h ? ` <span class="nw2">${t("Ce mois-ci :", "هذا الشهر:")} <b>${moment(z, m, y.t || V.T, y.h === "s")}</b>.</span>` : ""} <span class="small">(${esc(y.s)})</span></li>`; });
  if (f) sp.unshift(`<li>${esc((AR && f.na) || f.n)}${f.h ? ` <span class="nw2">${t("Ce mois-ci :", "هذا الشهر:")} <b>${moment(z, m, V.T, true)}</b>.</span>` : ""} <span class="small">(${esc(f.s)})</span></li>`);
  const dar = r.some(x => /^\d+/.test(x.r || ""));
  return `<section class="bloc"><h4>${esc(d.n)} · ${esc(c.n)}</h4><p class="small"><i>${esc(d.a)}</i></p><p><b>${t("Quand le risque est fort :", "متى يكون الخطر كبيرا:")}</b> ${esc(sahel(d.c))}</p><p><b>${t("Mesures à prendre :", "الإجراءات الواجب اتخاذها:")}</b> ${esc(d.l)}</p>
  ${r.length ? X.lutte(k, c.id, r) : `<p class="al i">${nt ? esc(nt) : d.t === "V" ? t("Aucun produit ne soigne un virus : arrachez les plants atteints et luttez contre l'insecte qui le transmet.", "لا يوجد منتج يعالج الفيروس: اقلع النباتات المصابة وكافح الحشرة الناقلة.") : t("Pas de produit chimique fiable trouvé pour ce problème sur cette culture : appliquez les mesures ci-dessus.", "لم نجد منتجا كيميائيا موثوقا لهذه المشكلة على هذه الزراعة: طبق الإجراءات أعلاه.")}</p>`}
  ${sp.length ? `<h5>${t("Heure et précautions pour ces produits", "الساعة والاحتياطات لهذه المنتجات")}</h5><ul>${sp.join("")}</ul>` : ""}
  ${dar ? `<h5>${t("Première récolte possible", "أول جني ممكن")}</h5><label class="fc"><span>${t("Date du traitement", "تاريخ المعالجة")}</span><input type="date" id="yD" value="${esc(phy.d || auj())}"></label><div id="yDr">${recolte()}</div>` : ""}
  <p class="small">${t("Portez gants, masque, lunettes et bottes. Alternez les groupes d'un traitement à l'autre. L'étiquette du produit et l'homologation en cours passent toujours avant cette page.", "البس القفازات والقناع والنظارات والأحذية الواقية. ناوب بين المجموعات من معاملة إلى أخرى. ملصق المنتج والترخيص الساري لهما الأولوية دائما على هذه الصفحة.")}</p></section>`;
}
function recolte() {
  const d = phy.d || auj(), r = lignes(phy.f, phy.c).filter(x => /^\d+/.test(x.r || ""));
  return `<ul>${r.map(x => { const n = parseInt(x.r, 10); return `<li>${esc((AR && x.ma) || x.m)}${t(" : ", ": ")}<b>${jourA(isoJ(d, n))}</b> <span class="small">(${esc((AR && x.ra) || x.r)})</span></li>`; }).join("")}</ul>`;
}

/* ---------- Programme phytosanitaire du cycle ---------- */
let prg = null;
const entre = (a, b) => `${a} ${AR ? "←" : "→"} ${b}`;
const jm = iso => jourA(iso, { day: "numeric", month: "short" }), mat = r => esc((AR && r.ma) || r.m), noms = ks => ks.map(k => esc(X.D()[k].n)).join(t(", ", "، "));
const NS = (k, c) => ({ p: X.Q().P.c[c].np ? t("Pépinière", "المشتل") : t("Plantation et levée", "الغرس والإنبات"), v: t("Croissance", "النمو"),
  f: { fl: t("Floraison et premiers fruits", "الإزهار وأول الثمار"), tu: t("Formation des tubercules", "تكوّن الدرنات"), bu: t("Formation du bulbe", "تكوّن البصلة"), po: t("Formation de la pomme", "تكوّن الرأس"), ra: t("Grossissement de la racine", "تضخم الجذر"), go: t("Floraison et gousses", "الإزهار والقرون"), ep: t("Montaison, épiaison et floraison", "الاستطالة والإسبال والإزهار") }[X.Q().P.c[c].f],
  r: X.Q().P.c[c].h ? t("Récolte, première moitié", "الجني، النصف الأول") : t("Maturation", "النضج"), e: t("Récolte, seconde moitié", "الجني، النصف الثاني") })[k];
const GESTES = k => ({ p: t("Semences ou plants sains, filet anti-insectes, arrosage sans excès, plants malades éliminés.", "بذور أو شتلات سليمة، شبك مانع للحشرات، سقي دون إفراط، والتخلص من النباتات المريضة."), v: t("Désherbez la parcelle et ses bords, posez des pièges jaunes, enlevez les premiers plants atteints, évitez l'excès d'azote.", "أزل الأعشاب من الحقل وحوافه، ضع مصائد صفراء، اقلع أول النباتات المصابة، وتجنب الإفراط في الآزوت."), g: t("Arrosez régulièrement sans excès, évitez l'azote tardif et observez aussi la base des plantes et la partie à récolter.", "اسق بانتظام دون إفراط، تجنب الآزوت المتأخر، وراقب أيضا قاعدة النباتات والجزء الذي يجنى."), f: t("Protégez les abeilles : pas d'insecticide sur les fleurs ouvertes en journée. Observez aussi les fleurs et les jeunes organes.", "احم النحل: لا مبيد حشري على الأزهار المفتوحة نهارا. راقب أيضا الأزهار والأعضاء الفتية."), r: t("Vérifiez le délai avant récolte à chaque traitement. Enlevez les organes malades ou piqués et sortez-les de la parcelle.", "تحقق من المهلة قبل الجني عند كل معاملة. أزل الأعضاء المريضة أو المثقوبة وأخرجها من الحقل."), e: t("Traitez le moins possible. Dès la dernière récolte, arrachez et détruisez les restes de culture.", "عالج أقل ما يمكن. بعد آخر جني مباشرة، اقلع بقايا الزراعة وأتلفها.") })[k];
const UN = u => ({ pl: t("% de plantes attaquées", "% من النباتات مصابة"), fe: t("% de feuilles attaquées", "% من الأوراق مصابة"), fr: t("% de fruits attaqués", "% من الثمار مصابة") })[u];
const seuil = l => l.seuil ? l.seuil.n ? esc((AR && l.seuil.na) || l.seuil.n) : `${AR ? u(l.seuil.v.replace(" à ", " – ")) : l.seuil.v} ${UN(l.seuil.u)}` : l.t === "R" || l.t === "N" ? t("dès les premiers foyers", "عند ظهور أول البؤر") : t("dès les premiers symptômes", "عند ظهور أول الأعراض");
const RQ = q => [t("nul", "منعدم"), t("faible", "ضعيف"), t("moyen", "متوسط"), t("élevé", "مرتفع")][q];
const auto = ok => ok ? `<span class="csp ok">${t("autorisé CSP", "مرخص من CSP")}</span>` : `<span class="csp no">${t("à confirmer (autorisation CSP absente ou échue)", "يجب التأكد (ترخيص CSP غائب أو منتهي)")}</span>`;
const delai = r => r.r ? t(`${esc(r.r)} avant récolte`, `${esc(r.ra || r.r)} قبل الجني`) : r.u ? "" : t("délai avant récolte : voir l'étiquette", "المهلة قبل الجني: انظر الملصق");
const COND = e => ({ sem: t("Avant le semis ou la plantation. Un seul produit.", "قبل البذر أو الغرس. منتج واحد فقط."), sol: t("Seulement si la parcelle a déjà eu ce problème.", "فقط إذا سبق أن ظهرت هذه المشكلة في الحقل."), prev: t("Seulement si le temps est favorable à la maladie ou si un foyer est proche.", "فقط إذا كان الطقس ملائما للمرض أو كانت هناك بؤرة قريبة."), cle: t("Seulement si des taches sont visibles ou si le temps est humide. Un seul produit.", "فقط إذا ظهرت بقع أو كان الطقس رطبا. منتج واحد فقط."), stock: t("Grains bien secs, à la mise en stock. Un seul produit.", "حبوب جافة جيدا، عند التخزين. منتج واحد فقط.") })[e.t];
const TYP = e => ({ sem: t("Semences", "البذور"), sol: t("Sol", "التربة"), prev: t("Préventif", "وقائي"), cle: t("Moment clé", "وقت حاسم"), stock: t("Stockage", "التخزين") })[e.t];
const heure = (e, z) => { if (!["prev", "cle"].includes(e.t)) return ""; const ks = e.p[0].r.k || [], V = X.Q().V; return moment(z, +e.d.slice(5, 7) - 1, Math.min(V.T, ...ks.map(k => V.k[k]?.t || 99)), ks.some(k => V.k[k]?.h === "s")); };
// Produit limité en température (soufre) pendant un mois très chaud : essai préalable.
const chaleur = (e, z) => e.t === "prev" && (e.p[0].r.k || []).some(k => X.Q().V.k[k]?.t) && z.tx[+e.d.slice(5, 7) - 1] >= 35 ? ` ${t("Mois très chaud : essayez d'abord sur quelques plants, ce produit peut brûler les feuilles.", "شهر شديد الحرارة: جرب أولا على بعض النباتات، فقد يحرق هذا المنتج الأوراق.")}` : "";
const cycleDefaut = (c, z) => { const Q = X.Q(), e = Q.E.c[c], S = (e.S || []).find(x => x.z === z.s); return S ? Math.round((S.c[0] + S.c[1]) / 2) - Q.P.c[c].np : cycle(e, Q.G.c[c]) || ""; };
const stade = (R, e) => { const x = R.ph.find(x => e.j >= x.a && e.j <= x.b); return x ? NS(x.k, phy.c) : t("Après la récolte", "بعد الجني"); };
function prog() {
  const C = X.C(), Q = X.Q(), P = Q.P, zi = phy.z || "rosso", z = zone(zi), c = crop(phy.c);
  if (!P) { $("outil").innerHTML = `${onglets()}<p class="al o">${t("Le programme du cycle apparaîtra ici après l'import du nouveau fichier contenu-guide.json.", "سيظهر برنامج الدورة هنا بعد استيراد ملف contenu-guide.json الجديد.")}</p>`; return lieOnglets(); }
  phy.dp ||= auj(); if (c && phy.cy === "") phy.cy = cycleDefaut(c.id, z);
  const pc = c && P.c[c.id], pls = Object.entries(L).filter(([, p]) => p.c && crop(p.c)), S = c && (Q.E.c[c.id].S || []).find(x => x.z === z.s), ref = c && cycle(Q.E.c[c.id], Q.G.c[c.id]);
  const ld = !c || !pc.np && !["pdt", "ail", "patate", "fraise"].includes(c.id) ? t("Date de semis", "تاريخ البذر") : pc.np ? t("Date de repiquage", "تاريخ الشتل") : t("Date de plantation", "تاريخ الغرس");
  const rep = [S && t(`calendrier local : ${S.c[0]} à ${S.c[1]} jours${pc.np ? ", pépinière comprise" : ""}`, `التقويم المحلي: ${S.c[0]} إلى ${S.c[1]} يوما${pc.np ? " مع المشتل" : ""}`), ref && t(`FAO : ${ref} jours`, `الفاو: ${ref} يوما`)].filter(Boolean).join(t(" ; ", "؛ "));
  $("outil").innerHTML = `${onglets()}<div class="fg">
  ${pls.length ? `<label class="fc"><span>${t("Parcelle enregistrée", "حقل محفوظ")}</span><select id="gP"><option value="">${t("Aucune", "لا شيء")}</option>${pls.map(([k, p]) => `<option value="${esc(k)}"${k === phy.pl ? " selected" : ""}>${esc(p.n || crop(p.c).n)}</option>`).join("")}</select></label>` : ""}
  <label class="fc"><span>${t("Culture", "الزراعة")}</span><select id="gC"><option value="">${t("Choisir…", "اختر…")}</option>${C.map(x => `<option value="${esc(x.id)}"${x.id === phy.c ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label>
  <label class="fc"><span>${t("Zone", "المنطقة")}</span><select id="gZ">${Q.E.z.map(x => `<option value="${esc(x.id)}"${x.id === zi ? " selected" : ""}>${nom(x)}</option>`).join("")}</select></label>
  <label class="fc"><span>${ld}</span><input type="date" id="gD" value="${esc(phy.dp)}"></label>
  <label class="fc"><span>${pc?.np ? t("Durée après repiquage (jours)", "المدة بعد الشتل (أيام)") : t("Durée du cycle (jours)", "مدة الدورة (أيام)")}</span><input id="gY" inputmode="numeric" value="${esc(phy.cy)}">${rep ? `<small>${rep}</small>` : ""}</label></div><div id="gR"></div>`;
  lieOnglets();
  const re = () => prog();
  $("gC").onchange = e => { phy.c = e.target.value; phy.cy = phy.pl = phy.f = ""; re(); };
  $("gZ").onchange = e => { phy.z = e.target.value; if (!phy.pl) phy.cy = ""; re(); };
  $("gD").onchange = e => { phy.dp = e.target.value; rendProg(); }; $("gY").onchange = e => { phy.cy = e.target.value.trim(); rendProg(); };
  if ($("gP")) $("gP").onchange = e => { const p = L[phy.pl = e.target.value]; if (p) { phy.c = p.c; phy.z = p.z; phy.dp = p.d || auj(); phy.cy = p.cy || cycleDefaut(p.c, zone(p.z)); phy.f = ""; } re(); };
  rendProg();
}
function rendProg() {
  prg = null; const Q = X.Q(), c = crop(phy.c), z = zone(phy.z || "rosso"), o = $("gR"), ref = c && cycle(Q.E.c[c.id], Q.G.c[c.id]) || 150, cy = /^\d+$/.test(phy.cy) ? +phy.cy : 0;
  if (!c) return o.innerHTML = `<p>${t("Choisissez une culture : le programme donne la date de chaque traitement, du semis au stockage.", "اختر زراعة: يعطي البرنامج تاريخ كل معاملة، من البذر إلى التخزين.")}</p>`;
  const a = Math.ceil(.4 * ref), b = 2 * ref, an = +phy.dp.slice(0, 4);
  if (!/^\d{4}-\d\d-\d\d$/.test(phy.dp) || an < 2020 || an > 2100) return o.innerHTML = `<p class="al r">${t("Indiquez une date valable.", "أدخل تاريخا صحيحا.")}</p>`;
  if (cy < a || cy > b) return o.innerHTML = `<p class="al r">${t(`Indiquez la durée du cycle, entre ${a} et ${b} jours.`, `أدخل مدة الدورة، بين ${a} و ${b} يوما.`)}</p>`;
  const R = prg = programme(Q, X.D(), c, z, phy.dp, cy), P = Q.P, pc = P.c[c.id], auj0 = auj(), sr = P.s[pc.s] || Q.src[pc.s];
  const pr = p => `<b>${mat(p.r)}</b>${p.r.g ? ` <span class="small">(${esc(p.r.g)})</span>` : ""}<br>${esc((AR && p.r.da) || p.r.d || "")}${delai(p.r) ? ` · ${delai(p.r)}` : ""}<br>${auto(p.ok)}`;
  const cal = R.ev.map(e => [`<b>${jourA(e.d)}</b><br><span class="small">${stade(R, e)}</span>`, `<b>${TYP(e)}</b>`, e.p.map(pr).join(`<div class="ou">${t("ou", "أو")}</div>`) + (e.no && e.mx ? `<br><span class="small">${t(`application ${e.no}, maximum ${e.mx}`, `المعاملة ${e.no}، الحد الأقصى ${e.mx}`)}</span>` : ""), noms([...new Set(e.fs || e.p.flatMap(p => p.fs))]), COND(e) + chaleur(e, z) + (heure(e, z) ? `<br><b>${t("Heure :", "الساعة:")}</b> ${heure(e, z)}` : "")]);
  const LB = [t("Date", "التاريخ"), t("Type", "النوع"), t("Produit et dose", "المنتج والجرعة"), t("Contre", "ضد"), t("Condition et heure", "الشرط والساعة")], LS = [t("Problème", "المشكلة"), t("Période à risque", "فترة الخطر"), t("Traiter à partir de", "عالج ابتداء من"), t("Produits, dans l'ordre", "المنتجات بالترتيب")];
  const lab = (h, r) => table(h, r, "stack prg");
  const prods = l => l.p.length ? `<ol class="pro">${l.p.map(p => `<li><b>${mat(p.r)}</b>${p.r.g ? ` <span class="small">(${esc(p.r.g)})</span>` : ""}${t(", ", "، ")}${esc((AR && p.r.da) || p.r.d || "")} · ${delai(p.r)}<br>${p.lim < l.b ? `${t("dernier jour :", "آخر يوم:")} <b>${jm(isoJ(phy.dp, p.lim))}</b> · ` : ""}${auto(p.ok)}</li>`).join("")}</ol>${l.cal ? `<p class="small">${t("Les produits du calendrier comptent aussi contre ce problème.", "منتجات الجدول تفيد أيضا ضد هذه المشكلة.")}</p>` : ""}` : l.tard ? t("Trop près de la récolte pour traiter : enlevez les parties atteintes.", "الجني قريب جدا للمعالجة: أزل الأجزاء المصابة.") : l.max ? t("Le calendrier utilise déjà toutes les applications permises : enlevez les parties atteintes et sortez-les de la parcelle.", "الجدول يستعمل كل المعاملات المسموح بها: أزل الأجزاء المصابة وأخرجها من الحقل.") : l.cal || l.sol ? t("Voir le calendrier ci-dessus.", "انظر الجدول أعلاه.") : l.sem ? t("Pas de traitement pendant ce stade : seule la semence traitée protège.", "لا معالجة في هذا الطور: البذور المعالجة وحدها تحمي.") : l.solSeul ? t("Se traite seulement dans le sol, à la plantation. À ce stade, appliquez les mesures de la fiche.", "يعالج في التربة فقط عند الزراعة. في هذا الطور طبق إجراءات البطاقة.") : t("Pas de produit utilisable à ce stade : appliquez les mesures de la fiche.", "لا منتج قابل للاستعمال في هذا الطور: طبق إجراءات البطاقة.");
  const vu = R.ph.findIndex(x => x.da <= auj0 && x.db >= auj0);
  o.innerHTML = `<section class="bloc quand"><h4>${esc(c.n)} · ${nom(z)}</h4><ul class="frise">${R.ph.map((x, i) => `<li${i === vu ? ' class="ici"' : ""}><b>${NS(x.k, c.id)}</b><br>${entre(jm(x.da), jm(x.db))}</li>`).join("")}</ul>
  <p>${pc.h ? t("Première récolte prévue :", "أول جني متوقع:") : t("Récolte prévue :", "الجني المتوقع:")} <b>${jourA(R.dr)}</b>. ${t("Les délais avant récolte sont calculés avec cette date : si vous récoltez plus tôt, réduisez la durée du cycle.", "تحسب المهل قبل الجني بهذا التاريخ: إذا كان الجني أبكر، فقلص مدة الدورة.")}</p></section>
  <p class="al o"><b>${t("Ce ne sont pas des traitements obligatoires.", "هذه ليست معاملات إجبارية.")}</b> ${t("Observez la parcelle chaque semaine. Sautez une date si le temps est défavorable à la maladie et si la culture est saine. Aucun insecticide n'est prévu d'avance : il s'emploie seulement quand le seuil est atteint.", "راقب الحقل كل أسبوع. تجاوز الموعد إذا كان الطقس غير ملائم للمرض والزراعة سليمة. لا يبرمج أي مبيد حشري مسبقا: يستعمل فقط عند بلوغ العتبة.")}</p>
  <section class="bloc"><h4>${t("Calendrier des traitements", "جدول المعاملات")}</h4>${cal.length ? lab(LB, cal) + `<p><button type="button" class="btn sm" id="gCsv">${t("Télécharger pour Excel (CSV)", "تنزيل لبرنامج Excel (CSV)")}</button></p>` : `<p>${t("Aucun traitement à date fixe pour cette période : suivez les seuils de chaque stade ci-dessous.", "لا معاملة بتاريخ محدد في هذه الفترة: اتبع عتبات كل طور أدناه.")}</p>`}
  ${R.manque.length ? `<p class="small">${t("Il n'y a plus de produit préventif possible (nombre maximal ou délai avant récolte atteint) contre :", "لم يعد هناك منتج وقائي ممكن (بلوغ العدد الأقصى أو المهلة قبل الجني) ضد:")} ${R.manque.map(m => `${esc(X.D()[m.k].n)} (${t("à partir du", "ابتداء من")} ${jm(m.d)})`).join(t(", ", "، "))}. ${t("Observez alors deux fois par semaine et traitez dès les premiers symptômes, avec les produits du stade.", "راقب عندها مرتين في الأسبوع وعالج عند أول الأعراض بمنتجات الطور.")}</p>` : ""}</section>
  <h4>${t("Stade par stade : traiter seulement si le seuil est atteint", "طورا بطور: عالج فقط عند بلوغ العتبة")}</h4>
  ${R.ph.map((x, i) => `<details class="bloc"${i === Math.max(0, vu) ? " open" : ""}><summary>${NS(x.k, c.id)} · ${entre(jm(x.da), jm(x.db))} <span class="small">(${t(`${x.l.length} à surveiller`, `${x.l.length} للمراقبة`)})</span></summary><p>${GESTES(!pc.h && x.k === "r" ? "e" : x.k === "f" && !["fl", "go", "ep"].includes(pc.f) ? "g" : x.k)}</p>
  ${x.l.length ? lab(LS, x.l.map(l => [`<b>${esc(X.D()[l.k].n)}</b><br><span class="rq q${l.rq}">${t("risque", "خطر")} ${RQ(l.rq)}</span>`, entre(jm(l.da), jm(l.db)), seuil(l), prods(l)])) : `<p>${t("Rien à surveiller en particulier à ces dates.", "لا شيء خاص للمراقبة في هذه التواريخ.")}</p>`}
  ${x.hors.length ? `<p class="small">${t("Hors saison à ces dates :", "خارج الموسم في هذه التواريخ:")} ${noms(x.hors)}.</p>` : ""}</details>`).join("")}
  <section class="bloc"><h4>${t("Règles à respecter", "قواعد يجب احترامها")}</h4><ul><li>${t("Le nombre maximal d'applications d'un produit compte pour tout le cycle, toutes maladies confondues : notez chaque traitement.", "العدد الأقصى لمعاملات المنتج يحسب لكل الدورة ولكل الأمراض معا: سجل كل معاملة.")}</li><li>${t("Suivez l'ordre des produits : il change de groupe FRAC ou IRAC à chaque fois, pour éviter les résistances.", "اتبع ترتيب المنتجات: يتغير فيه مجموع FRAC أو IRAC كلما أمكن لتجنب المقاومة.")}</li><li>${t("Ne mélangez pas deux produits sans l'accord de l'étiquette.", "لا تخلط منتجين دون موافقة الملصق.")}</li><li>${t("Après plus de 20 mm de pluie, un produit de contact est à renouveler, sans dépasser le maximum.", "بعد أكثر من 20 مم من المطر يجدد المنتج الملامس دون تجاوز الحد الأقصى.")}</li></ul>
  ${R.sans.length ? `<p><b>${t("Sans traitement utile, prévention seulement :", "دون معالجة مفيدة، الوقاية فقط:")}</b> ${noms(R.sans)}.</p>` : ""}
  <p class="small">${sr ? `${t("Stades sensibles :", "الأطوار الحساسة:")} ${/^https:/.test(sr.u || "") ? `<a href="${esc(sr.u)}" target="_blank" rel="noopener">${nom(sr)}</a>` : nom(sr)}${pc.b ? t(" (culture voisine)", " (زراعة قريبة)") : ""}. ` : t("Stades sensibles : fiches du guide. ", "الأطوار الحساسة: بطاقات الدليل. ")}${t("Mois à risque : COLEAD (Mauritanie, Sénégal, pays sahéliens), FAO (vallée du fleuve) et fiches du guide. Seuils : COLEAD et FAO ; ils sont indicatifs et à vérifier localement. Les intervalles de 10 et 14 jours entre deux préventifs et les durées des stades sont des choix de ce programme. L'étiquette et l'homologation passent toujours avant.", "أشهر الخطر: COLEAD (موريتانيا، السنغال، بلدان الساحل)، الفاو (وادي النهر) وبطاقات الدليل. العتبات: COLEAD والفاو؛ وهي إرشادية ويجب التحقق منها محليا. الفواصل 10 و14 يوما بين معاملتين وقائيتين ومدد الأطوار اختيارات هذا البرنامج. الملصق والترخيص لهما الأولوية دائما.")}</p></section>`;
  if ($("gCsv")) $("gCsv").onclick = () => csvProg(c, z);
}
function csvProg(c, z) {
  const d = document.createElement("div"), tx = h => { d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim(); }, q = s => `"${String(s).replace(/"/g, '""')}"`, R = prg;
  const ls = [[t("Date", "التاريخ"), t("Stade", "الطور"), t("Type", "النوع"), t("Contre", "ضد"), t("Produit", "المنتج"), t("Groupe", "المجموعة"), t("Dose", "الجرعة"), t("Délai avant récolte", "المهلة قبل الجني"), t("Autorisation CSP", "ترخيص CSP"), t("Condition", "الشرط"), t("Heure", "الساعة"), t("Fait le", "أنجز في")].map(q).join(";")];
  const ajoute = (da, st, ty, fs, p, co, h) => ls.push([da, st, ty, fs, (AR && p.r.ma) || p.r.m, p.r.g || "", (AR && p.r.da) || p.r.d || "", p.r.r ? (AR && p.r.ra) || p.r.r : "", p.ok ? t("oui", "نعم") : t("à confirmer", "يجب التأكد"), co, h, ""].map(x => q(tx(x))).join(";"));
  for (const e of R.ev) for (const p of e.p) ajoute(e.d, stade(R, e), TYP(e), noms(e.fs || p.fs), p, COND(e) + chaleur(e, z), heure(e, z));
  for (const x of R.ph) for (const l of x.l) for (const p of l.p) ajoute(entre(l.da, isoJ(phy.dp, p.lim)), NS(x.k, c.id), t("Selon seuil", "حسب العتبة"), esc(X.D()[l.k].n), p, seuil(l), "");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + ls.join("\r\n")], { type: "text/csv" })); a.download = `programme-${c.id}-${phy.dp}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
