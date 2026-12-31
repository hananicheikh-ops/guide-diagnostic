import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification, sendPasswordResetEmail, updateProfile } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, addDoc, deleteDoc, onSnapshot, collection, query, where, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { firebaseConfig, ADMIN_EMAIL, DRIVE_URL } from "./config.js?v=60";
import { ICON } from "./icons.js?v=24";
import { PEST_PHOTOS, CROP_PHOTOS, CREDITS } from "./photos.js?v=60";
import { AR, setLang, TYPES_AR, ORG_AR, SYN_AR, startI18n } from "./i18n.js?v=60";
import { tempJour, texteT } from "./ferti.js?v=60";
import { initOutils, fermeOutils, optZones, PAYS } from "./outils.js?v=60";

const TYPES = { F: "Champignon / Oomycète", B: "Bactérie", V: "Virus", N: "Nématode", R: "Ravageur", P: "Trouble abiotique", A: "Plante parasite" };
const ORG = { d: "Répartition et circonstances", f: "Feuilles", p: "Plante entière", t: "Tige et collet", fr: "Fruits et gousses", e: "Épis, panicules et grains", r: "Racines, tubercules et bulbes" };
if (AR) { Object.assign(TYPES, TYPES_AR); Object.assign(ORG, ORG_AR); }
// Rangement des fiches par groupe, dans cet ordre : [titre de la section, nom court du bouton].
const GRP = AR
  ? { F: ["الفطريات والبياض", "فطريات"], B: ["البكتيريا", "بكتيريا"], V: ["الفيروسات", "فيروسات"], N: ["النيماتودا", "نيماتودا"], R: ["الآفات (حشرات، عناكب، حيوانات أخرى)", "آفات"], A: ["النباتات الطفيلية", "نباتات طفيلية"], P: ["اضطرابات غير حيوية (تربة، مناخ، نقص عناصر)", "اضطرابات غير حيوية"] }
  : { F: ["Champignons et mildious", "Champignons"], B: ["Bactéries", "Bactéries"], V: ["Virus", "Virus"], N: ["Nématodes", "Nématodes"], R: ["Ravageurs (insectes, acariens, autres animaux)", "Ravageurs"], A: ["Plantes parasites", "Plantes parasites"], P: ["Troubles abiotiques (sol, climat, carences)", "Troubles abiotiques"] };
const ORD = k => Object.keys(GRP).indexOf(D[k].t);
const parGroupe = ks => Object.keys(GRP).map(g => [g, ks.filter(k => D[k]?.t === g)]).filter(x => x[1].length);

const $ = i => document.getElementById(i);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const svg = (id, n = "") => CROP_PHOTOS.includes(id) ? `<img class="ph" src="img/crops/${id}.jpg" alt="${esc(n)}" loading="lazy" width="360" height="360">` : `<svg viewBox="0 0 64 64">${ICON[id] || ""}</svg>`;
const lock = '<div class="lock"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>';

$("hero").innerHTML = PEST_PHOTOS.map(([k, n]) => `<figure><img src="img/pests/${k}.jpg" alt="${n}" width="360" height="360"><figcaption>${n}</figcaption></figure>`).join("");
$("credits").innerHTML = CREDITS.map(([s, a, l, u]) => `<li>${s} : <a href="${u}" target="_blank" rel="noopener">${a}</a>, ${l}</li>`).join("");
$("lang").textContent = AR ? "Français" : "العربية"; $("lang").lang = AR ? "fr" : "ar";
$("lang").onclick = () => setLang(AR ? "fr" : "ar");
startI18n();

/* ---------- État ---------- */
let S = {}, D = {}, C = [];
// Lutte chimique (matières actives, doses) : document séparé "prive/lutte", que le serveur ne donne qu'aux administrateurs.
let Q = null, qErr = "";
// Noms français conservés en version arabe : les observations envoyées à l'administrateur restent en français.
let FRN = { S: {}, D: {}, C: {} };
let state = { view: "crops", crop: null, sel: [], tab: "attente", part: "toutes", authTab: "demande" };
let auth, db, me = null, isAdmin = false, isOwner = false, admins = [], granted = false, unsubs = [];
let reqs = [], acces = {}, obs = [];

const configured = !Object.values(firebaseConfig).some(v => String(v).includes("A_REMPLIR")) && !ADMIN_EMAIL.includes("A_REMPLIR");

/* ---------- Affichage des écrans ---------- */
function hideApp() { document.body.classList.remove("inapp");
  ["crops", "diag", "admin", "obs", "meth"].forEach(s => $(s).hidden = true);
  $("nav").hidden = true;
}
function gate(html, { ask = false, no = false } = {}) {
  hideApp(); closeAboutSilently();
  const g = $("gate"); g.hidden = false; g.className = "gate" + (no ? " no" : ""); g.innerHTML = html;
  $("hask").hidden = !ask;
}
function msgErr(e) {
  const c = e?.code || "";
  if (c.includes("email-already-in-use")) return "Un compte existe déjà avec cet e-mail : utilisez l'onglet « Se connecter ».";
  if (c.includes("weak-password")) return "Le mot de passe doit contenir au moins 6 caractères.";
  if (c.includes("invalid-email")) return "Adresse e-mail invalide.";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "E-mail ou mot de passe incorrect.";
  if (c.includes("too-many-requests")) return "Trop de tentatives. Réessayez dans quelques minutes.";
  if (c.includes("network")) return "Problème de connexion internet. Réessayez.";
  if (c.includes("permission-denied")) return "Opération refusée par le serveur.";
  if (c.includes("operation-not-allowed")) return "La connexion par e-mail n'est pas activée dans Firebase (Authentication › Sign-in method › Adresse e-mail/Mot de passe).";
  if (c.includes("unauthorized-domain")) return "Ce site n'est pas autorisé dans Firebase (Authentication › Paramètres › Domaines autorisés).";
  if (c.includes("configuration-not-found")) return "Firebase Authentication n'est pas encore activé pour ce projet.";
  return "Une erreur est survenue. Réessayez." + (c ? " (code : " + c + ")" : "");
}

/* Accueil : demande d'accès (création de compte) ou connexion */
function showWelcome() {
  const d = state.authTab === "demande";
  gate(`<p style="margin:0 0 10px"><button type="button" class="link" id="toLanding">← Présentation du guide</button></p>` + lock + `<h2>Accès réservé</h2><p>Vous avez besoin d'une autorisation d'accès pour utiliser ce guide. Envoyez une demande : l'administrateur l'acceptera ou la refusera.</p>
  <div class="seg" role="tablist"><button type="button" id="tabD" class="${d ? "on" : ""}">Demander l'accès</button><button type="button" id="tabC" class="${d ? "" : "on"}">Se connecter</button></div>
  <form id="af" novalidate>
   ${d ? `<label class="f" for="nom">Nom et prénom</label><input type="text" id="nom" required maxlength="80" autocomplete="name">
   <label class="f" for="orgn">Établissement ou exploitation</label><input type="text" id="orgn" maxlength="120" autocomplete="organization">
   <label class="f" for="motif">Motif de la demande</label><textarea id="motif" maxlength="500" placeholder="Ex. : étudiant en protection des plantes, technicien de serre…"></textarea>` : ""}
   <label class="f" for="email">E-mail</label><input type="email" id="email" required autocomplete="email">
   <label class="f" for="pwd">Mot de passe${d ? " (6 caractères minimum)" : ""}</label><input type="password" id="pwd" required minlength="6" autocomplete="${d ? "new-password" : "current-password"}">
   <p id="aerr" class="err" hidden></p><p id="aok" class="ok" hidden></p>
   <p style="margin-top:16px"><button class="btn" id="asend">${d ? "Envoyer la demande d'autorisation" : "Se connecter"}</button></p>
   ${d ? '<p class="small">Votre e-mail et votre mot de passe vous serviront à vous connecter une fois la demande acceptée.</p>' : '<button type="button" class="link" id="forgot">Mot de passe oublié ?</button>'}
  </form>`, { ask: true });
  $("toLanding").onclick = landing;
  $("tabD").onclick = () => { state.authTab = "demande"; showWelcome(); };
  $("tabC").onclick = () => { state.authTab = "connexion"; showWelcome(); };
  $("forgot") && ($("forgot").onclick = async () => {
    const em = $("email").value.trim(); const err = $("aerr"), ok = $("aok"); err.hidden = ok.hidden = true;
    if (!em) { err.textContent = "Saisissez d'abord votre e-mail."; err.hidden = false; return; }
    try { await sendPasswordResetEmail(auth, em); ok.textContent = "Un e-mail de réinitialisation a été envoyé."; ok.hidden = false; }
    catch (e) { err.textContent = msgErr(e); err.hidden = false; }
  });
  $("af").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("aerr"), b = $("asend"); err.hidden = true;
    const em = $("email").value.trim(), pw = $("pwd").value;
    if (d && !$("nom").value.trim()) { err.textContent = "Indiquez votre nom."; err.hidden = false; return; }
    if (!em || !pw) { err.textContent = "Indiquez votre e-mail et votre mot de passe."; err.hidden = false; return; }
    b.disabled = true;
    try {
      if (d) {
        const dem = { nom: $("nom").value.trim(), org: $("orgn").value.trim(), motif: $("motif").value.trim() };
        pending = dem;
        const cred = await createUserWithEmailAndPassword(auth, em, pw);
        await updateProfile(cred.user, { displayName: dem.nom }).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, em, pw);
      }
    } catch (e2) { pending = null; err.textContent = msgErr(e2); err.hidden = false; b.disabled = false; }
  });
}
let pending = null; // demande saisie pendant la création du compte

async function saveRequest(dem) {
  await setDoc(doc(db, "demandes", me.uid), { nom: dem.nom, org: dem.org || "", motif: dem.motif || "", email: me.email || "", at: Date.now() });
}

function showRequestForm() {
  gate(lock + `<h2>Demande d'accès</h2><p>Vous êtes connecté avec ${esc(me.email)}. Complétez votre demande : l'administrateur l'acceptera ou la refusera.</p>
  <form id="rf"><label class="f" for="nom">Nom et prénom</label><input type="text" id="nom" required maxlength="80" value="${esc(me.displayName || "")}">
  <label class="f" for="orgn">Établissement ou exploitation</label><input type="text" id="orgn" maxlength="120">
  <label class="f" for="motif">Motif de la demande</label><textarea id="motif" maxlength="500"></textarea>
  <p id="rerr" class="err" hidden></p><p style="margin-top:16px"><button class="btn" id="rsend">Envoyer la demande d'autorisation</button> <button class="btn ghost" type="button" id="lo">Se déconnecter</button></p></form>`, { ask: false });
  $("lo").onclick = () => signOut(auth);
  $("rf").addEventListener("submit", async e => {
    e.preventDefault(); const b = $("rsend"); $("rerr").hidden = true;
    if (!$("nom").value.trim()) { $("rerr").textContent = "Indiquez votre nom."; $("rerr").hidden = false; return; }
    b.disabled = true;
    try { await saveRequest({ nom: $("nom").value.trim(), org: $("orgn").value.trim(), motif: $("motif").value.trim() }); }
    catch (e2) { $("rerr").textContent = msgErr(e2); $("rerr").hidden = false; b.disabled = false; }
  });
}
function showWaiting() {
  gate(lock + `<h2>Demande envoyée</h2><p>Votre demande d'accès est en attente de validation par l'administrateur. Cette page s'ouvrira automatiquement dès que l'accès sera accordé ; vous pouvez aussi revenir plus tard et vous connecter avec ${esc(me.email)}.</p><p><button class="btn ghost" type="button" id="lo">Se déconnecter</button></p>`);
  $("lo").onclick = () => signOut(auth);
}
function showRefused() {
  gate(lock + `<h2>Accès refusé</h2><p>Vous avez besoin d'une autorisation d'accès pour utiliser ce guide. Votre demande n'a pas été acceptée par l'administrateur.</p><p><button class="btn ghost" type="button" id="lo">Se déconnecter</button></p>`, { no: true });
  $("lo").onclick = () => signOut(auth);
}
const verifSettings = () => ({ url: location.origin + location.pathname });
function sendVerifOnce(u) {
  const k = "verif:" + u.uid; let last = 0;
  try { last = +localStorage.getItem(k) || 0; } catch (e) {}
  if (Date.now() - last < 3600e3) return; // un seul e-mail par heure : chaque nouvel envoi rend les liens précédents inutilisables
  try { localStorage.setItem(k, String(Date.now())); } catch (e) {}
  sendEmailVerification(u, verifSettings()).catch(() => {});
}
function showVerify() {
  gate(lock + `<h2>Vérifiez votre e-mail d'administrateur</h2><p>Pour protéger l'espace administrateur, confirmez l'adresse ${esc(me.email)} : ouvrez <b>le dernier</b> e-mail reçu de Firebase (regardez aussi les courriers indésirables) et cliquez sur le lien. Cette page s'ouvrira toute seule dès que l'adresse sera confirmée.</p>
  <p id="vmsg" class="small" role="status"></p><p class="acts" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="vdone">J'ai confirmé</button><button class="btn ghost" type="button" id="vsend">Renvoyer l'e-mail</button><button class="btn ghost" type="button" id="lo">Se déconnecter</button></p>`);
  $("lo").onclick = () => signOut(auth);
  let done = false;
  const check = async () => {
    if (done || !auth.currentUser) return false;
    try { await auth.currentUser.reload(); } catch (e) { return false; }
    if (!auth.currentUser.emailVerified) return false;
    done = true; clearInterval(t);
    try { await auth.currentUser.getIdToken(true); } catch (e) {}
    me = auth.currentUser; startAdmin(); return true;
  };
  const t = setInterval(check, 4000); unsubs.push(() => clearInterval(t));
  $("vsend").onclick = async () => {
    try { await sendEmailVerification(me, verifSettings()); try { localStorage.setItem("verif:" + me.uid, String(Date.now())); } catch (e) {} $("vmsg").textContent = "Nouvel e-mail envoyé. Utilisez uniquement ce dernier e-mail : les liens des précédents ne fonctionnent plus."; }
    catch (e) { $("vmsg").textContent = msgErr(e); }
  };
  $("vdone").onclick = async () => {
    $("vmsg").textContent = "Vérification…";
    if (!(await check())) $("vmsg").textContent = "L'adresse n'est pas encore confirmée. Si le lien affichait « expiré » ou « déjà utilisé », cliquez sur « Renvoyer l'e-mail » et utilisez ce nouveau lien.";
  };
}

