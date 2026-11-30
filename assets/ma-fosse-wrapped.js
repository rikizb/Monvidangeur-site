(function () {
  var bloc = document.getElementById("fw");
  if (!bloc || !window.Blob || !document.createElement("canvas").getContext) return;
  bloc.hidden = false;
  var TAUX_MAX = 0.20, TAUX_MIN = 0.15, SEUIL = 0.5, ANNEE = 2026, JOURS = 365, W = 1080, H = 1920;
  var URL_PAGE = "monvidangeur.fr/ma-fosse-wrapped", F = "MVPS, 'Public Sans', Arial, sans-serif";
  var N = "#0b1f3a", Y = "#ffc233", C = "#e4ebf5", B = "#1747a6";
  var $ = function (id) { return document.getElementById(id); };
  var res = $("fw-resultat"), zone = $("fw-cartes"), liste = $("fw-liste"), cartes = [];
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function nombre(v) { return parseFloat(String(v).replace(",", ".").replace(/\s/g, "")); }
  function fr(x) { return Math.round(x).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " "); }
  function moisAn(d) { return MOIS[d.getMonth()] + " " + d.getFullYear(); }
  function plusJours(d, j) { var r = new Date(d.getTime()); r.setDate(r.getDate() + Math.round(j)); return r; }
  function el(tag, texte, attrs) { var e = document.createElement(tag); if (texte) e.textContent = texte; for (var a in attrs || {}) e.setAttribute(a, attrs[a]); return e; }
  function erreur(msg) { res.textContent = ""; res.appendChild(el("p", msg)); zone.hidden = true; liste.textContent = ""; cartes = []; }
  function lienDep() { var d = $("fw-dep").value; return d ? "/vidangeurs-agrees/" + d + "/" : "/trouver-un-professionnel/"; }
  function calculer() {
    var n = nombre($("fw-occupants").value), v = nombre($("fw-volume").value), an = $("fw-annee").value;
    if (!(n >= 1 && n <= 20 && Math.round(n) === n)) return erreur("Indiquez un nombre de personnes entier, entre 1 et 20.");
    if (!(v >= 1 && v <= 30)) return erreur("Indiquez le volume de la fosse en m³, entre 1 et 30 (par exemple 3 ou 4,5).");
    var e = { n: n, v: v, bmin: n * TAUX_MIN * JOURS, bmax: n * TAUX_MAX * JOURS, dep: $("fw-dep").value };
    if (an) {
      var debut = new Date(+an, 6, 1), fin = new Date(ANNEE, 11, 31), j = Math.round((fin - debut) / 864e5);
      e.an = +an; e.pmin = 100 * n * TAUX_MIN * j / (v * 1000); e.pmax = 100 * n * TAUX_MAX * j / (v * 1000);
      e.d1 = plusJours(debut, v * 1000 * SEUIL / (n * TAUX_MAX)); e.d2 = plusJours(debut, v * 1000 * SEUIL / (n * TAUX_MIN));
      e.badge = e.pmin >= 50 ? "Fosse au bord de la crise de nerfs" : e.pmax >= 50 ? "Fosse sur le fil" : e.pmax < 25 ? "Fosse zen" : "Fosse tranquille";
    } else e.badge = "Fosse mystère";
    afficher(e);
  }
  function pc(p) { return p > 100 ? "plus de 100" : fr(p); }
  function textes(e) {
    var pers = e.n + " personne" + (e.n > 1 ? "s" : ""), vol = String(e.v).replace(".", ",") + " m³";
    var t = [];
    t.push({ titre: "Ma fosse en " + ANNEE, gros: JOURS + " jours", sous: "de travail sans un seul jour de congé, pour " + pers + ".", note: "Une fosse toutes eaux reçoit les eaux usées de la maison tous les jours de l'année." });
    t.push({ titre: "Mes boues de l'année", gros: fr(e.bmin) + " à " + fr(e.bmax) + " L", sous: "de boues produites en " + ANNEE + " par " + pers + ".", note: "Taux mesurés par le Cemagref : 0,15 à 0,20 L de boues par personne et par jour." });
    if (e.an) t.push({ titre: "Mon niveau au 31/12", gros: pc(e.pmin) + " à " + pc(e.pmax) + " %", sous: "du volume utile de ma fosse de " + vol + ", vidangée en " + e.an + ".", note: "Seuil de vidange : 50 % du volume utile (arrêté du 7/09/2009, art. 15). Dernière vidange placée au 1er juillet " + e.an + ".", jauge: true });
    else t.push({ titre: "Mon niveau au 31/12", gros: "Mystère", sous: "Date de la dernière vidange inconnue : seule une mesure dira où en sont les boues.", note: "Seuil de vidange : 50 % du volume utile (arrêté du 7/09/2009, art. 15)." });
    var phrase = { "Fosse zen": "Moins d'un quart du volume en boues : elle respire.", "Fosse tranquille": "Sous le seuil de 50 %, même dans l'estimation haute.", "Fosse sur le fil": "Le seuil de 50 % est dans la fourchette : à faire mesurer.", "Fosse au bord de la crise de nerfs": "Au-delà du seuil de 50 %, même dans l'estimation basse.", "Fosse mystère": "Personne ne sait plus quand elle a été vidangée." }[e.badge];
    t.push({ titre: "Mon badge " + ANNEE, gros: e.badge, sous: phrase, note: "Badge calculé d'après le niveau estimé et le seuil de 50 % du volume utile.", badge: true });
    var quand;
    if (!e.an) quand = "Une mesure de la hauteur de boues, puis une vidange si besoin.";
    else if (e.d1 <= new Date(ANNEE, 11, 31)) quand = "Seuil de 50 % estimé dès " + moisAn(e.d1) + " : une mesure des boues, et une vidange si besoin.";
    else quand = "Seuil de 50 % estimé entre " + moisAn(e.d1) + " et " + moisAn(e.d2) + ". En attendant : une mesure des boues.";
    t.push({ titre: "Mon cadeau de Noël", gros: "Un vidangeur agréé", sous: quand, note: (e.dep ? "Liste officielle : monvidangeur.fr" : "Trouver un professionnel : monvidangeur.fr") + lienDep() });
    return t;
  }
  function lignes(x, texte, largeur) {
    var mots = texte.split(" "), out = [], cur = "";
    mots.forEach(function (m) { var essai = cur ? cur + " " + m : m; if (x.measureText(essai).width > largeur && cur) { out.push(cur); cur = m; } else cur = essai; });
    if (cur) out.push(cur); return out;
  }
  function ecrire(x, texte, y, taille, poids, couleur, interligne) {
    x.font = poids + " " + taille + "px " + F; x.fillStyle = couleur;
    lignes(x, texte, W - 160).forEach(function (l) { x.fillText(l, 80, y); y += taille * (interligne || 1.25); });
    return y;
  }
  function dessiner(c, i, e) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d"); x.textBaseline = "alphabetic";
    x.fillStyle = N; x.fillRect(0, 0, W, H);
    x.fillStyle = Y; x.fillRect(0, 0, W, 18);
    for (var k = 0; k < 5; k++) { x.fillStyle = k <= i ? Y : "#2a3d5c"; x.fillRect(80 + k * 188, 60, 168, 10); }
    ecrire(x, "MA FOSSE WRAPPED " + ANNEE, 170, 40, "800", Y);
    var y = ecrire(x, c.titre, 330, 76, "800", C);
    if (c.badge) { x.fillStyle = Y; x.beginPath(); x.arc(W / 2, y + 260, 220, 0, 2 * Math.PI); x.fill(); x.fillStyle = N; x.font = "800 120px " + F; x.textAlign = "center"; x.fillText(String(ANNEE), W / 2, y + 302); x.textAlign = "left"; y += 580; }
    y = ecrire(x, c.gros, y + 120, c.gros.length > 14 ? 96 : 140, "800", Y, 1.1);
    y = ecrire(x, c.sous, y + 30, 50, "700", C);
    if (c.jauge) {
      var tx = 80, ty = y + 60, tw = W - 160, th = 420, p = Math.min(100, e.pmax), q = Math.min(100, e.pmin);
      x.strokeStyle = C; x.lineWidth = 6; x.strokeRect(tx, ty, tw, th);
      x.fillStyle = "#4a3b16"; x.fillRect(tx + 3, ty + th - th * p / 100, tw - 6, th * p / 100 - 3);
      x.fillStyle = "#8a6a1f"; x.fillRect(tx + 3, ty + th - th * q / 100, tw - 6, th * q / 100 - 3);
      x.strokeStyle = Y; x.setLineDash([24, 14]); x.beginPath(); x.moveTo(tx, ty + th / 2); x.lineTo(tx + tw, ty + th / 2); x.stroke(); x.setLineDash([]);
      x.fillStyle = Y; x.font = "700 40px " + F; x.fillText("seuil de vidange : 50 %", tx + 24, ty + th / 2 - 18);
      y = ty + th + 40;
    }
    ecrire(x, c.note, H - 330, 38, "400", C);
    x.fillStyle = B; x.fillRect(0, H - 170, W, 170);
    x.fillStyle = "#fff"; x.font = "800 50px " + F; x.fillText(URL_PAGE, 80, H - 95);
    x.font = "400 32px " + F; x.fillText("Estimation indicative · carte " + (i + 1) + "/5", 80, H - 45);
    return cv;
  }
  function alt(c) { return c.titre + " : " + c.gros + " " + c.sous + " " + c.note + " " + URL_PAGE; }
  function telecharger(blob, nom) {
    var u = URL.createObjectURL(blob), a = el("a", "", { href: u, download: nom });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  function blobs(cb) { var out = [], k = 0; cartes.forEach(function (cv, i) { cv.toBlob(function (b) { out[i] = b; if (++k === cartes.length) cb(out); }, "image/png"); }); }
  function nomFichier(i) { return "ma-fosse-wrapped-" + ANNEE + "-" + (i + 1) + ".png"; }
  function afficher(e) {
    res.textContent = ""; liste.textContent = ""; cartes = [];
    var T = textes(e);
    res.appendChild(el("p", "Votre bilan est prêt : 5 cartes. Badge de l'année : " + e.badge + ". Estimation indicative : le SPANC et le vidangeur agréé font foi."));
    var l = el("p", "Le moment venu : "); l.appendChild(el("a", e.dep ? "vidangeurs agréés de votre département" : "trouver un professionnel près de chez vous", { href: lienDep() })); l.appendChild(document.createTextNode(" · date estimée détaillée : ")); l.appendChild(el("a", "Ma fosse sera pleine le…", { href: "/ma-fosse-sera-pleine-le/" })); l.appendChild(document.createTextNode("."));
    res.appendChild(l);
    T.forEach(function (c, i) {
      var cv = dessiner(c, i, e); cartes.push(cv);
      var li = el("li"), im = el("img", "", { src: cv.toDataURL("image/png"), alt: "Carte " + (i + 1) + " sur 5 : " + alt(c), width: "270", height: "480" });
      var bt = el("button", "Télécharger la carte " + (i + 1), { type: "button", "class": "bouton2" });
      bt.addEventListener("click", function () { cv.toBlob(function (b) { telecharger(b, nomFichier(i)); }, "image/png"); });
      li.appendChild(im); li.appendChild(bt); liste.appendChild(li);
    });
    $("fw-partager").hidden = !(navigator.canShare && window.File);
    zone.hidden = false; $("mes-cartes").focus();
  }
  $("fw-tout").addEventListener("click", function () { if (cartes.length) blobs(function (bs) { bs.forEach(function (b, i) { setTimeout(function () { telecharger(b, nomFichier(i)); }, i * 400); }); }); });
  $("fw-partager").addEventListener("click", function () {
    if (!cartes.length) return;
    blobs(function (bs) {
      var fs = bs.map(function (b, i) { return new File([b], nomFichier(i), { type: "image/png" }); });
      var d = { files: fs, title: "Ma Fosse Wrapped " + ANNEE, text: "https://monvidangeur.fr/ma-fosse-wrapped/" };
      if (navigator.canShare(d)) navigator.share(d).catch(function () {}); else bs.forEach(function (b, i) { telecharger(b, nomFichier(i)); });
    });
  });
  function lancer() { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(calculer); }
  $("fw-generer").addEventListener("click", lancer);
  [].forEach.call(bloc.querySelectorAll("input[type=text]"), function (i) {
    i.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); lancer(); } });
  });
})();
