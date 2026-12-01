(function () {
  var bloc = document.getElementById("nf");
  var $ = function (id) { return document.getElementById(id); };
  if (/(^|[?&])o=affichette(&|$)/.test(location.search.slice(1)) && $("nf-bienvenue")) $("nf-bienvenue").hidden = false;
  if (!bloc) return;
  bloc.hidden = false;
  var TAUX_MAX = 0.20, TAUX_MIN = 0.15, SEUIL = 0.5, VOL_MIN = 3, PIECES_VOL_MIN = 5;
  var FETES = new Date(2026, 11, 24);
  var res = $("nf-resultat");
  function nombre(v) { return parseFloat(String(v).replace(",", ".").replace(/\s/g, "")); }
  function entier(v, min, max) { var n = nombre(v); return n >= min && n <= max && Math.round(n) === n ? n : null; }
  function fr(x, dec) { var f = Math.pow(10, dec || 0); return String(Math.round(x * f) / f).replace(".", ","); }
  function el(tag, texte, attrs) { var e = document.createElement(tag); if (texte) e.textContent = texte; for (var a in attrs || {}) e.setAttribute(a, attrs[a]); return e; }
  function lien(href, texte) { return el("a", texte, { href: href }); }
  function p(parent, morceaux) { var e = el("p"); morceaux.forEach(function (m) { e.appendChild(typeof m === "string" ? document.createTextNode(m) : m); }); parent.appendChild(e); return e; }
  function erreur(msg) { res.textContent = ""; res.appendChild(el("p", msg)); }
  function calculer() {
    var pp = entier($("nf-pieces").value, 1, 20), occ = entier($("nf-occupants").value, 0, 20), inv = entier($("nf-invites").value, 0, 60), nuits = entier($("nf-nuits").value, 1, 31);
    if (pp === null) return erreur("Indiquez un nombre entier de pièces principales, entre 1 et 20.");
    if (occ === null) return erreur("Indiquez le nombre de personnes qui vivent dans la maison, entre 0 et 20.");
    if (inv === null) return erreur("Indiquez le nombre d'invités, entre 0 et 60.");
    if (nuits === null) return erreur("Indiquez le nombre de nuits, entre 1 et 31.");
    var type = $("nf-type").value, an = $("nf-annee").value, vs = $("nf-volume").value.trim(), dep = $("nf-dep").value;
    var vol = vs ? nombre(vs) : VOL_MIN + Math.max(0, pp - PIECES_VOL_MIN);
    if (vs && !(vol >= 1 && vol <= 30)) return erreur("Indiquez le volume de la fosse en m³, entre 1 et 30 (par exemple 3 ou 4,5), ou laissez le champ vide.");
    var present = occ + inv, ecart = present - pp, nuitees = inv * nuits;
    var bInvMin = nuitees * TAUX_MIN, bInvMax = nuitees * TAUX_MAX;
    var niveau = null;
    if (an && type !== "micro") {
      var j = Math.max(0, Math.round((FETES - new Date(+an, 6, 1)) / 864e5));
      niveau = { min: 100 * (occ * TAUX_MIN * j + bInvMin) / (vol * 1000), max: 100 * (occ * TAUX_MAX * j + bInvMax) / (vol * 1000) };
    }
    var couleur, titre;
    if (niveau && niveau.min >= SEUIL * 100) { couleur = "rouge"; titre = "Rouge : à faire vérifier avant les fêtes"; }
    else if (ecart > 0 || (niveau && niveau.max >= SEUIL * 100)) { couleur = "orange"; titre = "Orange : fosse sous pression"; }
    else { couleur = "vert"; titre = "Vert : fosse sereine"; }
    res.textContent = "";
    var v = el("div", "", { class: "nf-verdict nf-" + couleur }); res.appendChild(v);
    v.appendChild(el("h3", titre));
    var s = function (n, mot) { return n + " " + mot + (n > 1 ? "s" : ""); };
    if (ecart > 0) p(v, [s(present, "personne") + " pendant " + s(nuits, "nuit") + ", pour une installation dimensionnée pour " + s(pp, "pièce principale") + ", soit " + pp + " équivalent" + (pp > 1 ? "s" : "") + "-habitant" + (pp > 1 ? "s" : "") + " : " + s(ecart, "personne") + " de plus que le dimensionnement. Aucun texte ne fixe une surcharge « tolérée » : pendant le séjour, votre installation travaille au-delà de ce qui est prévu. Les 5 gestes ci-dessous comptent double."]);
    else p(v, [s(present, "personne") + " pendant " + s(nuits, "nuit") + ", pour une installation dimensionnée pour " + s(pp, "pièce principale") + " : vous restez dans le dimensionnement prévu par la réglementation. Les 5 gestes restent utiles, surtout contre les lingettes et les graisses."]);
    if (nuitees) p(v, [s(nuitees, "nuitée") + " d'invités ajoutent environ " + fr(bInvMin, 1) + " à " + fr(bInvMax, 1) + " L de boues (0,15 à 0,20 L par personne et par jour, Cemagref) : peu de chose face au volume de la fosse. Ce qui bouche une fosse pendant les fêtes, ce sont surtout les lingettes et les graisses."]);
    if (niveau) p(v, ["Niveau de boues estimé au 24 décembre : " + (niveau.max > 100 ? "plus de 100" : fr(niveau.min)) + (niveau.max > 100 ? "" : " à " + fr(niveau.max)) + " % du volume utile (" + fr(vol, 1) + " m³" + (vs ? "" : ", minimum réglementaire") + "), pour un seuil de vidange de 50 %. Estimation indicative : seule la mesure de la hauteur de boues fait foi."]);
    else if (type === "micro") p(v, ["Micro-station : le seuil de vidange et la capacité dépendent de l'avis d'agrément du modèle. Pour l'estimer : ", lien("/ma-fosse-sera-pleine-le/", "Ma fosse sera pleine le…"), "."]);
    else p(v, ["Date de la dernière vidange inconnue : faites mesurer la hauteur de boues avant de recevoir, ou estimez-la avec ", lien("/ma-fosse-sera-pleine-le/", "Ma fosse sera pleine le…"), "."]);
    var cta = dep ? lien("/vidangeurs-agrees/" + dep + "/", "les vidangeurs agréés de votre département (liste officielle)") : lien("/trouver-un-professionnel/", "trouver un professionnel");
    if (couleur !== "vert") p(v, ["Pour une mesure ou une vidange avant les fêtes : ", cta, "."]);
    else p(v, ["Et l'affichette pour les toilettes : ", lien("#affichette", "3 modèles gratuits à imprimer"), "."]);
    res.focus();
  }
  $("nf-calculer").addEventListener("click", calculer);
  ["nf-pieces", "nf-occupants", "nf-invites", "nf-nuits", "nf-volume"].forEach(function (id) {
    $(id).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); calculer(); } });
  });
})();