/* ---------- Contenu protégé ---------- */
async function loadContent() {
  const s = await getDoc(doc(db, "guide", "contenu"));
  if (!s.exists()) return false;
  let A; ({ S, D, C, A } = s.data());
  FRN = { S: {}, D: {}, C: {} };
  for (const k in S) FRN.S[k] = S[k][1]; for (const k in D) FRN.D[k] = D[k].n; for (const c of C) FRN.C[c.id] = c.n;
  // Version arabe : le contenu traduit remplace le texte français quand la traduction existe.
  if (AR && A) {
    for (const k in S) if (A.S?.[k]) S[k] = [S[k][0], A.S[k], ...S[k].slice(2)];
    for (const k in D) if (A.D?.[k]) D[k] = { ...D[k], ...A.D[k] };
    C = C.map(c => A.C?.[c.id] ? { ...c, n: A.C[c.id] } : c);
    // Légendes des photos : traduites, ou masquées si la traduction manque.
    const leg = p => p && typeof p === "object" && p.l ? { ...p, l: A.L?.[p.l] || "" } : p;
    for (const k in S) { const m = S[k][2]; if (m && typeof m === "object") S[k][2] = m.f ? leg(m) : Object.fromEntries(Object.entries(m).map(([c, p]) => [c, leg(p)])); }
    for (const k in D) if (Array.isArray(D[k].ph)) D[k].ph = D[k].ph.map(leg);
  }
  await loadPrive();
  return true;
}
async function loadPrive() {
  Q = null; qErr = "";
  if (!isAdmin) return;
  try { const s = await getDoc(doc(db, "prive", "lutte")); if (s.exists()) Q = s.data(); } catch (e) { qErr = e?.code || "erreur"; }
}
// Matières autorisées par le CSP pour cette culture ou cet usage : affichées en premier.
const cspNo = (r, crop = state.crop) => (r.k || []).some(x => !(Q.csp?.[x] || []).includes(r.u || crop)) ? 1 : 0;
// Autorisation CSP/CILSS de chaque matière d'une ligne, pour la culture affichée ou l'usage (stocks, criquets, semences).
function cspHtml(r, crop = state.crop) {
  if (!Q.csp || !r.k) return "";
  const use = r.u || crop, U = AR ? { semences: "معالجة البذور", stocks: "الحبوب المخزنة", criquets: "الجراد", coton: "القطن" } : { semences: "semences", stocks: "grains stockés", criquets: "criquets", coton: "cotonnier" };
  const nom = x => U[x] || C.find(c => c.id === x)?.n || x, mat = x => (AR && Q.ma?.[x]) || x;
  const no = r.k.filter(x => !(Q.csp[x] || []).includes(use));
  if (!no.length) return `<br><span class="csp ok">${AR ? "مرخص من CSP لهذا الاستعمال أو هذه الزراعة" : r.u ? "Autorisé par le CSP pour cet usage" : "Autorisé par le CSP sur cette culture"}</span>`;
  return "<br>" + no.map(x => {
    const w = r.k.length > 1 ? mat(x) + (AR ? ": " : " : ") : "", l = (Q.csp[x] || []).map(nom).join(AR ? "، " : ", ");
    return `<span class="csp no">${esc(w + ((Q.fin?.[x] || []).includes(use) ? (AR ? "انتهى ترخيص CSP في نهاية 2026" : "autorisation CSP échue fin 2026") : (AR ? "غير مرخص من CSP على هذه الزراعة" : "non autorisé par le CSP sur cette culture")) + (l ? (AR ? ` (مرخص على: ${l})` : ` (autorisé sur : ${l})`) : ""))}</span>`;
  }).join("<br>");
}
// Bloc réservé aux administrateurs dans une fiche : lignes valables pour la culture affichée (c absent : toutes).
function lutteHtml(k, crop = state.crop, only = null, titre = "Lutte chimique") {
  if (!isAdmin || !Q) return "";
  const rows = (only || (Q.D?.[k] || []).filter(r => !r.c || r.c.includes(crop))).slice().sort((x, y) => cspNo(x, crop) - cspNo(y, crop)), nt = (AR && Q.NA?.[k]) || Q.N?.[k] || "";
  if (!rows.length && !nt) return "";
  const td = (l, v) => `<td data-l="${l}">${v ? esc(v) : "–"}</td>`;
  const src = r => { const x = Q.src?.[r.s], n = (AR && x?.na) || x?.n || "–"; return /^https:/.test(x?.u || "") ? `<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n); };
  return `<div class="prive"><h5>${titre}</h5><p class="small">Visible par les administrateurs seulement</p>${nt ? `<p>${esc(nt)}</p>` : ""}${rows.length ? `<table class="stack"><thead><tr><th>Matière active</th><th>Groupe</th><th>Dose par hectare</th><th>Délai avant récolte</th><th>Source</th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Matière active"><b>${esc((AR && r.ma) || r.m)}</b>${AR && r.ma ? ` <span class="small" dir="ltr">${esc(r.m)}</span>` : ""}${cspHtml(r, crop)}${r.o ? `<br><span class="small">${esc((AR && r.oa) || r.o)}</span>` : ""}</td>${td("Groupe", r.g)}${td("Dose par hectare", (AR && r.da) || r.d)}${td("Délai avant récolte", (AR && r.ra) || r.r)}<td data-l="Source">${src(r)}</td></tr>`).join("")}</tbody></table><p class="small">Doses en grammes de matière active, pas en quantité de produit commercial. Vérifiez toujours l'étiquette du produit et son homologation en cours avant de conseiller un traitement.</p>` : ""}</div>`;
}
// Paramètres de culture (administrateurs) : salinité, pH, température, semis, irrigation et engrais, d'après Q.E.
// Fréquence = réserve facilement utilisable du sol / besoin du jour (FAO-56, chapitre 8, tableaux 19 et 22).
// Besoin = ETo du mois (FAO-56, équation 6-6) × Kc du stade ; pertes : goutte-à-goutte 90 %, raie ou bassin 60 % (FAO).
const eauPref = (k, v) => { try { if (v === undefined) return localStorage.getItem("eau-" + k); localStorage.setItem("eau-" + k, v); } catch (e) {} return null; };
const EAU_CL = { S: ["sensible au sel", "حساسة للملح"], MS: ["modérément sensible au sel", "متوسطة الحساسية للملح"], MT: ["modérément tolérante au sel", "متوسطة التحمل للملح"] };
const nf = (v, d = 1) => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: d });
const tJour = { x: "", n: "" }; // température du jour saisie, gardée d'une culture à l'autre
function eauHtml() {
  const e = isAdmin && Q?.E?.c?.[state.crop]; if (!e?.T) return ""; // absent tant que le nouveau contenu n'est pas importé
  const t = (f, a) => AR ? a : f, u = v => `<bdi dir="ltr">${v}</bdi>`, z = Q.E.z, id = eauPref("zone"), m = new Date().getMonth();
  const mois = i => new Date(2024, i, 15).toLocaleDateString(AR ? "ar-MR-u-nu-latn" : "fr-FR", { month: "long" });
  const pertes = [t("Aucune perte", "دون نقص"), "– 10 %", "– 25 %", "– 50 %"];
  const sel = e.e ? `<table><thead><tr><th>${t("Rendement", "المردود")}</th><th>${t("Sol (CEe)", "التربة (CEe)")}</th><th>${t("Eau (CE)", "الماء (CE)")}</th></tr></thead><tbody>${pertes.map((p, i) => `<tr><td>${i ? u(p) : p}</td><td>${u((i ? "" : "≤ ") + nf(e.e[i]))}</td><td>${u((i ? "" : "≤ ") + nf(e.w[i]))}</td></tr>`).join("")}</tbody></table><p class="small">${t("Valeurs en dS/m (= mS/cm). CEe : mesurée au laboratoire sur un extrait de sol saturé.", "القيم بوحدة dS/m (تساوي mS/cm). CEe: تقاس في المختبر على مستخلص تربة مشبعة.")}</p>`
    : `<p class="small">${t("Pas de seuil précis publié.", "لا توجد عتبة دقيقة منشورة.")}</p>${e.n ? `<p>${esc((AR && e.na) || e.n)}</p>` : ""}`;
  return `<details class="prive eau"${(eauPref("ferme") ?? (innerWidth < 600 ? "1" : "0")) === "1" ? "" : " open"}><summary>${t("Paramètres de culture : sol, eau, température, semis, engrais", "معطيات الزراعة: التربة، الماء، الحرارة، البذر، التسميد")}</summary>
  <p class="small">${t("Visible par les administrateurs seulement", "مرئي للمسؤولين فقط")}</p>
  <div class="eaug"><div><h5>${t("Salinité du sol et de l'eau", "ملوحة التربة والماء")}</h5>${e.t ? `<p>${t("Culture", "زراعة")} ${EAU_CL[e.t][AR ? 1 : 0]}.</p>` : ""}${sel}</div>
  <div><h5>${t("pH du sol", "pH التربة")}</h5><p><b class="eaun">${u(nf(e.p[0]) + " – " + nf(e.p[1]))}</b><br>${t("pH idéal", "pH المثالي")}</p><p>${t("Limites supportées :", "الحدود المحتملة:")} ${u(nf(e.p[2]) + " – " + nf(e.p[3]))}</p><p class="small">${t("Eau d'irrigation : pH normal de 6,5 à 8,4.", "ماء الري: pH العادي من 6,5 إلى 8,4.")}</p></div>
  <div><h5>${t("Température", "الحرارة")}</h5><p><b class="eaun">${u(e.T[0] + " – " + e.T[1] + " °C")}</b><br>${t("température idéale (moyenne du jour et de la nuit)", "الحرارة المثالية (متوسط النهار والليل)")}</p><p>${t("Limites supportées :", "الحدود المحتملة:")} ${u(e.T[2] + " – " + e.T[3] + " °C")}</p>${e.nt ? `<p>${esc((AR && e.nta) || e.nt)}</p>` : ""}</div>
  <div>${engrais(e.F)}</div></div>
  <h4>${t("Selon la zone et le mois", "حسب المنطقة والشهر")}</h4>
  <div class="eaus"><span><label for="eauZ">${t("Zone", "المنطقة")}</label><select id="eauZ">${optZones(z, id, AR, esc)}</select></span><span><label for="eauM">${t("Mois", "الشهر")}</label><select id="eauM">${[...Array(12).keys()].map(i => `<option value="${i}"${i === m ? " selected" : ""}>${esc(mois(i))}</option>`).join("")}</select></span></div>
  <div class="eaus tj"><span><label for="eauX">${t("Température la plus haute du jour (°C)", "أعلى حرارة في اليوم (<bdi dir=\"ltr\">°C</bdi>)")}</label><input type="text" inputmode="decimal" maxlength="5" autocomplete="off" id="eauX" value="${esc(tJour.x)}"></span><span><label for="eauN">${t("Température de la nuit (°C)", "حرارة الليل (<bdi dir=\"ltr\">°C</bdi>)")}</label><input type="text" inputmode="decimal" maxlength="5" autocomplete="off" id="eauN" value="${esc(tJour.n)}"></span></div>
  <p class="small">${t("Facultatif : l'irrigation est recalculée avec ces températures, mesurées dehors à l'ombre. Laissez vide pour garder la moyenne du mois.", "اختياري: يعاد حساب الري بهذه الحرارة، المقاسة في الخارج في الظل. اتركها فارغة للاحتفاظ بمتوسط الشهر.")}</p>
  <div id="eauT"></div>
  <p class="small">${t("Estimation calculée, à ajuster sur le terrain (un écart de 20 % ou plus est possible). La pluie n'est pas déduite : baissez l'apport après une pluie et contrôlez l'humidité du sol à la main. Les doses d'engrais sont des fourchettes générales : une analyse de sol permet de les réduire. Les seuils de sel supposent un sol bien drainé et 15 à 20 % d'eau en plus pour lessiver les sels ; si votre eau est salée, ajoutez cette part.", "تقدير محسوب يجب ضبطه في الحقل (قد يبلغ الفرق 20 % أو أكثر). المطر غير مخصوم: خفض الكمية بعد المطر وراقب رطوبة التربة باليد. جرعات السماد نطاقات عامة: يسمح تحليل التربة بتخفيضها. تفترض عتبات الملح تربة جيدة الصرف و15 إلى 20 % ماء إضافيا لغسل الأملاح؛ إذا كان ماؤك مالحا فأضف هذه الكمية.")}</p>
  <p class="small">${t("Sources : FAO, bulletins 29, 56 et 61, ECOCROP et calendriers culturaux ; climat 2001-2020 : NASA POWER ; Sénégal, Madagascar et une partie de la Mauritanie : normales des stations (NOAA, OMM).", "المصادر: الفاو، النشرات 29 و56 و61، ECOCROP والتقاويم الزراعية؛ المناخ 2001-2020: NASA POWER؛ السنغال ومدغشقر وجزء من موريتانيا: معدلات المحطات 1991-2020 (NOAA، OMM).")}</p></details>`;
}
const fourch = (v, un) => `<bdi dir="ltr" class="nw">${v[0] === v[1] ? nf(v[0]) : nf(v[0]) + " – " + nf(v[1])}</bdi> ${un}`;
function engrais(f) {
  const t = (a, b) => AR ? b : a, L = [[f.o, t("Fumier ou compost", "سماد عضوي"), t("t/ha", "طن/هكتار")], [f.g, t("Engrais NPK", "سماد NPK"), t("kg/ha", "كغ/هكتار")], [f.d, t("DAP (18-46-0)", "DAP (18-46-0)"), t("kg/ha", "كغ/هكتار")], [f.u, t("Urée (46 % N)", "يوريا (46 % N)"), t("kg/ha", "كغ/هكتار")]].filter(x => x[0]);
  return `<h5>${t("Fertilisation (total par culture)", "التسميد (المجموع لكل زراعة)")}</h5>${L.length ? `<table class="engr"><tbody>${L.map(([v, n, k]) => `<tr><td>${n}</td><td><b>${fourch(v, k)}</b></td></tr>`).join("")}</tbody></table>` : ""}${f.q ? `<p>${esc((AR && f.qa) || f.q)}</p>` : ""}${f.n ? `<p>${esc((AR && f.na) || f.n)}</p>` : ""}<p class="small">${f.g && f.g[0] !== f.g[1] ? t("100 kg de NPK 15-15-15 apportent 15 kg d'azote, 15 kg de P₂O₅ et 15 kg de K₂O. ", "100 كغ من NPK 15-15-15 تعطي 15 كغ آزوت و15 كغ P₂O₅ و15 كغ K₂O. ") : ""}${f.s ? t("Source : ", "المصدر: ") + `<bdi>${esc(f.s)}</bdi>.` : ""}</p>`;
}
// Mois favorables de la zone, comparés à la température idéale et à la limite supportée par la culture.
function climat(e, z) {
  const t = (a, b) => AR ? b : a, ms = i => new Date(2024, i, 15).toLocaleDateString(AR ? "ar-MR-u-nu-latn" : "fr-FR", { month: "long" });
  const g = [[], [], [], []]; z.tn.forEach((n, i) => { const x = (n + z.tx[i]) / 2; g[x > e.T[3] ? 3 : x > e.T[1] ? 2 : x < e.T[0] ? 0 : 1].push(i); });
  // Une période à cheval sur l'année se lit dans l'ordre : décembre, janvier, février.
  const suite = l => { if (l.length === 12 || !l.includes(0) || !l.includes(11)) return l; let k = 11; while (l.includes(k)) k--; return [...l.filter(i => i > k), ...l.filter(i => i < k)]; };
  const N = [t("Plus frais que l'idéal", "أبرد من المثالي"), t("Température idéale", "حرارة مثالية"), t("Plus chaud que l'idéal", "أحر من المثالي"), t("Trop chaud", "حار جدا")], m = +$("eauM").value;
  return `<h5>${t("Température de la zone", "حرارة المنطقة")}</h5><ul>${[1, 0, 2, 3].filter(i => g[i].length).map(i => `<li><b>${N[i]}</b>${t(" : ", ": ")}${g[i].length === 12 ? t("toute l'année", "طوال السنة") : suite(g[i]).map(ms).join(t(", ", "، "))}</li>`).join("")}</ul><p class="small">${t("En", "في")} ${ms(m)}${t(" : ", ": ")}${t("nuit", "الليل")} <bdi dir="ltr">${z.tn[m]} °C</bdi>${t(", jour", "، النهار")} <bdi dir="ltr">${z.tx[m]} °C</bdi> ${t("en moyenne.", "في المتوسط.")}</p>`;
}
const VOIS = { g1: ["g2"], g2: ["g1", "g6"], g4: [], g6: ["g2", "g10"], g7: ["g1"], g10: ["g6"], // Madagascar : zones de climat proche
  n1: ["n2", "f"], n2: ["f", "ml"], n3: ["n4", "n2", "f", "ml"], n4: ["n3", "n2"], n5: ["n6", "n4"], n6: ["n5"], // Sénégal
  a: ["s", "ml"] }; // Mauritanie, zone aride : jamais les dates du fleuve
