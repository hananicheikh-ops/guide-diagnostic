/**
 * Guide pratique de diagnostic des maladies : copie des photos d'observation dans Google Drive.
 * À coller dans https://script.google.com (voir LISEZMOI.md), puis Déployer › Application Web.
 */
const FOLDER_NAME = "Guide diagnostic – Photos";
const FIREBASE_API_KEY = "AIzaSyD515R0WH3p5fqJILHP0Jd_VCVoAgpQx8M";

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);

    // Vérifie que l'envoi vient d'un utilisateur connecté au guide (jeton Firebase valide).
    const res = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_API_KEY, {
      method: "post", contentType: "application/json",
      payload: JSON.stringify({ idToken: d.idToken }), muteHttpExceptions: true
    });
    if (res.getResponseCode() !== 200) return out({ ok: false, error: "non autorisé" });
    const user = JSON.parse(res.getContentText()).users[0];

    const m = String(d.photo || "").match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!m || m[1].length > 1000000) return out({ ok: false, error: "photo invalide" });

    const culture = clean(d.culture || "Autre");
    const quand = Utilities.formatDate(new Date(), "Africa/Casablanca", "yyyy-MM-dd_HH'h'mm");
    const qui = clean(d.nom || user.email || "utilisateur");
    const nom = quand + "_" + culture + "_" + qui + ".jpg";

    const dossier = sousDossier(dossierPrincipal(), culture);
    const fichier = dossier.createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), "image/jpeg", nom));
    fichier.setDescription([
      "Utilisateur : " + (d.nom || "") + " <" + (user.email || "") + ">",
      "Culture : " + (d.culture || ""),
      "Symptômes cochés : " + (d.symptomes || "aucun"),
      "Diagnostic proposé : " + (d.diagnostic || "aucun"),
      "Commentaire : " + (d.commentaire || "")
    ].join("\n").slice(0, 4000));
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function dossierPrincipal() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}
function sousDossier(parent, nom) {
  const it = parent.getFoldersByName(nom);
  return it.hasNext() ? it.next() : parent.createFolder(nom);
}
function clean(s) { return String(s).replace(/[\\/:*?"<>|\n\r]+/g, " ").trim().slice(0, 60); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// À exécuter une fois depuis l'éditeur (bouton Exécuter) pour donner les autorisations Drive.
function autoriser() {
  dossierPrincipal();
  UrlFetchApp.fetch("https://www.googleapis.com/discovery/v1/apis", { muteHttpExceptions: true });
}
