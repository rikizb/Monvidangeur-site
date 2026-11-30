(function () {
  var bloc = document.getElementById("jeu");
  var cv = document.getElementById("jeu-carte");
  if (!bloc || !cv || !cv.getContext) return;
  bloc.hidden = false;
  var SEUIL = 0.5, DUREE = 90, CITERNE = 3, VIES = 3, VITESSE = 300, POMPE = 0.8, SITE = "https://monvidangeur.fr";
  var W = 800, H = 500, MX = 70, MY = 55, ctx = cv.getContext("2d");
  var C = { n: "#0b1f3a", p: "#1747a6", y: "#ffc233", f: "#f1f5fb", u: "#b3261e", t: "#1c2733", m: "#4a5868", route: "#d5dde1" };
  var POLICE = 'MVPS,-apple-system,"Segoe UI",Roboto,sans-serif';
  var $ = function (id) { return document.getElementById(id); };
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  function taille() {
    etroit = (cv.parentNode.clientWidth || 800) < 600; W = etroit ? 600 : 800; H = etroit ? 470 : 500; MX = etroit ? 45 : 70; MY = etroit ? 45 : 55;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  var etroit = false, J = null, raf = 0, dernier = 0, meilleur = 0;

  function px(b) { return { x: MX + (+b.dataset.x) * (W - 2 * MX), y: MY + (+b.dataset.y) * (H - 2 * MY) }; }
  function pluriel(n, s, p) { return n + " " + (n > 1 ? p : s); }
  function annonce(t) { var a = $("jeu-annonce"); a.textContent = ""; setTimeout(function () { a.textContent = t; }, 30); }
  function depChoisi() { return document.querySelector('input[name="jeu-dep"]:checked').value; }

  function demarrer() {
    $("jeu-partie").hidden = false; taille();
    var slug = depChoisi(), ul = document.querySelector('.jeu-villages[data-dep="' + slug + '"]');
    [].forEach.call(document.querySelectorAll(".jeu-villages"), function (u) { u.hidden = u !== ul; });
    var bs = [].slice.call(ul.querySelectorAll(".jeu-v"));
    var lieux = bs.map(function (b, i) {
      var p = px(b), depot = b.classList.contains("jeu-depot");
      return { b: b, nom: b.dataset.nom, x: p.x, y: p.y, depot: depot, num: depot ? 0 : i + 1,
        niv: depot ? 0 : Math.random() * 0.3, vit: 0.7 + Math.random() * 0.6, flash: 0 };
    });
    var depot = lieux.filter(function (l) { return l.depot; })[0];
    ctx.font = "600 13px " + POLICE;
    lieux.forEach(function (l, i) { l.lw = ctx.measureText(l.nom).width; l.haut = lieux.some(function (o, j) {
      return j < i && !o.depot && !o.haut && Math.abs(o.y - l.y) < 40 && Math.abs(o.x - l.x) < (o.lw + l.lw) / 2 + 8; }); });
    J = { slug: slug, nom: ul.dataset.nom, dans: ul.dataset.dans, lieux: lieux, villages: lieux.filter(function (l) { return !l.depot; }),
      depot: depot, t: 0, score: 0, videes: 0, debord: 0, citerne: 0, pause: false, fini: false,
      camion: { x: depot.x, y: depot.y, cible: null, pompe: 0, dir: 1 }, msg: "", msgT: 0 };
    $("jeu-depart").hidden = true; $("jeu-fin").hidden = true; $("jeu-partie").hidden = false;
    $("jeu-pause").textContent = "Pause";
    hud(); annonce("Partie lancée " + J.dans + " : 90 secondes. Touches 1 à 9 pour les villages, 0 pour le dépôt.");
    cv.focus && cv.scrollIntoView && cv.scrollIntoView({ block: "nearest", behavior: reduit ? "auto" : "smooth" });
    dernier = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(boucle);
  }

  function aller(l) {
    if (!J || J.fini || J.pause) return;
    J.camion.cible = l; J.camion.pompe = 0;
    if (!l.depot && J.citerne >= CITERNE) message("Citerne pleine : passez au dépôt (touche 0).");
  }
  function message(t) { J.msg = t; J.msgT = 2.5; annonce(t); }

  function arrivee(l) {
    var c = J.camion;
    if (l.depot) { if (J.citerne) message("Citerne vidée au dépôt."); J.citerne = 0; c.cible = null; return; }
    if (J.citerne >= CITERNE) { message("Citerne pleine : passez au dépôt (touche 0)."); c.cible = null; return; }
    var n = l.niv, pts = n < 0.15 ? 1 : n <= SEUIL ? 10 : 4;
    J.score += pts; J.videes++; J.citerne++; l.niv = 0; l.flash = 0.6; c.cible = null;
    message(l.nom + " vidée à " + Math.round(n * 100) + " % : +" + pts + (n > SEUIL ? " (après le seuil de 50 %)" : ""));
  }

  function maj(dt) {
    J.t += dt;
    var acc = 1 / (50 - 26 * Math.min(1, J.t / DUREE));
    J.villages.forEach(function (l) {
      l.niv += acc * l.vit * dt; if (l.flash > 0) l.flash -= dt;
      if (l.niv >= 1) { l.niv = 0.3; l.flash = 1; J.debord++; message("Débordement à " + l.nom + " ! " + J.debord + "/" + VIES); }
    });
    var c = J.camion;
    if (c.cible) {
      var dx = c.cible.x - c.x, dy = c.cible.y - c.y, d = Math.sqrt(dx * dx + dy * dy), pas = VITESSE * dt;
      if (Math.abs(dx) > 1) c.dir = dx > 0 ? 1 : -1;
      if (d <= pas) { c.x = c.cible.x; c.y = c.cible.y; c.pompe += dt; if (c.pompe >= POMPE) arrivee(c.cible); }
      else { c.x += dx / d * pas; c.y += dy / d * pas; }
    }
    if (J.msgT > 0) J.msgT -= dt;
    if (J.debord >= VIES || J.t >= DUREE) fin();
  }

  function couleur(n) { return n >= 0.85 ? C.u : n >= SEUIL ? C.y : C.p; }
  function dessiner() {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = C.f; ctx.fillRect(0, 0, W, H);
    var dp = J.depot;
    ctx.strokeStyle = C.route; ctx.lineWidth = 6; ctx.lineCap = "round";
    J.villages.forEach(function (l) { ctx.beginPath(); ctx.moveTo(dp.x, dp.y); ctx.lineTo(l.x, l.y); ctx.stroke(); });
    ctx.fillStyle = C.n; ctx.fillRect(dp.x - 22, dp.y - 16, 44, 32);
    ctx.fillStyle = "#fff"; ctx.font = "700 13px " + POLICE; ctx.textAlign = "center"; ctx.fillText("Dépôt", dp.x, dp.y + 5);
    J.villages.forEach(function (l) {
      var cible = J.camion.cible === l;
      ctx.fillStyle = l.flash > 0 && l.niv > 0.2 ? C.u : "#fff"; ctx.strokeStyle = cible ? C.y : C.n; ctx.lineWidth = cible ? 4 : 2;
      var k = etroit ? 1.35 : 1;
      ctx.beginPath(); ctx.moveTo(l.x - 16 * k, l.y); ctx.lineTo(l.x, l.y - 16 * k); ctx.lineTo(l.x + 16 * k, l.y); ctx.lineTo(l.x + 16 * k, l.y + 14 * k); ctx.lineTo(l.x - 16 * k, l.y + 14 * k); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.n; ctx.font = "800 " + Math.round(13 * k) + "px " + POLICE; ctx.fillText(String(l.num), l.x, l.y + 10 * k);
      var gx = l.x + 22 * k, gy = l.y - 18 * k, gh = 34 * k, gw = 10 * k;
      ctx.fillStyle = "#fff"; ctx.fillRect(gx, gy, gw, gh); ctx.fillStyle = couleur(l.niv); ctx.fillRect(gx, gy + gh * (1 - Math.min(1, l.niv)), gw, gh * Math.min(1, l.niv));
      ctx.strokeStyle = C.n; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
      ctx.beginPath(); ctx.moveTo(gx - 3, gy + gh * (1 - SEUIL)); ctx.lineTo(gx + gw + 3, gy + gh * (1 - SEUIL)); ctx.stroke();
      if (!etroit) { ctx.fillStyle = C.t; ctx.font = "600 13px " + POLICE; ctx.fillText(l.nom, l.x, l.haut ? l.y - 24 : l.y + 32); }
    });
    var c = J.camion; ctx.save(); ctx.translate(c.x, c.y - 26); ctx.scale(c.dir, 1);
    ctx.fillStyle = C.y; ctx.strokeStyle = C.n; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-6, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.n; ctx.fillRect(10, -8, 12, 16); ctx.beginPath(); ctx.arc(-12, 10, 4, 0, 7); ctx.arc(14, 10, 4, 0, 7); ctx.fill();
    ctx.restore();
    if (c.cible && c.pompe > 0) { ctx.strokeStyle = C.p; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(c.x, c.y - 26, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, c.pompe / POMPE)); ctx.stroke(); }
    if (J.msgT > 0) { ctx.fillStyle = "rgba(11,31,58,.88)"; ctx.fillRect(0, H - (etroit ? 38 : 34), W, etroit ? 38 : 34); ctx.fillStyle = "#fff"; ctx.font = "600 " + (etroit ? 19 : 15) + "px " + POLICE; ctx.fillText(J.msg, W / 2, H - 11, W - 16); }
    if (J.pause) { ctx.fillStyle = "rgba(11,31,58,.6)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.font = "800 32px " + POLICE; ctx.fillText("Pause", W / 2, H / 2); }
  }

  var hudT = 0;
  function hud() {
    $("jeu-temps").textContent = Math.max(0, Math.ceil(DUREE - J.t)) + " s";
    $("jeu-score").textContent = pluriel(J.score, "point", "points");
    $("jeu-citerne").textContent = "Citerne " + J.citerne + "/" + CITERNE;
    $("jeu-debord").textContent = J.debord + "/" + VIES + " débordement" + (J.debord > 1 ? "s" : "");
    J.villages.forEach(function (l) { l.b.textContent = l.num + " · " + l.nom + " : " + Math.min(100, Math.round(l.niv * 100)) + " %" + (l.niv >= SEUIL ? " !" : ""); });
  }

  function boucle(ts) {
    if (!J || J.fini) return;
    var dt = dernier ? Math.min(0.1, (ts - dernier) / 1000) : 0; dernier = ts;
    if (!J.pause) maj(dt);
    if (J.fini) return;
    dessiner(); hudT += dt; if (hudT > 0.25) { hud(); hudT = 0; }
    raf = requestAnimationFrame(boucle);
  }

  function pause(v) {
    if (!J || J.fini) return;
    J.pause = v === undefined ? !J.pause : v; dernier = 0;
    $("jeu-pause").textContent = J.pause ? "Reprendre" : "Pause"; dessiner(); annonce(J.pause ? "Pause." : "Reprise.");
  }

  var texte = "";
  function fin() {
    J.fini = true; cancelAnimationFrame(raf); hud(); dessiner();
    meilleur = Math.max(meilleur, J.score);
    var url = SITE + "/jeu/";
    texte = "J'ai vidé " + pluriel(J.videes, "fosse", "fosses") + " " + J.dans + " au jeu Camion-Pompe : " + pluriel(J.score, "point", "points") + ", " + pluriel(J.debord, "débordement", "débordements") + ". À ton tour : " + url;
    $("jeu-resultat").textContent = (J.debord >= VIES ? "Trois débordements, la tournée s'arrête. " : "Fin des 90 secondes. ") + "Vous avez vidé " + pluriel(J.videes, "fosse", "fosses") + " " + J.dans + " : " + pluriel(J.score, "point", "points") + ", " + pluriel(J.debord, "débordement", "débordements") + "." + (meilleur > J.score ? " Meilleur score de cette visite : " + meilleur + "." : "");
    var cta = $("jeu-cta-dep"); cta.href = "/vidangeurs-agrees/" + J.slug + "/"; cta.textContent = "Trouver un vidangeur agréé " + J.dans;
    carte();
    $("jeu-partager").hidden = !navigator.share;
    $("jeu-copie").textContent = "";
    $("jeu-partie").hidden = true; $("jeu-fin").hidden = false; $("jeu-depart").hidden = false;
    $("resultat").focus();
  }

  var png = null;
  function carte() {
    var k = document.createElement("canvas"); k.width = 1200; k.height = 630; var g = k.getContext("2d");
    g.fillStyle = C.n; g.fillRect(0, 0, 1200, 630); g.fillStyle = C.y; g.fillRect(0, 0, 1200, 14);
    g.textAlign = "left"; g.fillStyle = C.y; g.font = "800 64px " + POLICE; g.fillText("Camion-Pompe", 70, 130);
    g.fillStyle = "#fff"; g.font = "700 48px " + POLICE; g.fillText("J'ai vidé " + pluriel(J.videes, "fosse", "fosses"), 70, 250);
    g.fillText(J.dans + " !", 70, 315);
    g.font = "600 36px " + POLICE; g.fillText(pluriel(J.score, "point", "points") + " · " + pluriel(J.debord, "débordement", "débordements"), 70, 400);
    g.fillStyle = "#c9d5e6"; g.font = "400 26px " + POLICE; g.fillText("Dans la vraie vie : vidange à 50 % du volume utile (arrêté du 7/09/2009, art. 15)", 70, 480);
    g.fillStyle = C.y; g.font = "700 32px " + POLICE; g.fillText("monvidangeur.fr/jeu/", 70, 565);
    var u = k.toDataURL("image/png"); $("jeu-image").src = u; $("jeu-image").alt = texte;
    png = k;
  }
  function telecharger() {
    if (!png) return;
    var a = document.createElement("a"); a.href = png.toDataURL("image/png"); a.download = "camion-pompe-score.png"; document.body.appendChild(a); a.click(); a.remove();
  }
  function partager() {
    if (!navigator.share || !png) return;
    png.toBlob(function (b) {
      var data = { title: "Camion-Pompe", text: texte, url: SITE + "/jeu/" };
      try { var f = new File([b], "camion-pompe-score.png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) data.files = [f]; } catch (e) {}
      navigator.share(data).catch(function () {});
    }, "image/png");
  }
  function copier() {
    var ok = function () { $("jeu-copie").textContent = "Texte copié : collez-le où vous voulez."; };
    var repli = function () {
      var p = $("jeu-resultat"), r = document.createRange(); p.textContent = texte; r.selectNodeContents(p);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      $("jeu-copie").textContent = "Texte sélectionné : copiez-le (Ctrl+C ou appui long).";
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(ok, repli); else repli();
  }

  function lieuSous(x, y) {
    var r = cv.getBoundingClientRect(), mx = (x - r.left) * W / r.width, my = (y - r.top) * H / r.height, best = null, bd = 50 * 50;
    J.lieux.forEach(function (l) { var dx = l.x - mx, dy = l.y - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = l; } });
    return best;
  }
  cv.addEventListener("pointerdown", function (e) { if (!J || J.fini) return; var l = lieuSous(e.clientX, e.clientY); if (l) { e.preventDefault(); aller(l); } });
  [].forEach.call(document.querySelectorAll(".jeu-v"), function (b) {
    b.addEventListener("click", function () { if (!J) return; J.lieux.forEach(function (l) { if (l.b === b) aller(l); }); });
  });
  document.addEventListener("keydown", function (e) {
    if (!J || J.fini || $("jeu-partie").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (/^[0-9]$/.test(k) || k === "d" || k === "D") {
      var n = k === "d" || k === "D" ? 0 : +k, l = J.lieux.filter(function (x) { return x.num === n; })[0];
      if (l) { e.preventDefault(); aller(l); }
    } else if (k === "p" || k === "P" || k === "Escape") { e.preventDefault(); pause(); }
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(true); });
  $("jeu-jouer").addEventListener("click", demarrer);
  $("jeu-rejouer").addEventListener("click", demarrer);
  $("jeu-pause").addEventListener("click", function () { pause(); });
  $("jeu-png").addEventListener("click", telecharger);
  $("jeu-partager").addEventListener("click", partager);
  $("jeu-copier").addEventListener("click", copier);
})();