function semis(e, z) {
  const t = (a, b) => AR ? b : a, h = `<h5>${t("Calendrier de semis", "تقويم البذر")}</h5>`;
  if (VOIS[z.s] && ![z.s, ...VOIS[z.s]].some(c => e.S?.some(x => x.z === c))) return h + `<p>${t("La FAO ne donne pas de calendrier pour cette culture dans cette région : choisissez les mois à température idéale ci-dessus et évitez les mois les plus pluvieux.", "لا تعطي الفاو تقويما لهذه الزراعة في هذه الجهة: اختر الأشهر ذات الحرارة المثالية أعلاه وتجنب الأشهر الأكثر مطرا.")}</p>`;
  if (!e.S) return h + `<p>${t("Pas de calendrier sahélien trouvé pour cette culture : choisissez les mois à température idéale ci-dessus.", "لم نجد تقويما ساحليا لهذه الزراعة: اختر الأشهر ذات الحرارة المثالية أعلاه.")}</p>`;
  const o = c => e.S.filter(x => x.z === c), NZ = { f: z.p === "SN" ? ["vallée du fleuve, rive mauritanienne", "وادي النهر، الضفة الموريتانية"] : ["zone du fleuve", "منطقة النهر"], m: ["zone maritime", "المنطقة البحرية"], s: ["zone sahélienne", "منطقة الساحل"], a: ["zone aride, oasis", "المنطقة الجافة، الواحات"], sn: ["vallée du fleuve, rive sénégalaise", "وادي النهر، الضفة السنغالية"], ml: ["zone sahélienne du Mali", "منطقة الساحل في مالي"],
    g1: ["zone Nord", "منطقة الشمال"], g2: ["zone Nord-Ouest", "منطقة الشمال الغربي"], g4: ["Hautes Terres", "المرتفعات"], g6: ["zone Centre-Ouest", "منطقة الوسط الغربي"], g7: ["zone Nord-Est", "منطقة الشمال الشرقي"], g10: ["zone Sud et Sud-Ouest", "منطقة الجنوب والجنوب الغربي"],
    n1: ["Niayes", "النياي"], n2: ["vallée du fleuve", "وادي النهر"], n3: ["zone sylvopastorale", "المنطقة الرعوية"], n4: ["bassin arachidier", "حوض الفول السوداني"], n5: ["Centre-Est et Sud-Est", "الوسط الشرقي والجنوب الشرقي"], n6: ["Casamance", "كازامانس"] };
  let c = z.s, l = o(c); const direct = l.length, nc = z.p === "MG" ? [e.ng, e.nga] : z.p === "SN" ? [e.ns, e.nsa] : [e.nc, e.nca]; if (!l.length) { c = (VOIS[z.s] || ["f", "sn", "ml", "s"]).find(k => o(k).length); l = o(c); }
  const d = v => { const [j, m] = v.split("/"); return new Date(2024, m - 1, j).toLocaleDateString(AR ? "ar-MR-u-nu-latn" : "fr-FR", { day: "numeric", month: "long" }).replace(/^1 /, AR ? "1 " : "1er "); };
  return h + `<ul>${l.map(x => `<li>${x.an ? `<b>${t("Toute l'année", "طوال السنة")}</b>` : `${t("Du", "من")} <b>${d(x.a)}</b> ${t("au", "إلى")} <b>${d(x.b)}</b>`}${x.c ? ` · ${t("cycle de", "دورة من")} ${fourch(x.c, t("jours", "يوما"))}` : ""}</li>`).join("")}</ul>${direct ? "" : `<p>${t("La FAO ne donne pas de date pour votre zone : ces dates viennent d'une zone voisine", "لا تعطي الفاو تواريخ لمنطقتكم: هذه التواريخ من منطقة مجاورة")} (${NZ[c][AR ? 1 : 0]}).</p>`}${nc[0] ? `<p>${esc((AR && nc[1]) || nc[0])}</p>` : ""}<p class="small">${direct ? `${t("Calendrier FAO,", "تقويم الفاو،")} ${PAYS[z.p || "MR"][AR ? 1 : 0]} (${NZ[c][AR ? 1 : 0]}). ` : ""}${e.rp ? t("Il s'agit du semis en pépinière, avant le repiquage.", "المقصود هو البذر في المشتل قبل الشتل.") : ""}</p>`;
}
// Nombre de jours entre deux arrosages ; réserve du sol : 80 mm/m (sable), 155 mm/m (limon ou argile).
function freq(e, st, o) {
  if (!e.R) return `<p>${AR ? "أبق الحقل مغمورا أو مشبعا: لا يترك ليجف." : "Gardez la parcelle inondée ou saturée : elle ne doit pas sécher."}</p>`;
  const t = (a, b) => AR ? b : a, [zr, p] = e.R, zi = Math.min(.2, zr), Z = [zi, (zi + zr) / 2, zr, zr];
  const j = (w, z, au) => { const n = Math.floor(Math.min(.8, Math.max(.1, p + .04 * (5 - w))) * au * z / w); return n < 1 ? t("1 à 2 fois par jour", "1 إلى 2 مرة يوميا") : n === 1 ? t("chaque jour", "كل يوم") : n >= 10 ? t("tous les 10 jours ou plus", "كل 10 أيام أو أكثر") : AR ? (n === 2 ? "كل يومين" : `كل ${n} أيام`) : `tous les ${n} jours`; };
  return `<table class="frq"><thead><tr><th>${t("Stade", "المرحلة")}</th><th>${t("Sol sableux", "تربة رملية")}</th><th>${t("Sol limoneux ou argileux", "تربة طميية أو طينية")}</th></tr></thead><tbody>${st.map(([n, k], i) => `<tr><td><b>${n}</b></td><td>${j(o * k, Z[i], 80)}</td><td>${j(o * k, Z[i], 155)}</td></tr>`).join("")}</tbody></table><p class="small">${t("Délai maximal entre deux arrosages en raie ou bassin. Apportez à chaque fois la quantité du jour multipliée par le nombre de jours. En goutte-à-goutte, arrosez plus souvent, car seule une partie du sol est mouillée.", "أقصى مدة بين ريتين بالخطوط أو الأحواض. أعط في كل مرة كمية اليوم مضروبة في عدد الأيام. بالتنقيط، اسق أكثر، لأن جزءا فقط من التربة يبتل.")}</p>`;
}
function pluie(z, m, w) { // pluie moyenne du mois, comparée au besoin en pleine végétation
  const t = (a, b) => AR ? b : a, j = z.r[m] / 30.4;
  return `<h5>${t("Pluie de la zone", "أمطار المنطقة")}</h5><p>${t("En moyenne", "في المتوسط")} <b><bdi dir="ltr">${nf(z.r[m], 0)} mm</bdi></b> ${t("ce mois-ci, soit", "هذا الشهر، أي")} <bdi dir="ltr">${nf(j)} mm</bdi> ${t("par jour.", "في اليوم.")} ${j >= w ? t("C'est plus que le besoin de la culture : arrosez seulement pendant les périodes sèches et drainez la parcelle.", "هذا أكثر من حاجة الزراعة: اسق في الفترات الجافة فقط وصرف ماء الحقل.") : j >= w / 3 ? t("Une partie du besoin est couverte : baissez l'arrosage après chaque pluie.", "يغطي جزءا من الحاجة: خفض الري بعد كل مطر.") : t("Trop peu pour la culture : l'irrigation est nécessaire.", "قليل جدا للزراعة: الري ضروري.")}</p>`;
}
function eauTable() {
  const e = Q?.E?.c?.[state.crop], b = $("eauT"); if (!e || !b) return;
  const t = (f, a) => AR ? a : f, zo = Q.E.z.find(x => x.id === $("eauZ").value), q0 = tempJour(tJour.x, tJour.n, zo, +$("eauM").value), tj = q0 && !q0.err, o = tj ? q0.et : zo.m[+$("eauM").value], [i, p, f] = e.k;
  const st = [[t("Début", "البداية"), i], [t("Croissance", "النمو"), (i + p) / 2], [t("Pleine végétation", "ذروة النمو"), p], [t("Fin de cycle", "نهاية الدورة"), (p + f) / 2]];
  const h = e.r ? [t("Bassin inondé (m³/ha)", "حوض مغمور (م³/هكتار)")] : [t("Goutte-à-goutte (m³/ha)", "ري بالتنقيط (م³/هكتار)"), t("Raie ou bassin (m³/ha)", "خطوط أو أحواض (م³/هكتار)")];
  const L = [t("Stade", "المرحلة"), t("Besoin de la plante (L/m²)", "حاجة النبات (ل/م²)"), ...h];
  b.innerHTML = `<div class="eaug"><div>${climat(e, zo)}</div><div>${semis(e, zo)}</div></div>${zo.r ? pluie(zo, +$("eauM").value, zo.m[+$("eauM").value] * p) : ""}<h5>${tj ? t("Irrigation de ce jour", "ري هذا اليوم") : t("Irrigation journalière", "الري اليومي")}</h5>${q0 ? `<p class="tjm${tj ? "" : " err"}" role="status">${esc(tj ? texteT(q0, AR) : q0.err[AR ? 1 : 0] + t(" Le tableau garde la moyenne du mois.", " يحتفظ الجدول بمتوسط الشهر."))}</p>` : ""}<table class="irr"><thead><tr>${L.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${st.map(([n, k], j) => {
    const w = o * k, q = e.r ? [(w + e.r) * 10] : [w * 10 / .9, w * 10 / .6];
    return `<tr><td><b>${n}</b>${e.j ? ` <span class="small">${e.j[j]} ${t("jours", "يوما")}</span>` : ""}</td><td>${nf(w)}</td>${q.map(v => `<td>${nf(Math.round(v), 0)}</td>`).join("")}</tr>`;
  }).join("")}</tbody></table><p class="small">${t("Quantités par jour, pour une parcelle entièrement cultivée.", "الكميات في اليوم، لحقل مزروع بالكامل.")}</p>${e.n && e.e ? `<p>${esc((AR && e.na) || e.n)}</p>` : ""}<h5>${t("Fréquence d'irrigation", "تواتر الري")}</h5>${freq(e, st, o)}`;
}
function bindEau() {
  $("pays").onchange = () => { eauPref("pays", $("pays").value); $("seaT").innerHTML = seaHtml(); const s = $("eauZ"), l = Q?.E?.z; if (s && l) { const a = l.find(x => x.id === s.value), n = l.find(x => (x.p || "MR") === pays()); if (n && (a?.p || "MR") !== pays()) { s.value = n.id; s.onchange(); } } };
  const d = $("diag").querySelector(".eau"); if (!d) return;
  $("eauZ").onchange = () => { const v = $("eauZ").value; eauPref("zone", v); const p = Q.E.z.find(x => x.id === v)?.p || "MR"; if (p !== pays()) { eauPref("pays", p); $("pays").value = p; $("seaT").innerHTML = seaHtml(); } eauTable(); }; $("eauM").onchange = eauTable;
  $("eauX").oninput = $("eauN").oninput = () => { tJour.x = $("eauX").value; tJour.n = $("eauN").value; eauTable(); };
  d.ontoggle = () => eauPref("ferme", d.open ? "0" : "1"); eauTable();
}
function openApp() {
  granted = true;
  $("gate").hidden = true; $("hask").hidden = true;
  document.body.classList.add("inapp");
  $("nav").hidden = false; $("navAdmin").hidden = !isAdmin;
  $("navObsT").textContent = isAdmin ? "Observations reçues" : "Mes observations";
  watchObs();
  show(state.view === "admin" && !isAdmin ? "crops" : state.view);
}
function show(v) {
  closeAboutSilently();
  if (v !== "admin" && !C.length) v = isAdmin ? "admin" : "crops";
  state.view = v;
  ["crops", "diag", "admin", "obs", "meth"].forEach(x => $(x).hidden = v !== x);
  $("navMeth").classList.toggle("on", v === "meth");
  $("navCrops").classList.toggle("on", v === "crops" || v === "diag"); $("navAdmin").classList.toggle("on", v === "admin"); $("navObs").classList.toggle("on", v === "obs");
  if (v === "crops") renderCrops(); if (v === "diag") renderDiag(); if (v === "admin") renderAdmin(); if (v === "obs") renderObs();
}

