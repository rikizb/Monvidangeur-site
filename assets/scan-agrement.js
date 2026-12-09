(function () {
  "use strict";
  var zone = document.getElementById("scan"), el = document.getElementById("scan-donnees");
  if (!zone || !el) return;
  var D = JSON.parse(el.textContent), form = document.getElementById("scan-form"), q = document.getElementById("scan-q");
  var photo = document.getElementById("scan-photo"), etat = document.getElementById("scan-etat"), sortie = document.getElementById("scan-resultat");
  var boiteTexte = document.getElementById("scan-texte-lu"), texte = document.getElementById("scan-texte"), relancer = document.getElementById("scan-relancer");
  zone.hidden = false;
  var OCR = "/verifier-agrement/ocr/";
  function plier(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(); }
  function cle(s) { return plier(s).replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1"); }
  function nomCle(s) { return " " + plier(s).replace(/[^A-Z0-9]+/g, " ").trim() + " "; }
  function dateFr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var auj = new Date(), AUJ = auj.getFullYear() + "-" + ("0" + (auj.getMonth() + 1)).slice(-2) + "-" + ("0" + auj.getDate()).slice(-2);
  D.lignes.forEach(function (l) { l.k = cle(l.n); l.nk = l.noms.concat([l.nom]).map(nomCle); });

  function chercherSaisie(s) {
    var k = cle(s), n = nomCle(s).trim(), r = [];
    if (k.length < 3) return r;
    D.lignes.forEach(function (l) {
      var parNum = l.k && (l.k === k || (/\d/.test(k) && k.length >= 6 && (l.k.indexOf(k) >= 0 || (l.k.length >= 6 && k.indexOf(l.k) >= 0))));
      var parNom = n.length >= 3 && l.nk.some(function (x) { return x.indexOf(" " + n) >= 0 || (n.length >= 6 && x.indexOf(n) >= 0); });
      if (parNum || parNom) r.push(l);
    });
    return r;
  }
  function chercherTexte(t) {
    var lignesK = String(t).split(/\n+/).map(cle), tout = nomCle(t), r = [];
    D.lignes.forEach(function (l) {
      var parNum = l.k.length >= 6 && lignesK.some(function (x) { return x.indexOf(l.k) >= 0; });
      var parNom = l.nk.some(function (x) { return x.trim().length >= 6 && tout.indexOf(x) >= 0; });
      if (parNum || parNom) r.push(l);
    });
    return r;
  }
  function montrerDep(code) {
    var bloc = document.querySelector('[data-vid-page="scan"]'); if (!bloc) return;
    bloc.querySelectorAll(".vid-dep").forEach(function (x) { x.hidden = x.getAttribute("data-vid-dep") !== code; });
    bloc.querySelectorAll("[data-vid-switch]").forEach(function (b) { if (b.getAttribute("data-vid-switch") === code) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('[data-vid-page="scan"] [data-vid-switch]'); if (b) montrerDep(b.getAttribute("data-vid-switch")); });
  function carte(l) {
    var d = D.deps[l.d], lu = l.v || l.r, src = '<a href="' + esc(d.liste) + '" rel="noopener">liste de la préfecture ' + esc(d.de) + "</a>" + (l.l ? " mise à jour le " + dateFr(l.l) : "") + ", lue le " + dateFr(lu);
    var v, statut;
    if (!l.e) { statut = "trouve"; v = "Agrément n° " + esc(l.n) + " présent dans la " + src + " ; fin de validité non publiée dans cette liste."; }
    else if (l.e >= AUJ) { statut = "trouve"; v = "Agrément n° " + esc(l.n) + " valide jusqu'au " + dateFr(l.e) + " d'après la " + src + "."; }
    else { statut = "expire"; v = "Agrément n° " + esc(l.n) + " : la fin de validité publiée (" + dateFr(l.e) + ") est passée d'après la " + src + ". Un renouvellement a pu être accordé depuis : demandez-le à l'entreprise ou à la préfecture."; }
    var autres = d.proches.filter(function (p) { return p[2] !== l.u; }).slice(0, 5).map(function (p) { return '<li><a href="' + esc(p[2]) + '?o=scan" data-evt-scan="fiche">' + esc(p[0]) + "</a> · " + esc(p[1]) + "</li>"; }).join("");
    return { statut: statut, html: '<section class="carte" data-scan-statut="' + statut + '"><h3>' + esc(l.nom) + " · " + esc(l.c) + " (" + esc(d.nom) + ")</h3><p>" + v + "</p>" +
      '<p><a class="bouton" href="' + esc(l.u) + '?o=scan" data-evt-scan="fiche">Voir la fiche de ' + esc(l.nom) + "</a> · <a href=\"" + esc(d.url) + '">les ' + d.nb + " vidangeurs agréés " + esc(d.de) + "</a></p>" +
      (autres ? "<p>Autres agréés " + esc(d.de) + " :</p><ul>" + autres + "</ul>" : "") + "</section>" };
  }
  function verdict(r, recherche) {
    var listes = ["60", "27", "80"].map(function (c) { var d = D.deps[c]; return '<a href="' + esc(d.url) + '">' + esc(d.nom) + "</a> (lue le " + dateFr(d.lu) + ")"; }).join(", ");
    var vu = {}; r = r.filter(function (l) { var x = l.s + "|" + l.d + "|" + l.k; if (vu[x]) return false; vu[x] = 1; return true; });
    if (!r.length) {
      sortie.innerHTML = '<section class="carte" data-scan-verdict="non_trouve"><h3>Non trouvé dans les listes 60/27/80</h3><p>' + (recherche === null ? "Aucun numéro d'agrément ni nom d'entreprise du texte lu n'apparaît" : "« " + esc(recherche.slice(0, 80)) + " » n'apparaît pas") + " dans les listes préfectorales lues par Mon Vidangeur : " + listes + ". Cela ne veut pas dire que l'entreprise n'est pas agréée : elle peut l'être par la préfecture d'un autre département (celui de son siège), ou le numéro a pu être mal lu. Vérifiez sur la liste de la préfecture concernée.</p></section>";
      return;
    }
    var cartes = r.slice(0, 10).map(carte), st = cartes.some(function (c) { return c.statut === "trouve"; }) ? "trouve" : "expire";
    sortie.innerHTML = '<div data-scan-verdict="' + st + '"><p>' + r.length + " résultat" + (r.length > 1 ? "s" : "") + (r.length > 10 ? " (10 premiers affichés)" : "") + " :</p>" + cartes.map(function (c) { return c.html; }).join("") + "</div>";
    montrerDep(r[0].d);
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); boiteTexte.hidden = true; etat.textContent = ""; var s = q.value.trim();
    if (cle(s).length < 3) { sortie.innerHTML = "<p>Tapez au moins 3 caractères du nom ou du numéro d'agrément.</p>"; return; } verdict(chercherSaisie(s), s); });
  relancer.addEventListener("click", function () { verdict(chercherTexte(texte.value), null); });
  var worker = null;
  function chargerTesseract() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise(function (ok, ko) { var s = document.createElement("script"); s.src = OCR + "tesseract.min.js"; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  photo.addEventListener("change", function () {
    var f = photo.files && photo.files[0]; if (!f) return;
    sortie.innerHTML = ""; etat.textContent = "Lecture de la photo sur votre appareil…";
    chargerTesseract().then(function () {
      return worker || window.Tesseract.createWorker("fra", 1, { workerPath: OCR + "worker.min.js", corePath: OCR, langPath: OCR, gzip: false, cacheMethod: "none", workerBlobURL: false,
        logger: function (m) { if (m && m.status === "recognizing text") etat.textContent = "Lecture de la photo : " + Math.round((m.progress || 0) * 100) + " %"; } });
    }).then(function (w) { worker = w; return w.recognize(f); }).then(function (res) {
      var t = (res && res.data && res.data.text) || ""; texte.value = t.trim(); boiteTexte.hidden = false;
      etat.textContent = "Photo lue (" + t.replace(/\s/g, "").length + " caractères reconnus). Vérifiez le texte ci-dessous si besoin.";
      verdict(chercherTexte(t), null);
    }).catch(function () { etat.textContent = "La photo n'a pas pu être lue sur cet appareil. Tapez le nom ou le numéro d'agrément ci-dessus."; });
  });
  var p = new URLSearchParams(location.search).get("q");
  if (p) { q.value = p.slice(0, 80); verdict(chercherSaisie(q.value), q.value); }
})();
