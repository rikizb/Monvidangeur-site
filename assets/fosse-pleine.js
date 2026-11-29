(function () {
  var bloc = document.getElementById("fp");
  if (!bloc || !window.Blob || !document.createElement("canvas").getContext) return;
  bloc.hidden = false;
  var TAUX_MAX = 0.20, TAUX_MIN = 0.15, SEUIL = 0.5, SITE = "https://monvidangeur.fr";
  var $ = function (id) { return document.getElementById(id); };
  var res = $("fp-resultat"), actions = $("fp-actions"), img = $("fp-image"), etat = null;
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var opts = [].slice.call($("fp-modele").options).filter(function (o) { return o.value !== ""; });
  var MMIN = Math.min.apply(null, opts.map(function (o) { return +o.dataset.mois; }));
  var MMAX = Math.max.apply(null, opts.map(function (o) { return +o.dataset.mois; }));
  function type() { return document.querySelector('input[name="fp-type"]:checked').value; }
  function majType() { var m = type() === "micro"; $("fp-bloc-fosse").hidden = m; $("fp-bloc-micro").hidden = !m; }
  [].forEach.call(document.querySelectorAll('input[name="fp-type"]'), function (r) { r.addEventListener("change", majType); });
  majType();
  function nombre(v) { return parseFloat(String(v).replace(",", ".").replace(/\s/g, "")); }
  function dateFr(d) { return d.getDate() + (d.getDate() === 1 ? "er" : "") + " " + MOIS[d.getMonth()] + " " + d.getFullYear(); }
  function plusJours(d, j) { var r = new Date(d.getTime()); r.setDate(r.getDate() + Math.round(j)); return r; }
  function plusMois(d, m) { var r = new Date(d.getFullYear(), d.getMonth() + m, d.getDate()); if (r.getDate() !== d.getDate()) r.setDate(0); return r; }
  function aujourdhui() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function el(tag, texte, attrs) { var e = document.createElement(tag); if (texte) e.textContent = texte; for (var a in attrs || {}) e.setAttribute(a, attrs[a]); return e; }
  function erreur(msg) { res.textContent = ""; res.appendChild(el("p", msg)); actions.hidden = true; etat = null; }
  function lienDep() { var d = $("fp-dep").value; return d ? "/vidangeurs-agrees/" + d + "/" : "/trouver-un-professionnel/"; }
  function calculer() {
    var n = nombre($("fp-occupants").value), dv = $("fp-date").value, auj = aujourdhui();
    if (!(n >= 1 && n <= 20 && Math.round(n) === n)) return erreur("Indiquez un nombre d'occupants entier, entre 1 et 20.");
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dv);
    if (!m) return erreur("Indiquez la date de la dernière vidange (même approximative).");
    var der = new Date(+m[1], +m[2] - 1, +m[3]);
    if (der > auj) return erreur("La date de la dernière vidange ne peut pas être dans le futur.");
    if (der.getFullYear() < 1970) return erreur("Vérifiez l'année de la dernière vidange.");
    var e = { type: type(), n: n, der: der };
    if (e.type === "fosse") {
      var v = nombre($("fp-volume").value);
      if (!(v >= 1 && v <= 30)) return erreur("Indiquez le volume de la fosse en m³, entre 1 et 30 (par exemple 3 ou 4,5).");
      e.v = v;
      e.d1 = plusJours(der, v * 1000 * SEUIL / (n * TAUX_MAX));
      e.d2 = plusJours(der, v * 1000 * SEUIL / (n * TAUX_MIN));
      e.detail = "Fosse toutes eaux de " + String(v).replace(".", ",") + " m³, " + n + " occupant" + (n > 1 ? "s" : "");
    } else {
      var o = $("fp-modele").selectedOptions ? $("fp-modele").selectedOptions[0] : $("fp-modele").options[$("fp-modele").selectedIndex];
      if (o && o.value !== "") {
        e.modele = o.textContent.split(" — ")[0]; e.eh = +o.dataset.eh;
        e.d1 = e.d2 = plusMois(der, +o.dataset.mois); e.mois = +o.dataset.mois;
        e.detail = "Micro-station " + e.modele;
      } else {
        e.d1 = plusMois(der, MMIN); e.d2 = plusMois(der, MMAX);
        e.detail = "Micro-station, " + n + " occupant" + (n > 1 ? "s" : "");
      }
    }
    e.passe = e.d1 <= auj;
    etat = e; afficher(e, auj);
  }
  function afficher(e, auj) {
    res.textContent = "";
    var unique = e.d1.getTime() === e.d2.getTime();
    var titre = unique ? "Votre seuil de vidange serait atteint vers le " + dateFr(e.d1) + "."
      : "Votre seuil de vidange serait atteint entre le " + dateFr(e.d1) + " et le " + dateFr(e.d2) + ".";
    res.appendChild(el("p", "")).appendChild(el("strong", titre));
    var p = [];
    if (e.type === "fosse") p.push("Calcul : seuil de 50 % du volume utile (arrêté du 7/09/2009 modifié, art. 15) et 0,20 à 0,15 L de boues par personne et par jour (taux mesurés par le Cemagref). Aucune source officielle ne fixe ce taux par occupant : d'où une fourchette.");
    else if (e.mois) p.push("Calcul : fréquence théorique de " + e.mois + " mois « à charge nominale » (" + e.eh + " EH) indiquée dans l'avis d'agrément de ce modèle, à titre indicatif. Elle n'est pas corrigée selon vos " + e.n + " occupant" + (e.n > 1 ? "s" : "") + ", faute de règle publiée.");
    else p.push("Calcul : fourchette des fréquences théoriques « à charge nominale » des avis d'agrément relevés (" + MMIN + " à " + MMAX + " mois). Choisissez votre modèle s'il est dans la liste, ou consultez son avis d'agrément.");
    if (e.passe) p.push((unique ? "La date estimée" : "La date la plus proche") + " est déjà passée : le seuil est peut-être atteint. Faites mesurer la hauteur de boues sans attendre.");
    p.push("Estimation indicative : le SPANC et le vidangeur agréé font foi.");
    p.forEach(function (t) { res.appendChild(el("p", t)); });
    var l = el("p", "Le moment venu : "); l.appendChild(el("a", $("fp-dep").value ? "vidangeurs agréés de votre département" : "trouver un professionnel près de chez vous", { href: lienDep() })); l.appendChild(document.createTextNode("."));
    res.appendChild(l);
    dessiner(e, unique);
    $("fp-ics").hidden = e.passe;
    actions.hidden = false;
  }
  function dessiner(e, unique) {
    var c = document.createElement("canvas"), W = 1200, H = 630; c.width = W; c.height = H;
    var x = c.getContext("2d"), F = "MVPS, 'Public Sans', Arial, sans-serif";
    x.fillStyle = "#0b1f3a"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#ffc233"; x.fillRect(0, 0, 24, H);
    x.textBaseline = "alphabetic"; x.fillStyle = "#e4ebf5"; x.font = "700 52px " + F;
    x.fillText(unique ? "Ma fosse sera pleine le" : "Ma fosse sera pleine entre le", 80, 150);
    x.fillStyle = "#ffc233"; x.font = "800 " + (unique ? 96 : 72) + "px " + F;
    if (unique) x.fillText(dateFr(e.d1), 80, 290);
    else { x.fillText(dateFr(e.d1), 80, 250); x.fillStyle = "#e4ebf5"; x.font = "700 44px " + F; x.fillText("et le", 80, 320); x.fillStyle = "#ffc233"; x.font = "800 72px " + F; x.fillText(dateFr(e.d2), 80, 400); }
    x.fillStyle = "#e4ebf5"; x.font = "400 34px " + F; x.fillText(e.detail, 80, 470);
    x.font = "400 28px " + F; x.fillText("Estimation indicative : le SPANC et le vidangeur agréé font foi.", 80, 530);
    x.fillStyle = "#ffc233"; x.font = "700 30px " + F; x.fillText("monvidangeur.fr/ma-fosse-sera-pleine-le/", 80, 585);
    etat.canvas = c;
    img.src = c.toDataURL("image/png");
    img.alt = (unique ? "Ma fosse sera pleine le " + dateFr(e.d1) : "Ma fosse sera pleine entre le " + dateFr(e.d1) + " et le " + dateFr(e.d2)) + ". " + e.detail + ". Estimation indicative.";
    $("fp-partager").hidden = !(navigator.canShare && window.File);
  }
  function telecharger(blob, nom) {
    var u = URL.createObjectURL(blob), a = el("a", "", { href: u, download: nom });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  function png(cb) { etat.canvas.toBlob(function (b) { cb(b); }, "image/png"); }
  $("fp-png").addEventListener("click", function () { if (etat) png(function (b) { telecharger(b, "ma-fosse-sera-pleine-le.png"); }); });
  $("fp-partager").addEventListener("click", function () {
    if (!etat) return;
    png(function (b) {
      var f = new File([b], "ma-fosse-sera-pleine-le.png", { type: "image/png" }), d = { files: [f], title: "Ma fosse sera pleine le…", text: SITE + "/ma-fosse-sera-pleine-le/" };
      if (navigator.canShare(d)) navigator.share(d).catch(function () {}); else telecharger(b, f.name);
    });
  });
  function ymd(d) { return d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2); }
  function echapper(s) { return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function plier(ligne) {
    var enc = new TextEncoder(), out = [], cur = "", max = 75;
    for (var i = 0; i < ligne.length; i++) {
      var ch = ligne[i];
      if (enc.encode(cur + ch).length > max) { out.push(cur); cur = " "; max = 75; }
      cur += ch;
    }
    out.push(cur); return out.join("\r\n");
  }
  $("fp-ics").addEventListener("click", function () {
    if (!etat || etat.passe) return;
    var auj = aujourdhui(), rappel = plusMois(etat.d1, -1);
    if (rappel <= auj) rappel = plusJours(auj, 1);
    var fin = plusJours(rappel, 1), lien = SITE + lienDep();
    var periode = etat.d1.getTime() === etat.d2.getTime() ? "vers le " + dateFr(etat.d1) : "entre le " + dateFr(etat.d1) + " et le " + dateFr(etat.d2);
    var desc = "Selon l'estimation de monvidangeur.fr, le seuil de vidange de votre installation serait atteint " + periode + ". Faites mesurer la hauteur de boues et vidanger par un vidangeur agréé : " + lien + "\nEstimation indicative : le SPANC et le vidangeur agréé font foi.";
    var uid = Date.now().toString(36) + Math.random().toString(36).slice(2) + "@monvidangeur.fr";
    var n = new Date(), stamp = n.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mon Vidangeur//Ma fosse sera pleine le//FR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      "UID:" + uid, "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + ymd(rappel), "DTEND;VALUE=DATE:" + ymd(fin),
      "SUMMARY:" + echapper("Prévoir la vidange de la fosse"), "DESCRIPTION:" + echapper(desc), "URL:" + lien,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + echapper("Prévoir la vidange de la fosse"), "TRIGGER:PT9H", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"];
    telecharger(new Blob([L.map(plier).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }), "rappel-vidange.ics");
  });
  $("fp-calculer").addEventListener("click", calculer);
  [].forEach.call(bloc.querySelectorAll("input[type=text], input[type=date]"), function (i) {
    i.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); calculer(); } });
  });
})();