/* ---------- Cultures ---------- */
// Recherche sans tenir compte des accents ; en arabe, sans les voyelles ni les formes de alif, ta marbuta et alif maqsura.
const norm = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "").replace(/ة/g, "ه").replace(/ى/g, "ي");
function renderCrops() {
  const q = norm($("q").value.trim());
  const crops = C.filter(c => !q || norm(c.n + " " + (FRN.C[c.id] || "") + " " + (AR ? SYN_AR[c.id] || "" : "")).includes(q));
  // Recherche d'une maladie ou d'un ravageur par son nom ou son agent (ex. « Tuta », « mildiou », « Fusarium »).
  const fiches = q.length >= 3 ? Object.keys(D).filter(k => norm(D[k].n + " " + D[k].a + " " + (FRN.D[k] || "")).includes(q)).map(k => [k, C.filter(c => c.d.includes(k))]).filter(x => x[1].length).sort((a, b) => ORD(a[0]) - ORD(b[0])) : [];
  $("grid").innerHTML = crops.map(c => `<button class="crop" type="button" data-c="${esc(c.id)}">${svg(c.id, c.n)}<b>${esc(c.n)}</b><small>${c.d.length} fiches (maladies, ravageurs, troubles)</small></button>`).join("")
    + (fiches.length ? `<div class="hits"><h3>Fiches correspondantes (${fiches.length})</h3>${fiches.slice(0, 30).map(([k, cs]) => `<div class="hit"><div><b>${esc(D[k].n)}</b> <span class="pill ${D[k].t}">${TYPES[D[k].t]}</span><br><i class="small">${esc(D[k].a)}</i></div><div class="hitc">${cs.map(c => `<button type="button" class="btn ghost sm" data-c="${esc(c.id)}" data-k="${esc(k)}">${esc(c.n)}</button>`).join("")}</div></div>`).join("")}</div>` : "")
    || '<p class="empty">Aucune culture ni aucune fiche ne correspond.</p>';
}
$("grid").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; state.crop = b.dataset.c; state.sel = []; state.open = b.dataset.k || null; show("diag"); $("diag").scrollIntoView({ block: "start" }); });
$("q").addEventListener("input", renderCrops);

/* ---------- Diagnostic ---------- */
// Saison sahélienne du jour : rappelle les problèmes à surveiller en priorité.
// Pays choisi dans le bandeau (gardé sur l'appareil). À Madagascar, les saisons sont inversées.
const pays = () => PAYS[eauPref("pays")] ? eauPref("pays") : "MR";
function season() {
  const m = new Date().getMonth(), t = (a, b) => AR ? b : a;
  if (pays() === "MG") return m >= 10 || m <= 3 ? [t("Saison chaude et pluvieuse (novembre à avril)", "الموسم الحار والممطر (من نوفمبر إلى أبريل)"), t("mildiou sur les Hautes Terres, flétrissement bactérien, anthracnose, pyriculariose du riz, fonte des semis, chenilles.", "البياض الزغبي في المرتفعات، الذبول البكتيري، الأنثراكنوز، لفحة الأرز، موت البادرات، اليرقات.")]
    : m <= 7 ? [t("Saison fraîche et sèche (mai à août)", "الموسم البارد والجاف (من مايو إلى أغسطس)"), t("pourriture grise et sclérotiniose, oïdium, pucerons, teigne du chou, froid et gel sur les Hautes Terres.", "العفن الرمادي والسكليروتينيا، البياض الدقيقي، المن، عثة الكرنب، البرد والصقيع في المرتفعات.")]
    : [t("Saison chaude et sèche (septembre et octobre)", "الموسم الحار والجاف (سبتمبر وأكتوبر)"), t("acariens, thrips, aleurodes et viroses, mouches des fruits, manque d'eau.", "العناكب، التربس، الذبابة البيضاء والفيروسات، ذباب الثمار، نقص الماء.")];
  if (pays() === "SN" && m >= 2 && m <= 9) return m <= 4 ? [t("Saison chaude et sèche (mars à mai)", "الموسم الحار والجاف (من مارس إلى مايو)"), t("coulure des fleurs, aleurodes et viroses, acariens, thrips, nématodes, pourriture charbonneuse, salinité.", "تساقط الأزهار، الذبابة البيضاء والفيروسات، العناكب، التربس، النيماتودا، العفن الفحمي، الملوحة.")]
    : [t("Hivernage (juin à octobre ; plus tardif dans le Nord)", "موسم الأمطار (من يونيو إلى أكتوبر؛ يتأخر في الشمال)"), t("Sclerotium rolfsii, flétrissement bactérien, anthracnose, mouches des fruits, fonte des semis en pépinière, chenilles et criquets.", "Sclerotium rolfsii، الذبول البكتيري، الأنثراكنوز، ذباب الثمار، موت البادرات في المشتل، اليرقات والجراد.")];
  return m >= 10 || m <= 1 ? ["Saison fraîche (novembre à février)", "mildious, pourriture grise, sclérotiniose, oïdium, pucerons, teigne du chou."]
    : m <= 5 ? ["Saison chaude et sèche (mars à juin)", "coulure des fleurs, aleurodes et viroses, acariens, thrips, nématodes, pourriture charbonneuse, salinité."]
    : ["Hivernage (juillet à octobre)", "Sclerotium rolfsii, flétrissement bactérien, mouches des fruits, fonte des semis en pépinière, chenilles et criquets."];
}
// Adaptation d'un symptôme à la culture (champ m) : 0 = sans objet sur cette plante, sinon libellé et organe propres (pomme, gousses, racine…).
const adp = (s, id = state.crop) => C.find(c => c.id === id)?.m?.[s];
const lab = (s, id) => { const x = adp(s, id); return (x && ((AR && x.a) || x.n)) || S[s][1]; };
const org = s => adp(s)?.o || S[s][0];
// Un symptôme est toujours un dégât sur la plante : l'insecte, lui, est la cause (anciens symptômes « i » ignorés).
const symK = (k, id = state.crop) => D[k].s.filter(s => adp(s, id) !== 0 && S[s]?.[0] !== "i");
const seaHtml = () => { const s = season(); return `<b>${AR ? "الموسم الحالي:" : "Saison actuelle :"}</b> <span>${s[0]}</span> · <b>${AR ? "يجب مراقبته أولا:" : "À surveiller en priorité :"}</b> <span>${s[1]}</span>`; };
function renderDiag() {
  const c = C.find(x => x.id === state.crop); if (!c) return show("crops");
  const syms = [...new Set(c.d.flatMap(k => symK(k, c.id)))];
  const groups = Object.keys(ORG).map(o => [o, syms.filter(s => org(s) === o)]).filter(g => g[1].length);
  $("diag").innerHTML = `<p><button class="btn ghost" id="back" type="button">← Toutes les cultures</button></p>
  <div class="head">${svg(c.id, c.n)}<div><h2>${esc(c.n)}</h2><p class="small" style="margin:4px 0 0">Cochez les symptômes observés : les maladies les plus probables remontent en tête.</p></div></div>
  <div class="sea"><label for="pays"><b>${AR ? "البلد" : "Pays"}</b></label><select id="pays">${Object.entries(PAYS).map(([k, n]) => `<option value="${k}"${k === pays() ? " selected" : ""}>${n[AR ? 1 : 0]}</option>`).join("")}</select><p id="seaT">${seaHtml()}</p></div>
  ${eauHtml()}
  <div class="diag"><div class="panel"><h3>Symptômes observés</h3><p class="small" style="margin:0">${c.d.length} maladies, ravageurs et troubles répertoriés pour cette culture. Commencez par la répartition au champ : elle distingue souvent un trouble abiotique (carence, sel, froid, traitement) d'une maladie.</p>
  ${groups.map(([o, l]) => `<div class="org"><h4>${ORG[o]}</h4><div class="chips">${l.map(s => `<label class="chip"><input type="checkbox" id="s-${s}" value="${s}" ${state.sel.includes(s) ? "checked" : ""}><span>${symPh(s)?.f ? `<button type="button" class="sph" data-lb="s:${esc(s)}" aria-label="Voir une photo : ${esc(lab(s))}"><img src="img/sym/${esc(symPh(s).f)}.jpg" alt="" loading="lazy"></button>` : ""}${esc(lab(s))}</span></label>`).join("")}</div></div>`).join("")}
  <p style="margin-top:16px"><button class="btn ghost" id="reset" type="button">Effacer la sélection</button></p></div>
  <div class="res" id="res"></div></div>
  <div class="gobar" id="gobar" hidden><button class="btn" type="button" id="goRes"></button></div>
  <div class="panel photo">
    <h3>Joindre une photo de la maladie observée</h3>
    <p class="small" style="margin:4px 0 12px">Photographiez de près l'organe atteint, à la lumière du jour. La photo est envoyée à l'administrateur avec la culture, les symptômes cochés et le diagnostic proposé. Sa réponse apparaîtra dans « Mes observations ».</p>
    <div class="phrow">
      <div>
        <div class="phbtns">
          <button class="btn" id="phCam" type="button"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/></svg>Prendre une photo</button>
          <label class="btn ghost" for="phFile">Choisir dans la galerie</label>
        </div>
        <input type="file" id="phFile" accept="image/*" class="sr">
        <input type="file" id="phCap" accept="image/*" capture="environment" class="sr">
        <div class="drop" id="phBox"><span id="phLab">Aucune photo pour l'instant</span><img id="phPrev" alt="Aperçu de la photo" hidden></div>
      </div>
      <div>
        <label class="f" for="phCom" style="margin-top:0">Commentaire (facultatif)</label>
        <textarea id="phCom" maxlength="500" placeholder="Ex. : serre n° 3, apparu il y a une semaine, 20 % des plants touchés…"></textarea>
        <p style="margin-top:12px"><button class="btn" id="phSend" type="button" disabled>Envoyer la photo à l'expert</button></p>
        <p id="phMsg" class="small" role="status"></p>
      </div>
    </div>
  </div>
  <div id="cam" class="confirm" hidden><div class="camb" role="dialog" aria-modal="true" aria-label="Appareil photo">
    <video id="camV" playsinline autoplay muted></video>
    <p class="acts"><button class="btn red" id="camShot" type="button">Prendre la photo</button><button class="btn ghost" id="camSw" type="button">Changer de caméra</button><button class="btn ghost" id="camX" type="button">Annuler</button></p>
  </div></div>`;
  bindPhoto(c); bindEau();
  $("back").onclick = () => { show("crops"); window.scrollTo({ top: 0 }); };
  $("reset").onclick = () => { state.sel = []; renderDiag(); };
  $("goRes").onclick = () => $("res").scrollIntoView({ behavior: "smooth", block: "start" });
  resSeen = false; resObs?.disconnect();
  resObs = new IntersectionObserver(es => { resSeen = es.some(x => x.isIntersecting); goBar(); }); resObs.observe($("res"));
  $("diag").querySelector(".panel").addEventListener("change", e => {
    if (e.target.type !== "checkbox") return; const v = e.target.value;
    state.sel = e.target.checked ? [...state.sel, v] : state.sel.filter(x => x !== v); renderRes(c);
  });
  renderRes(c);
}
let resObs = null, resSeen = false;
// Sur téléphone, les résultats sont sous la liste des symptômes : un bouton fixe y mène.
function goBar() {
  const b = $("gobar"); if (!b) return; const n = state.sel.length;
  b.hidden = !n || resSeen;
  $("goRes").textContent = `Voir le diagnostic (${n} symptôme${n > 1 ? "s" : ""} coché${n > 1 ? "s" : ""})`;
}
// Symptômes qui départagent les fiches de tête : présents dans certaines, absents des autres.
function discrim(c, r) {
  const top = r.filter(x => x.p >= r[0].p * 0.7).slice(0, 4); if (top.length < 2) return [];
  const cnt = {};
  top.forEach(x => symK(x.k).forEach(s => { if (!state.sel.includes(s)) cnt[s] = (cnt[s] || 0) + 1; }));
  return Object.keys(cnt).filter(s => cnt[s] < top.length).sort((a, b) => Math.abs(cnt[a] - top.length / 2) - Math.abs(cnt[b] - top.length / 2) || org(a).localeCompare(org(b))).slice(0, 6);
}
function card(k, m, pct, first) {
  const d = D[k];
  return `<details class="dz${first ? " top1" : ""}" data-k="${esc(k)}"${first ? " open" : ""}><summary><b>${esc(d.n)}</b><span class="pill ${d.t}">${TYPES[d.t]}</span><i>${esc(d.a)}</i>${pct != null ? `<div class="bar"><div><span style="width:${pct}%"></span></div>${m} symptôme${m > 1 ? "s" : ""} concordant${m > 1 ? "s" : ""}</div>` : ""}</summary>
  <div class="body"><div class="gal" data-gal="${esc(k)}">${galHtml(k)}</div><h5>Symptômes caractéristiques</h5><ul>${symK(k).map(s => `<li class="${state.sel.includes(s) ? "hit" : ""}">${esc(lab(s))} <span class="small">(${ORG[org(s)].toLowerCase()})</span></li>`).join("")}</ul>
  ${causeHtml(k)}${d.v ? `<div class="verif"><h5>Vérifier au champ</h5><p>${esc(d.v)}</p></div>` : ""}<h5>${d.t === "P" ? "Causes" : "Conditions favorables"}</h5><p>${esc(d.c)}</p><h5>${d.t === "P" ? "Correction et prévention" : "Moyens de lutte"}</h5><p>${esc(d.l)}</p>${lutteHtml(k)}${d.x ? `<h5>Ne pas confondre avec</h5><p>${esc(d.x)}</p>` : ""}</div></details>`;
}
/* ---------- Galerie de photos de symptômes ---------- */
let galCache = {};
// Photo d'un symptôme pour la culture affichée : jamais celle d'une autre culture.
function symPh(s) { const m = S[s]?.[2]; return m && !m.f ? m[state.crop] || null : null; }
// Photos de référence d'une fiche : seulement celles de la culture affichée (c = "*" : photo de sol, sans plante).
const phOk = p => p && (p.c === state.crop || p.c === "*");
const refPh = (k, cause) => (D[k].ph || []).map((p, i) => phOk(p) && !!p.r === cause ? `<button type="button" class="gph" data-lb="r:${esc(k)}:${i}"><img src="img/sym/${esc(p.f)}.jpg" alt="${esc(D[k].n)} : photo de référence" loading="lazy"></button>` : "").filter(Boolean);
// Cause des dégâts : le ravageur (ou l'insecte qui transmet le virus), avec ses photos (p.r = 1), après les symptômes.
function causeHtml(k) {
  const d = D[k], ph = refPh(k, true); if (d.t !== "R" && !d.r && !ph.length) return "";
  return `<div class="cause"><h5>${d.t === "R" ? "Cause des dégâts : le ravageur" : "Insecte qui transmet la maladie"}</h5>${d.t === "R" ? `<p><b>${esc(d.n)}</b> <i class="small">${esc(d.a)}</i></p>` : ""}${d.r ? `<p>${esc(d.r)}</p>` : ""}${ph.length ? `<div class="gphs">${ph.join("")}</div>` : ""}</div>`;
}
function galHtml(k) {
  const ref = refPh(k, false);
  const val = (galCache[k] || []).filter(g => okPhoto(g.photo) && (!g.crop || g.crop === state.crop)).map(g => `<button type="button" class="gph val" data-lb="g:${esc(k)}:${esc(g.id)}"><img src="${g.photo}" alt="${esc(D[k].n)} : photo validée" loading="lazy"><span>Terrain</span></button>`);
  const all = [...ref, ...val];
  return all.length ? `<h5>${D[k].t === "R" ? "Photos des dégâts" : "Photos de symptômes"}</h5><div class="gphs">${all.join("")}</div>` : "";
}
async function loadGal(k) {
  if (galCache[k]) return;
  galCache[k] = [];
  try { const r = await getDocs(query(collection(db, "guide"), where("k", "==", k))); galCache[k] = r.docs.map(x => ({ id: x.id, ...x.data() })).sort((a, b) => (a.at || 0) - (b.at || 0)); } catch (e) { delete galCache[k]; return; }
  document.querySelectorAll(`[data-gal="${CSS.escape(k)}"]`).forEach(el => el.innerHTML = galHtml(k));
}
document.addEventListener("toggle", e => { const g = e.target.querySelector?.(":scope > .body > .gal"); if (e.target.open && g) loadGal(g.dataset.gal); }, true);
document.addEventListener("click", e => {
  const b = e.target.closest("[data-lb]"); if (!b) return;
  const [t, k, i] = b.dataset.lb.split(":");
  if (t === "s") {
    e.preventDefault(); e.stopPropagation();
    const p = symPh(k); if (!p?.f) return; const m = $("lb"); m.hidden = false;
    m.innerHTML = `<div class="zoomb"><img src="img/sym/${esc(p.f)}.jpg" alt="${esc(lab(k))}"><p><b>${esc(lab(k))}</b>${p.l ? `<br>${esc(p.l)}` : ""}<br><span class="small">Photo : <a href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.a)}</a>, ${esc(p.lic)}${/wikimedia\.org/.test(p.u || "") ? " (Wikimedia Commons)" : ""}</span></p><p class="acts" style="justify-content:center"><button class="btn" type="button" id="lbX">Fermer</button></p></div>`;
    $("lbX").onclick = () => { m.hidden = true; m.innerHTML = ""; }; $("lbX").focus();
    return;
  }
  const d = D[k]; if (!d) return;
  let img, cap;
  if (t === "r") { const p = d.ph[+i]; if (!phOk(p)) return; img = `img/sym/${esc(p.f)}.jpg`; cap = `${p.l ? esc(p.l) + "<br>" : ""}<span class="small">Photo : <a href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.a)}</a>, ${esc(p.lic)}${/wikimedia\.org/.test(p.u || "") ? " (Wikimedia Commons)" : ""}</span>`; }
  else { const g = (galCache[k] || []).find(x => x.id === i); if (!g || !okPhoto(g.photo)) return; img = g.photo; cap = `${g.legende ? esc(g.legende) + "<br>" : ""}<span class="small">Photo de terrain validée${g.cropName ? " · " + esc(g.cropName) : ""} · ${fmt(g.at)}</span>`; }
  const m = $("lb"); m.hidden = false;
  m.innerHTML = `<div class="zoomb"><img src="${img}" alt="${esc(d.n)}"><p><b>${esc(d.n)}</b> <i class="small">${esc(d.a)}</i><br>${cap}</p><p class="acts" style="justify-content:center">${t === "g" && isAdmin ? `<button class="btn ghost" type="button" id="lbDel">Retirer de la galerie</button>` : ""}<button class="btn" type="button" id="lbX">Fermer</button></p></div>`;
  $("lbX").onclick = () => { m.hidden = true; m.innerHTML = ""; };
  $("lbDel") && ($("lbDel").onclick = () => { m.hidden = true; ask("Retirer cette photo de la galerie ?", "Elle ne sera plus visible dans la fiche. L'observation d'origine n'est pas modifiée.", "Retirer", async () => { await deleteDoc(doc(db, "guide", i)); galCache[k] = (galCache[k] || []).filter(x => x.id !== i); document.querySelectorAll(`[data-gal="${CSS.escape(k)}"]`).forEach(el => el.innerHTML = galHtml(k)); }); });
});
$("lb").addEventListener("click", e => { if (e.target.id === "lb") { e.target.hidden = true; e.target.innerHTML = ""; } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("lb").hidden) { $("lb").hidden = true; $("lb").innerHTML = ""; } });

function rank(c, sel) {
  return c.d.map(k => { const s = symK(k, c.id), m = s.filter(x => sel.includes(x)).length; return { k, m, p: Math.round(200 * m / (sel.length + s.length)) }; }).filter(x => x.m).sort((a, b) => b.p - a.p || b.m - a.m);
}
// Fiches sans classement par symptômes : une section par groupe.
const sections = ks => parGroupe(ks).map(([g, l]) => `<section class="grp" data-g="${g}"><h4><span class="pill ${g}">${l.length}</span>${esc(GRP[g][0])}</h4>${l.map(k => card(k, 0, null, false)).join("")}</section>`).join("");
const filtres = ks => `<div class="gfs" role="group" aria-label="${AR ? "عرض مجموعة" : "Afficher un groupe"}">${[["", [AR ? "الكل" : "Tout", AR ? "الكل" : "Tout"], ks.length], ...parGroupe(ks).map(([g, l]) => [g, GRP[g], l.length])].map(([g, n, x]) => `<button type="button" class="gf ${g}" data-gf="${g}" aria-pressed="${g === (state.grp || "")}">${esc(n[1])} <b>${x}</b></button>`).join("")}</div>`;
function filtre(g) {
  state.grp = g;
  $("res").querySelectorAll("[data-gf]").forEach(b => b.setAttribute("aria-pressed", b.dataset.gf === g));
  $("res").querySelectorAll(":scope > .grp").forEach(x => x.hidden = !!g && x.dataset.g !== g);
}
function renderRes(c) {
  const sel = state.sel; let h;
  if (!sel.length) {
    h = `<h3>Fiches : ${esc(c.n.toLowerCase())}</h3><div class="empty" style="margin-bottom:14px">Aucun symptôme coché : voici toutes les fiches, rangées par groupe. Cochez les symptômes observés pour obtenir un diagnostic orienté.</div>` + filtres(c.d) + sections(c.d);
  } else {
    const r = rank(c, sel);
    const rest = c.d.filter(k => !r.some(x => x.k === k));
    const dx = r.length ? discrim(c, r) : [];
    h = `<h3>Diagnostic probable</h3>` + (dx.length ? `<div class="dx"><b>Pour départager les premières fiches, vérifiez :</b><div class="dxl">${dx.map(s => `<button type="button" class="btn ghost sm" data-add="${esc(s)}">+ ${esc(lab(s))}</button>`).join("")}</div><span class="small">Cochez seulement ce que vous observez réellement.</span></div>` : "") + (r.length ? r.map((x, i) => card(x.k, x.m, x.p, i === 0)).join("") : '<div class="empty">Aucune fiche de cette culture ne correspond à cette combinaison. Vérifiez les symptômes ou faites analyser un échantillon.</div>')
      + (rest.length ? `<details class="dz" style="margin-top:18px"><summary><b>Autres fiches de la culture (${rest.length})</b></summary><div class="body">${sections(rest)}</div></details>` : "");
  }
  $("res").innerHTML = h + '<div class="note">Orientation à confirmer : plusieurs problèmes peuvent coexister (maladie, ravageur, carence, stress) et se ressembler. Lisez la rubrique « Ne pas confondre avec » et, en cas de doute, envoyez un échantillon à un laboratoire de diagnostic.</div>';
  goBar();
  if (state.grpC !== c.id || state.open) state.grp = "";
  state.grpC = c.id; if (!sel.length) filtre(state.grp);
  if (state.open) {
    const d = $("res").querySelector(`details[data-k="${CSS.escape(state.open)}"]`); state.open = null;
    if (d) { let p = d.parentElement.closest("details"); if (p) p.open = true; d.open = true; d.dispatchEvent(new Event("toggle")); setTimeout(() => d.scrollIntoView({ block: "start" }), 50); }
  }
}
document.addEventListener("click", e => { const b = e.target.closest("[data-gf]"); if (b) filtre(b.dataset.gf); });
document.addEventListener("click", e => {
  const b = e.target.closest("[data-add]"); if (!b) return;
  const s = b.dataset.add, cb = document.getElementById("s-" + s); if (!cb || state.sel.includes(s)) return;
  cb.checked = true; state.sel = [...state.sel, s]; renderRes(C.find(x => x.id === state.crop));
});

/* ---------- Photos des observations ---------- */
let photoData = null;
function compress(file) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let side = 1280, q = 0.8, out = "";
      for (let i = 0; i < 8; i++) {
        const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        out = cv.toDataURL("image/jpeg", q);
        if (out.length < 700000) return ok(out);
        side *= 0.8; q = Math.max(0.5, q - 0.08);
      }
      ko(new Error("trop lourde"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("illisible")); };
    img.src = url;
  });
}
function bindPhoto(c) {
  photoData = null;
  const useImage = async f => {
    $("phMsg").textContent = ""; if (!f) return;
    $("phLab").textContent = "Préparation de la photo…"; $("phLab").hidden = false;
    try {
      photoData = await compress(f);
      $("phPrev").src = photoData; $("phPrev").hidden = false; $("phLab").hidden = true; $("phSend").disabled = false;
    } catch (err) { photoData = null; $("phPrev").hidden = true; $("phLab").textContent = "Aucune photo pour l'instant"; $("phSend").disabled = true; $("phMsg").textContent = "Cette image ne peut pas être lue. Essayez une photo au format JPEG ou PNG."; }
  };
  $("phFile").addEventListener("change", e => useImage(e.target.files[0]));
  $("phCap").addEventListener("change", e => useImage(e.target.files[0]));

  /* Appareil photo : sur téléphone, l'appareil photo natif ; sur ordinateur, la webcam en direct */
  let stream = null, facing = "environment";
  const stop = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; $("cam").hidden = true; };
  const start = async () => {
    stream?.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 } }, audio: false });
    $("camV").srcObject = stream; $("cam").hidden = false; $("camShot").focus();
  };
  $("phCam").onclick = async () => {
    const mobile = matchMedia("(pointer: coarse)").matches;
    if (mobile || !navigator.mediaDevices?.getUserMedia) return $("phCap").click();
    try { await start(); }
    catch (err) { stop(); $("phMsg").textContent = "Impossible d'ouvrir la caméra : autorisez l'accès à la caméra dans votre navigateur (icône à gauche de l'adresse), ou choisissez une photo dans la galerie."; }
  };
  $("camSw").onclick = async () => { facing = facing === "environment" ? "user" : "environment"; try { await start(); } catch (e) {} };
  $("camX").onclick = stop;
  $("camShot").onclick = () => {
    const v = $("camV"); if (!v.videoWidth) return;
    const cv = document.createElement("canvas"); cv.width = v.videoWidth; cv.height = v.videoHeight;
    cv.getContext("2d").drawImage(v, 0, 0);
    stop(); cv.toBlob(b => useImage(b), "image/jpeg", 0.92);
  };
  $("phSend").onclick = async () => {
    if (!photoData) return;
    const b = $("phSend"); b.disabled = true; $("phMsg").textContent = "Envoi en cours…";
    try {
      const ob = {
        uid: me.uid, email: me.email || "", nom: me.displayName || "", crop: c.id, cropName: FRN.C[c.id] || c.n,
        sel: [...state.sel], top: rank(c, state.sel).slice(0, 3).map(x => x.k),
        comment: $("phCom").value.trim(), photo: photoData, at: Date.now()
      };
      await addDoc(collection(db, "observations"), ob);
      toDrive(ob);
      photoData = null; $("phFile").value = ""; $("phCap").value = ""; $("phCom").value = ""; $("phPrev").hidden = true; $("phLab").textContent = "Aucune photo pour l'instant"; $("phLab").hidden = false;
      $("phMsg").innerHTML = 'Photo envoyée. Vous trouverez la réponse de l\'expert dans <button type="button" class="link" id="phGo">Mes observations</button>.';
      $("phGo").onclick = () => { show("obs"); window.scrollTo({ top: 0 }); };
    } catch (err) { b.disabled = false; $("phMsg").textContent = "L'envoi a échoué. " + msgErr(err); }
  };
}
/* Copie dans Google Drive (script Google de l'administrateur), sans bloquer l'envoi */
async function toDrive(ob) {
  if (!DRIVE_URL || !DRIVE_URL.startsWith("https://script.google.com/")) return;
  try {
    const idToken = await me.getIdToken();
    await fetch(DRIVE_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ idToken, photo: ob.photo, nom: ob.nom, culture: ob.cropName,
        symptomes: ob.sel.filter(s => S[s]).map(s => adp(s, ob.crop)?.n || FRN.S[s] || S[s][1]).join(" ; "),
        diagnostic: ob.top.filter(k => D[k]).map(k => FRN.D[k] || D[k].n).join(", "), commentaire: ob.comment }) });
  } catch (e) {}
}
function watchObs() {
  if (watchObs.on) return; watchObs.on = true;
  const q = isAdmin ? query(collection(db, "observations"), orderBy("at", "desc"), limit(100)) : query(collection(db, "observations"), where("uid", "==", me.uid));
  unsubs.push(onSnapshot(q, s => { obs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.at || 0) - (a.at || 0)); obsBadge(); if (state.view === "obs") renderObs(); }, () => {}));
  unsubs.push(() => { watchObs.on = false; obs = []; });
}
function obsBadge() {
  const n = isAdmin ? obs.filter(o => !o.avis).length : obs.filter(o => o.avis && !o.lu).length;
  $("obadge").textContent = n; $("obadge").hidden = !n;
}
const okPhoto = v => typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
// Lutte chimique d'une observation (administrateurs) : fiche proposée par le guide, modifiable après examen de la photo.
// Le choix reste dans cette page : rien n'est écrit dans l'observation, que son auteur peut lire.
const obsF = {};
const obsFiche = o => obsF[o.id] ?? ((o.top || []).find(k => D[k]) || "");
function obsLutte(o, c) {
  const k = obsFiche(o); if (!isAdmin || !Q || !D[k]) return "";
  const n = D[k].n, L = lutteHtml(k, c.id, null, esc((AR ? "المكافحة الكيميائية: " : "Lutte chimique : ") + n));
  return L || `<div class="prive"><h5>${esc(n)}</h5><p>${AR ? "لا توجد معالجة كيميائية لهذه المشكلة في الدليل." : "Pas de traitement chimique dans le guide pour ce problème."}</p><p>${esc(D[k].l)}</p></div>`;
}
function obsLutteBloc(o, c) {
  if (!isAdmin || !c) return "";
  const t = (f, a) => AR ? a : f, k = obsFiche(o), top = (o.top || []).filter(x => D[x]), rest = c.d.filter(x => D[x] && !top.includes(x)), id = esc(o.id);
  const opt = x => `<option value="${esc(x)}"${x === k ? " selected" : ""}>${esc(D[x].n)}</option>`;
  return `<details class="obl"${o.avis ? "" : " open"}><summary>${t("Lutte chimique (administrateurs)", "المكافحة الكيميائية (المسؤولون)")}</summary>` + (Q
    ? `<label class="f" for="ol-${id}">${t("Maladie ou ravageur", "المرض أو الآفة")}</label><select id="ol-${id}" data-ol="${id}">${k ? "" : `<option value="">${t("Choisir…", "اختر…")}</option>`}${top.length ? `<optgroup label="${t("Proposé par le guide", "اقتراح الدليل")}">${top.map(opt).join("")}</optgroup>` : ""}${parGroupe(rest).map(([g, l]) => `<optgroup label="${esc(GRP[g][0])}">${l.map(opt).join("")}</optgroup>`).join("")}</select>
      <p class="small">${top.length ? t("Vérifiez d'abord la photo : changez le choix si le guide s'est trompé.", "تحقق أولا من الصورة: غير الاختيار إذا أخطأ الدليل.") : t("Aucun symptôme coché : choisissez d'après la photo.", "لم يحدد أي عرض: اختر حسب الصورة.")} ${t("L'utilisateur ne voit pas cette partie.", "لا يرى المستخدم هذا الجزء.")}</p><div id="olr-${id}" aria-live="polite">${obsLutte(o, c)}</div>`
    : `<p class="small">${qErr ? t("Partie non accessible : vérifiez votre connexion et les règles Firestore, puis rechargez la page.", "هذا الجزء غير متاح: تحقق من الاتصال وقواعد Firestore ثم أعد تحميل الصفحة.") : t("Importez contenu-guide.json dans le tableau de bord pour afficher cette partie.", "استورد contenu-guide.json في لوحة التحكم لعرض هذا الجزء.")}</p>`) + `</details>`;
}
function renderObs() {
  const box = $("obs");
  const head = isAdmin
    ? `<div class="top"><div><h2>Observations reçues</h2><p class="small" style="margin:6px 0 0">Photos envoyées par les utilisateurs depuis le diagnostic. Donnez votre avis : l'utilisateur le verra dans « Mes observations ».</p></div></div>`
    : `<div class="top"><div><h2>Mes observations</h2><p class="small" style="margin:6px 0 0">Les photos que vous avez envoyées et l'avis de l'expert. Pour en envoyer une nouvelle, choisissez une culture puis utilisez « Joindre une photo » sous le diagnostic.</p></div></div>`;
  const cards = obs.map(o => {
    const c = C.find(x => x.id === o.crop);
    const sym = (o.sel || []).filter(s => S[s]).map(s => esc(lab(s, o.crop))).join(" · ");
    const top = (o.top || []).filter(k => D[k]).map(k => esc(D[k].n)).join(", ");
    return `<article class="ob">
      ${okPhoto(o.photo) ? `<button type="button" class="obimg" data-zoom="${esc(o.id)}" aria-label="Agrandir la photo"><img src="${o.photo}" alt="Photo envoyée : ${esc(o.cropName)}"></button>` : ""}
      <div class="obb">
        <p class="obh"><b>${esc((c && c.n) || o.cropName || "")}</b><span class="small">${fmtH(o.at)}</span></p>
        ${isAdmin ? `<p class="small">${esc(o.nom || reqs.find(r => r.id === o.uid)?.nom || "Sans nom")} · ${esc(o.email)}</p>` : ""}
        ${sym ? `<p><span class="lbl">Symptômes cochés</span>${sym}</p>` : ""}
        ${top ? `<p><span class="lbl">Diagnostic proposé par le guide</span>${top}</p>` : ""}
        ${o.comment ? `<p><span class="lbl">Commentaire</span>${esc(o.comment)}</p>` : ""}
        ${o.avis ? `<div class="avis"><span class="lbl">Avis de l'expert · ${fmt(o.avisAt)}</span>${esc(o.avis)}</div>` : `<p><span class="st wait">En attente de l'avis de l'expert</span></p>`}
        ${isAdmin ? `<label class="f" for="av-${esc(o.id)}">${o.avis ? "Modifier l'avis" : "Votre avis"}</label><textarea id="av-${esc(o.id)}" maxlength="1500" placeholder="Ex. : symptômes typiques de mildiou. Traitez rapidement et aérez la serre.">${esc(o.avis || "")}</textarea>` : ""}
        ${isAdmin && okPhoto(o.photo) && c ? `<details class="addg"><summary>Ajouter cette photo à la galerie</summary><label class="f" for="gk-${esc(o.id)}">Fiche concernée</label><select id="gk-${esc(o.id)}">${c.d.filter(k => D[k]).map(k => `<option value="${esc(k)}"${(o.top || [])[0] === k ? " selected" : ""}>${esc(D[k].n)}</option>`).join("")}</select><label class="f" for="gl-${esc(o.id)}">Légende (facultatif)</label><input id="gl-${esc(o.id)}" maxlength="200" placeholder="Ex. : taches typiques sur feuille, serre, mars"><p style="margin-top:8px"><button class="btn ghost" type="button" data-addg="${esc(o.id)}">Ajouter à la galerie</button> <span class="small" id="gm-${esc(o.id)}" role="status"></span></p></details>` : ""}
        <p class="acts" style="margin-top:10px">${isAdmin ? `<button class="btn" type="button" data-avis="${esc(o.id)}">${o.avis ? "Mettre à jour l'avis" : "Envoyer l'avis"}</button>` : ""}<button class="btn ghost" type="button" data-del="${esc(o.id)}">Supprimer</button></p>
        ${obsLutteBloc(o, c)}
      </div></article>`;
  }).join("");
  box.innerHTML = head + (obs.length ? `<div class="obs">${cards}</div>` : `<div class="empty">${isAdmin ? "Aucune photo reçue pour le moment." : "Vous n'avez encore envoyé aucune photo."}</div>`)
    + `<div id="zoom" class="confirm" hidden></div>`;
  if (!isAdmin) obs.filter(o => o.avis && !o.lu).forEach(o => setDoc(doc(db, "observations", o.id), { lu: true }, { merge: true }).catch(() => {}));
}
$("obs").addEventListener("change", e => {
  const s = e.target.closest("[data-ol]"), o = s && obs.find(x => x.id === s.dataset.ol), c = o && C.find(x => x.id === o.crop); if (!c || !isAdmin) return;
  obsF[o.id] = s.value; $("olr-" + o.id).innerHTML = obsLutte(o, c);
});
$("obs").addEventListener("click", async e => {
  const z = e.target.closest("[data-zoom]"), a = e.target.closest("[data-avis]"), d = e.target.closest("[data-del]"), g = e.target.closest("[data-addg]");
  if (g && isAdmin) {
    const o = obs.find(x => x.id === g.dataset.addg); if (!o || !okPhoto(o.photo)) return;
    const k = $("gk-" + o.id).value, msg = $("gm-" + o.id); g.disabled = true; msg.textContent = "Ajout…";
    try {
      const data = { k, photo: o.photo, crop: o.crop || "", cropName: o.cropName || "", legende: $("gl-" + o.id).value.trim().slice(0, 200), at: Date.now(), obs: o.id };
      const r = await addDoc(collection(db, "guide"), data);
      if (galCache[k]) galCache[k].push({ id: r.id, ...data });
      msg.textContent = `Ajoutée à la fiche « ${D[k]?.n || k} ».`;
    } catch (err) { msg.textContent = msgErr(err); }
    g.disabled = false;
  }
  if (z) { const o = obs.find(x => x.id === z.dataset.zoom); if (!o || !okPhoto(o.photo)) return; const m = $("zoom"); m.hidden = false; m.innerHTML = `<div class="zoomb"><img src="${o.photo}" alt="Photo agrandie"><p><button class="btn" type="button" id="zClose">Fermer</button></p></div>`; $("zClose").focus(); $("zClose").onclick = () => m.hidden = true; m.onclick = ev => { if (ev.target === m) m.hidden = true; }; return; }
  if (a) {
    const id = a.dataset.avis, t = $("av-" + id).value.trim(); if (!t) return $("av-" + id).focus();
    a.disabled = true;
    try { await setDoc(doc(db, "observations", id), { avis: t, avisAt: Date.now(), lu: false }, { merge: true }); } catch (err) { a.disabled = false; a.textContent = "Échec, réessayer"; }
  }
  if (d) ask("Supprimer cette observation ?", "La photo et l'avis seront définitivement effacés.", "Supprimer", () => deleteDoc(doc(db, "observations", d.dataset.del)));
});
$("navObs").onclick = () => { show("obs"); window.scrollTo({ top: 0 }); };
$("navMeth").onclick = () => { show("meth"); window.scrollTo({ top: 0 }); };

/* ---------- Administration ---------- */
// Outils réservés aux administrateurs : parcelles enregistrées dans "prive/parcelles", que les règles Firestore protègent.
function outils() {
  if (!isAdmin) return fermeOutils();
  initOutils({ esc, AR, TYPES, C: () => C, D: () => D, Q: () => Q, lutte: lutteHtml,
    lire: async () => { const s = await getDoc(doc(db, "prive", "parcelles")); return s.exists() ? s.data().l : {}; },
    ecrire: (id, v) => setDoc(doc(db, "prive", "parcelles"), { l: { [id]: v } }, { mergeFields: ["l." + id] }),
    confirme: txt => new Promise(ok => { ask(AR ? "حذف الحقل" : "Supprimer la parcelle", esc(txt), AR ? "حذف" : "Supprimer", async () => ok(true)); $("cNo").addEventListener("click", () => ok(false)); }) });
}
async function renderWarn() {
  outils();
  let h = "";
  if (!C.length) h = `<div class="warn"><b>Le contenu du guide n'est pas encore installé.</b><p style="margin:6px 0 10px">Choisissez le fichier de contenu (contenu-guide.json) qui vous a été fourni : il sera enregistré dans la base protégée.</p><label class="btn" for="impF">Choisir le fichier…</label><input type="file" id="impF" accept=".json,application/json" class="sr"> <span id="imsg" class="small" role="status"></span></div>`;
  else {
    let seedOnline = false;
    try { const r = await fetch("seed.js", { method: "HEAD", cache: "no-store" }); seedOnline = r.ok; } catch (e) {}
    if (seedOnline) h = `<div class="warn"><b>Dernière étape de sécurité :</b> le contenu est installé. Supprimez maintenant le fichier <code>seed.js</code> de votre site : tant qu'il est en ligne, n'importe qui peut lire le contenu sans autorisation.</div>`;
    h += `<details class="upd"><summary>Mettre à jour le contenu du guide</summary><p class="small">Choisissez le fichier de contenu (.json) qui vous a été fourni. Il remplace le contenu actuel (${Object.keys(D).length} fiches, ${Object.keys(S).length} symptômes).</p><label class="btn ghost" for="impF">Choisir le fichier…</label><input type="file" id="impF" accept=".json,application/json" class="sr"> <span id="imsg" class="small" role="status"></span></details>`;
  }
  if (C.length && qErr) h += `<div class="warn">La partie « Lutte chimique » n'est pas accessible : publiez les nouvelles règles Firestore, puis rechargez la page.</div>`;
  $("awarn").innerHTML = h;
  $("impF") && ($("impF").onchange = async e => {
    const f = e.target.files[0]; if (!f) return; $("imsg").textContent = "Mise à jour…";
    try {
      const n = JSON.parse(await f.text());
      const ok = n && n.S && n.D && Array.isArray(n.C) && n.C.every(c => c.id && c.n && Array.isArray(c.d) && c.d.every(k => n.D[k])) && Object.values(n.D).every(d => d.n && Array.isArray(d.s) && d.s.every(x => n.S[x]));
      if (!ok) throw new Error("format");
      const nested = v => Array.isArray(v) ? v.some(x => Array.isArray(x) || nested(x)) : v && typeof v === "object" ? Object.values(v).some(nested) : false;
      if (Array.isArray(n.C) && [n.S, n.D].some(o => Object.values(o).some(x => Array.isArray(x) ? x.some(Array.isArray) : nested(x)))) throw new Error("format");
      await setDoc(doc(db, "guide", "contenu"), n.A ? { S: n.S, D: n.D, C: n.C, A: n.A } : { S: n.S, D: n.D, C: n.C });
      let pErr = "";
      if (n.Q) try { await setDoc(doc(db, "prive", "lutte"), n.Q); } catch (e) { pErr = " La partie « Lutte chimique » n'a pas été enregistrée : publiez d'abord les nouvelles règles Firestore, puis réimportez ce fichier."; }
      await loadContent(); renderCrops(); await renderWarn(); $("imsg").textContent = `Contenu mis à jour : ${Object.keys(D).length} fiches, ${Object.keys(S).length} symptômes.` + pErr;
    } catch (err) { $("imsg").textContent = err?.code ? msgErr(err) : "Fichier invalide : ce n'est pas un fichier de contenu du guide."; }
    e.target.value = "";
  });
  $("install") && ($("install").onclick = async () => {
    const b = $("install"); b.disabled = true; $("imsg").textContent = "Installation…";
    try {
      const { CONTENU } = await import("./seed.js");
      await setDoc(doc(db, "guide", "contenu"), { S: CONTENU.S, D: CONTENU.D, C: CONTENU.C, A: CONTENU.A });
      await loadContent(); $("imsg").textContent = ""; renderWarn(); renderCrops();
    } catch (e) { b.disabled = false; $("imsg").textContent = e?.code ? msgErr(e) : "Fichier seed.js introuvable : remettez-le sur le site le temps de l'installation."; }
  });
}
const ST = id => acces[id]?.statut === "accepte" ? "accepte" : acces[id]?.statut === "refuse" ? "refuse" : "attente";
const LAB = { toutes: "Toutes", attente: "En attente", accepte: "Acceptées", refuse: "Refusées" };
const ONE = { attente: "En attente", accepte: "Accès accordé", refuse: "Refusé" };
const GR = id => ST(id) === "accepte" && ["A", "M"].includes(acces[id]?.groupe) ? acces[id].groupe : "";
const PARTS = ["A", "M"];
const fmt = t => t ? new Date(t).toLocaleDateString(AR ? "ar-MA" : "fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
const fmtH = t => t ? new Date(t).toLocaleString(AR ? "ar-MA" : "fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
function filtered() {
  const q = ($("aq").value || "").trim().toLowerCase();
  return reqs.filter(r => (state.tab === "toutes" || ST(r.id) === state.tab) && (state.part === "toutes" || GR(r.id) === state.part) && (!q || [r.nom, r.email, r.org, r.motif].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
}
function renderAdmin() {
  const n = { toutes: reqs.length, attente: 0, accepte: 0, refuse: 0 }; reqs.forEach(r => n[ST(r.id)]++);
  $("badge").textContent = n.attente; $("badge").hidden = !n.attente;
  if (state.view !== "admin") return;
  const cls = { toutes: "", attente: "w", accepte: "a", refuse: "r" };
  $("kpis").innerHTML = Object.keys(LAB).map(k => `<button type="button" class="kpi ${cls[k]}${state.tab === k ? " on" : ""}" data-t="${k}"><span>${k === "toutes" ? "Demandes reçues" : LAB[k]}</span><b>${n[k]}</b></button>`).join("");
  $("atabs").innerHTML = Object.keys(LAB).map(k => `<button type="button" data-t="${k}" class="${state.tab === k ? "on" : ""}">${LAB[k]} (${n[k]})</button>`).join("");
  const np = { A: 0, M: 0 }; reqs.forEach(r => { const g = GR(r.id); if (g) np[g]++; });
  $("parts").innerHTML = `<h3>Classement des personnes acceptées</h3><div class="pgrid">${PARTS.map(g => `<button type="button" class="kpi part${state.part === g ? " on" : ""}" data-p="${g}"><span>Partie ${g}</span><b>${np[g]}</b></button>`).join("")}<button type="button" class="kpi part${state.part === "toutes" ? " on" : ""}" data-p="toutes"><span>Les deux parties</span><b>${np.A + np.M}</b></button></div>`;
  const list = filtered();
  const pend = list.filter(r => ST(r.id) === "attente").length;
  $("bulk").innerHTML = pend > 1 ? PARTS.map(g => `<button class="btn${g === "M" ? " ghost" : ""}" type="button" data-all="${g}">Accepter les ${pend} demandes en attente dans la partie ${g}</button>`).join(" ") : "";
  const sec = r => { const s = ST(r.id), g = GR(r.id); return s === "accepte" ? (g ? "p" + g : "p0") : s; };
  const SEC = [["attente", "Demandes en attente"], ["pA", "Partie A"], ["pM", "Partie M"], ["p0", "Acceptées, sans partie : choisissez A ou M"], ["refuse", "Refusées"]];
  const row = r => {
    const s = ST(r.id), d = acces[r.id], g = GR(r.id);
    const acts = s === "accepte"
      ? (g ? `<button class="btn ghost" data-a="move" data-g="${g === "A" ? "M" : "A"}" data-id="${esc(r.id)}" type="button">Passer en partie ${g === "A" ? "M" : "A"}</button>` : PARTS.map(p => `<button class="btn" data-a="move" data-g="${p}" data-id="${esc(r.id)}" type="button">Mettre en partie ${p}</button>`).join(""))
      : PARTS.map(p => `<button class="btn" data-a="accepte" data-g="${p}" data-id="${esc(r.id)}" type="button">Accepter en partie ${p}</button>`).join("");
    return `<tr><td><b>${esc(r.nom || "Sans nom")}</b><br><span class="small">${esc(r.email)}</span></td><td>${esc(r.org)}</td><td class="motif">${esc(r.motif)}</td><td>${fmt(r.at)}</td>
    <td><span class="st ${s === "attente" ? "wait" : s === "accepte" ? "ok" : "no"}">${ONE[s]}</span>${d?.at ? `<br><span class="small">le ${fmt(d.at)}</span>` : ""}</td>
    <td>${g ? `<span class="pg">${g}</span>` : ""}</td>
    <td>${s === "accepte" ? (r.vu ? fmtH(r.vu) : '<span class="small">Jamais</span>') : ""}</td>
    <td><div class="acts">${acts}${s !== "refuse" ? `<button class="btn red" data-a="refuse" data-id="${esc(r.id)}" type="button">${s === "accepte" ? "Révoquer" : "Refuser"}</button>` : ""}<button class="btn ghost" data-a="suppr" data-id="${esc(r.id)}" type="button">Supprimer</button></div></td></tr>`;
  };
  const head = `<thead><tr><th>Utilisateur</th><th>Établissement</th><th>Motif</th><th>Demande</th><th>Statut</th><th>Partie</th><th>Dernière visite</th><th>Actions</th></tr></thead>`;
  const groups = SEC.map(([k, t]) => [t, list.filter(r => sec(r) === k)]).filter(([, l]) => l.length);
  $("alist").innerHTML = list.length ? groups.map(([t, l]) => `<h3 class="asec">${t} <span class="small">(${l.length})</span></h3><div class="scroll"><table class="stack">${head}<tbody>${l.map(row).join("")}</tbody></table></div>`).join("")
    : `<div class="empty">${reqs.length ? "Aucune demande ne correspond." : "Aucune demande reçue pour le moment. Partagez l'adresse du site : les demandes apparaîtront ici."}</div>`;
  labelCells();
}
function labelCells() {
  $("alist").querySelectorAll("table").forEach(t => {
    const h = [...t.rows[0].cells].map(c => c.textContent);
    [...t.tBodies[0].rows].forEach(r => [...r.cells].forEach((c, i) => c.dataset.l = h[i]));
  });
}
function ask(title, text, label, fn) {
  const c = $("confirm"); c.hidden = false;
  c.innerHTML = `<div role="dialog" aria-modal="true"><h3>${title}</h3><p>${text}</p><p style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn red" type="button" id="cOk">${label}</button><button class="btn ghost" type="button" id="cNo">Annuler</button></p><p id="cErr" class="err" hidden></p></div>`;
  $("cNo").onclick = () => c.hidden = true; $("cOk").focus();
  $("cOk").onclick = async () => { $("cOk").disabled = true; try { await fn(); c.hidden = true; } catch (e) { $("cErr").textContent = msgErr(e); $("cErr").hidden = false; $("cOk").disabled = false; } };
}
const decide = (id, statut, groupe) => setDoc(doc(db, "acces", id), statut === "accepte" ? { statut, groupe, at: Date.now() } : { statut, at: Date.now() });
$("kpis").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) { state.tab = b.dataset.t; renderAdmin(); } });
$("atabs").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) { state.tab = b.dataset.t; renderAdmin(); } });
$("aq").addEventListener("input", renderAdmin);
$("parts").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (!b) return; state.part = b.dataset.p; if (state.part !== "toutes") state.tab = "accepte"; renderAdmin(); });
$("bulk").addEventListener("click", e => {
  const g = e.target.closest("[data-all]")?.dataset.all; if (!g) return;
  const ids = filtered().filter(r => ST(r.id) === "attente").map(r => r.id);
  ask(`Tout accepter dans la partie ${g} ?`, `${ids.length} personnes recevront l'accès au guide et seront classées dans la partie ${g}.`, "Accepter tout", () => Promise.all(ids.map(id => decide(id, "accepte", g))));
});
$("alist").addEventListener("click", async e => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  const id = b.dataset.id, r = reqs.find(x => x.id === id), who = esc(r?.nom || r?.email || "cette personne");
  if (b.dataset.a === "suppr") return ask("Supprimer la demande ?", `La demande de ${who} sera effacée et son accès retiré. Elle pourra envoyer une nouvelle demande.`, "Supprimer", async () => { await deleteDoc(doc(db, "acces", id)); await deleteDoc(doc(db, "demandes", id)); });
  if (b.dataset.a === "refuse" && ST(id) === "accepte") return ask("Révoquer l'accès ?", `${who} ne pourra plus consulter le guide.`, "Révoquer", () => decide(id, "refuse"));
  b.disabled = true;
  const st = b.dataset.a === "move" ? "accepte" : b.dataset.a, g = b.dataset.g || null;
  try { await (b.dataset.a === "move" ? setDoc(doc(db, "acces", id), { groupe: g }, { merge: true }) : decide(id, st, g)); } catch (err) { b.disabled = false; b.textContent = "Échec, réessayer"; }
});
$("csv").onclick = () => {
  const rows = [["Nom", "E-mail", "Établissement", "Motif", "Date de demande", "Statut", "Partie", "Décision le", "Dernière visite"], ...filtered().map(r => [r.nom, r.email, r.org, r.motif, fmt(r.at), ONE[ST(r.id)], GR(r.id), fmt(acces[r.id]?.at), fmtH(r.vu)])];
  const csv = "\ufeff" + rows.map(l => l.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "demandes-acces.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$("navCrops").onclick = () => show(state.crop && state.view === "admin" ? "diag" : "crops");
$("navAdmin").onclick = () => show("admin");
$("navOut").onclick = () => signOut(auth);
/* ---------- Présentation ---------- */
let aboutSaved = [];
function closeAboutSilently() { $("about").hidden = true; $("navAbout").classList.remove("on"); aboutSaved = []; }
function openAbout() {
  if (!$("about").hidden) return;
  aboutSaved = ["gate", "crops", "diag", "admin", "obs", "meth"].filter(id => !$(id).hidden);
  aboutSaved.forEach(id => $(id).hidden = true);
  $("about").hidden = false; $("aboutBack").hidden = false; $("navAbout").classList.add("on");
  ["navCrops", "navAdmin", "navObs", "navMeth"].forEach(id => $(id).classList.remove("on"));
  $("aboutCta").textContent = granted || isAdmin ? "Commencer le diagnostic" : "Demander une autorisation d'accès";
  $("aboutLogin").hidden = !!me;
  window.scrollTo({ top: 0 });
}
/* Page d'accueil des visiteurs : la présentation, puis le guide après demande ou connexion */
function landing() {
  hideApp(); closeAboutSilently();
  $("gate").hidden = true; $("hask").hidden = false;
  $("about").hidden = false; $("aboutBack").hidden = true; $("aboutLogin").hidden = false;
  $("aboutCta").textContent = "Demander une autorisation d'accès";
  window.scrollTo({ top: 0 });
}
function closeAbout() {
  const back = aboutSaved; $("about").hidden = true; $("navAbout").classList.remove("on"); aboutSaved = [];
  back.forEach(id => $(id).hidden = false);
  $("navCrops").classList.toggle("on", back.includes("crops") || back.includes("diag"));
  $("navAdmin").classList.toggle("on", back.includes("admin")); $("navObs").classList.toggle("on", back.includes("obs")); $("navMeth").classList.toggle("on", back.includes("meth"));
  window.scrollTo({ top: 0 });
}
const toLogin = () => { state.authTab = "connexion"; showWelcome(); $("email")?.focus(); };
$("headLogin").onclick = toLogin;
$("aboutLogin").onclick = toLogin;
$("navAbout").onclick = () => $("about").hidden ? openAbout() : closeAbout();
$("aboutBack").onclick = closeAbout;
$("aboutCta").onclick = () => {
  if (granted || isAdmin) return show("crops");
  if (me) return closeAbout();
  state.authTab = "demande"; showWelcome(); $("nom")?.focus();
};

$("headAsk").onclick = () => { state.authTab = "demande"; showWelcome(); $("nom")?.focus(); $("gate").scrollIntoView({ behavior: "smooth", block: "center" }); };

async function startAdmin() {
  try { await loadContent(); } catch (e) {}
  state.view = "admin";
  openApp(); renderWarn();
  unsubs.push(onSnapshot(collection(db, "demandes"), s => { reqs = s.docs.map(d => ({ id: d.id, ...d.data() })); renderAdmin(); }));
  unsubs.push(onSnapshot(collection(db, "acces"), s => { acces = {}; s.docs.forEach(d => acces[d.id] = d.data()); renderAdmin(); }));
  unsubs.push(onSnapshot(collection(db, "admins"), s => { admins = s.docs.map(d => ({ email: d.id, ...d.data() })).sort((a, b) => (a.at || 0) - (b.at || 0)); renderAdmins(); }, () => {}));
}

/* ---------- Administrateurs supplémentaires ---------- */
function renderAdmins() {
  const box = $("admins"); if (!box) return;
  const list = [`<li><b>${esc(ADMIN_EMAIL)}</b> <span class="st ok">Administrateur principal</span></li>`]
    .concat(admins.map(a => `<li><b>${esc(a.email)}</b>${a.at ? ` <span class="small">ajouté le ${fmt(a.at)}</span>` : ""}${isOwner ? ` <button class="btn ghost" type="button" data-rmadm="${esc(a.email)}">Retirer</button>` : ""}</li>`));
  box.innerHTML = `<details class="dz adm"${renderAdmins.open ? " open" : ""}><summary><b>Administrateurs (${admins.length + 1})</b></summary><div class="body">
    <ul class="admlist">${list.join("")}</ul>
    ${isOwner ? `<form id="admf" class="admf"><label class="f" for="admMail">Ajouter un administrateur</label>
      <div class="admrow"><input type="email" id="admMail" placeholder="adresse@exemple.com" required autocomplete="off"><button class="btn" id="admAdd">Ajouter</button></div>
      <p class="small">Cette personne aura les mêmes droits que vous (accepter, refuser, observations), sauf la gestion des administrateurs. Elle crée son compte avec cette adresse via « Demander l'accès », confirme son e-mail, et arrive directement sur le tableau de bord.</p>
      <p id="admErr" class="err" hidden></p></form>` : `<p class="small">Seul l'administrateur principal peut ajouter ou retirer des administrateurs.</p>`}
  </div></details>`;
  box.querySelector("details").addEventListener("toggle", e => renderAdmins.open = e.target.open);
  if (!isOwner) return;
  $("admf").addEventListener("submit", async e => {
    e.preventDefault(); const v = $("admMail").value.trim().toLowerCase(), err = $("admErr"); err.hidden = true;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = "Adresse e-mail invalide."; err.hidden = false; return; }
    if (v === ADMIN_EMAIL.toLowerCase() || admins.some(a => a.email === v)) { err.textContent = "Cette adresse est déjà administrateur."; err.hidden = false; return; }
    $("admAdd").disabled = true;
    try { await setDoc(doc(db, "admins", v), { at: Date.now() }); } catch (e2) { err.textContent = msgErr(e2); err.hidden = false; $("admAdd").disabled = false; }
  });
}
$("admins")?.addEventListener("click", e => {
  const b = e.target.closest("[data-rmadm]"); if (!b) return;
  const m = b.dataset.rmadm;
  ask("Retirer cet administrateur ?", `${esc(m)} n'aura plus accès au tableau de bord.`, "Retirer", () => deleteDoc(doc(db, "admins", m)));
});

/* ---------- Démarrage ---------- */
if (!configured) {
  gate(lock + `<h2>Configuration à terminer</h2><p>Renseignez la configuration Firebase et l'e-mail administrateur dans <code>config.js</code> (voir le fichier LISEZMOI.md).</p>`);
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app); auth.languageCode = AR ? "ar" : "fr"; db = getFirestore(app);
  onAuthStateChanged(auth, async u => {
    unsubs.forEach(f => f()); unsubs = []; fermeOutils(); me = u; isAdmin = false; isOwner = false; admins = []; granted = false; S = {}; D = {}; C = []; Q = null; reqs = []; acces = {}; galCache = {};
    if (!u) { state.view = "crops"; return landing(); }
    gate("<p>Vérification de votre accès…</p>");
    const em = (u.email || "").toLowerCase();
    isOwner = em === ADMIN_EMAIL.toLowerCase();
    let extra = false;
    if (!isOwner) { try { extra = (await getDoc(doc(db, "admins", em))).exists(); } catch (e) {} }
    if (isOwner || extra) {
      isAdmin = true;
      if (!u.emailVerified) { sendVerifOnce(u); return showVerify(); }
      return startAdmin();
    }
    if (pending) { const p = pending; pending = null; try { await saveRequest(p); } catch (e) {} }
    let a, r, aL = false, rL = false;
    const upd = async () => {
      if (!aL || !rL) return;
      if (a?.statut === "accepte") {
        if (granted) return;
        try { if (await loadContent()) { setDoc(doc(db, "demandes", u.uid), { vu: Date.now() }, { merge: true }).catch(() => {}); return openApp(); } } catch (e) {}
        return gate(lock + `<h2>Accès accordé</h2><p>Le contenu du guide n'est pas encore disponible. Réessayez un peu plus tard.</p><p><button class="btn ghost" type="button" id="lo">Se déconnecter</button></p>`), ($("lo").onclick = () => signOut(auth));
      }
      granted = false; S = {}; D = {}; C = [];
      if (a?.statut === "refuse") showRefused(); else if (r) showWaiting(); else if (!$("rf")) showRequestForm();
    };
    unsubs.push(onSnapshot(doc(db, "acces", u.uid), s => { a = s.exists() ? s.data() : null; aL = true; upd(); }, () => { aL = true; a = null; upd(); }));
    unsubs.push(onSnapshot(doc(db, "demandes", u.uid), s => { r = s.exists() ? s.data() : null; rL = true; upd(); }, () => { rL = true; r = null; upd(); }));
  });
}

// Planches larges (échelles, comparaisons) : affichées en entier, sur toute la largeur
document.addEventListener("load", e => {
  const i = e.target;
  if (i.tagName === "IMG" && i.parentElement?.classList.contains("gph") && i.naturalWidth > 1.6 * i.naturalHeight) i.parentElement.classList.add("wide");
}, true);
