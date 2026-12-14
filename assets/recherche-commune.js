(function () {
  var bloc = document.querySelector(".recherche-commune");
  if (!bloc || !window.fetch) return;
  var form = bloc.querySelector("form"), q = document.getElementById("rc-q");
  var statut = document.getElementById("rc-statut"), res = document.getElementById("rc-res");
  var data = null, attente = null, minuterie = null, MAX = 10;
  bloc.hidden = false;
  function cle(s) {
    s = String(s || "").replace(/[\u2019]/g, "'").replace(/\u0153/gi, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    s = s.replace(/[^a-z0-9]+/g, " ").trim();
    return s.replace(/\bst\b/g, "saint").replace(/\bste\b/g, "sainte");
  }
  function charger() {
    if (!attente) attente = fetch("/data/recherche-communes.json").then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then(function (j) {
      j.c.forEach(function (c) { c.k = cle(c[0]); });
      data = j; return j;
    });
    return attente;
  }
  function el(tag, texte, attrs) {
    var e = document.createElement(tag);
    if (texte) e.textContent = texte;
    for (var a in attrs || {}) e.setAttribute(a, attrs[a]);
    return e;
  }
  function lien(href, texte) { return el("a", texte, { href: href }); }
  function chercher(v) {
    var k = cle(v), chiffres = /^\d+$/.test(k.replace(/ /g, "")), out = [];
    if (chiffres) {
      k = k.replace(/ /g, "");
      data.c.forEach(function (c) { if (c[5] < 0 && c[2].split(" ").some(function (p) { return p.indexOf(k) === 0; })) out.push([c[2].indexOf(k) === 0 ? 0 : 1, c]); });
    } else {
      data.c.forEach(function (c) {
        var s = c.k === k ? 0 : c.k.indexOf(k) === 0 ? 1 : (" " + c.k).indexOf(" " + k) >= 0 ? 2 : c.k.indexOf(k) >= 0 ? 3 : -1;
        if (s >= 0) out.push([s + (c[5] >= 0 ? 0.5 : 0), c]);
      });
    }
    out.sort(function (a, b) { return a[0] - b[0] || (a[1].k < b[1].k ? -1 : a[1].k > b[1].k ? 1 : 0); });
    return { chiffres: chiffres, k: k, liste: out.map(function (x) { return x[1]; }) };
  }
  function blocVid(d, code) {
    var sec = el("section", "", { "class": "vid-proche", "data-vid-page": "recherche", "aria-labelledby": "vid-titre-recherche" });
    sec.appendChild(el("h2", "Liste officielle des vidangeurs agréés (préfecture)", { id: "vid-titre-recherche" }));
    var intro = el("p", "", { "class": "vid-intro" });
    intro.appendChild(document.createTextNode(d.nb + " entreprises agréées par la préfecture " + d.de + ", d'après la liste mise à jour le " + d.date + ". L'ordre est alphabétique uniquement."));
    sec.appendChild(intro);
    var liste = el("ul", "", { "class": "vid-liste" });
    (d.l || []).forEach(function (l) {
      var li = el("li"), nom = el("span", "", { "class": "vid-nom" });
      if (l[5]) {
        var aNom = el("a", "", { href: l[5] });
        aNom.appendChild(el("strong", l[0]));
        nom.appendChild(aNom);
      } else {
        nom.appendChild(el("strong", l[0]));
      }
      nom.appendChild(document.createTextNode(" · " + l[1]));
      li.appendChild(nom);
      var acts = el("span", "", { "class": "vid-acts" });
      if (l[3]) {
        acts.appendChild(el("a", l[4] ? ("Appeler " + l[4]) : "Appeler", { href: "tel:" + l[3], "data-evt-action": "tel" }));
      }
      if (l[2]) {
        acts.appendChild(el("a", "Site", { href: l[2], rel: "noopener noreferrer", "data-evt-action": "site" }));
      }
      if (l[5]) acts.appendChild(el("a", "Fiche", { href: l[5] }));
      else acts.appendChild(el("a", "Voir la liste", { href: d.url, "data-evt-action": "liste" }));
      li.appendChild(acts);
      liste.appendChild(li);
    });
    sec.appendChild(liste);
    var plus = el("p", "", { "class": "vid-plus" });
    plus.appendChild(el("a", "Voir les " + d.nb + " vidangeurs agréés " + d.de, { href: d.url, "data-evt-action": "liste" }));
    sec.appendChild(plus);
    var src = el("p", "Source : liste préfectorale " + d.de + ", mise à jour le " + d.date + ". En cas de différence, cette liste fait foi. La préfecture ne publie pas de téléphone : les numéros affichés, quand ils sont présents, ont été relevés le 1er décembre 2026 sur le site de l'entreprise ou une fiche publique où le nom et la commune concordent.", { "class": "mini" });
    sec.appendChild(src);
    if (data.correction) {
      var corr = el("p", "", { "class": "vid-corrige" });
      var mail = "mailto:" + data.correction + "?subject=" + encodeURIComponent("Correction de fiche vidangeur");
      corr.appendChild(el("a", "Vous êtes vidangeur ? Corrigez votre fiche", { href: mail }));
      sec.appendChild(corr);
    }
    return sec;
  }
  function ligne(c) {
    var li = el("li"), p = c[5] >= 0 ? data.c[c[5]] : c, d = data.deps[c[1]];
    li.appendChild(el("strong", c[0]));
    li.appendChild(document.createTextNode(" (" + (c[5] >= 0 ? "commune déléguée ou associée, rattachée à " + p[0] + ", " : "") + c[2].split(" ").join(", ") + ", " + d.nom + ") : "));
    if (p[3]) li.appendChild(lien(p[3], "vidange de fosse septique à " + p[0]));
    else {
      if (p[4] >= 0) {
        li.appendChild(lien(data.spanc[p[4]][1], "SPANC : " + data.spanc[p[4]][0]));
        li.appendChild(document.createTextNode(" · "));
      }
      li.appendChild(lien(d.vid, "vidangeurs agréés " + d.de));
    }
    return li;
  }
  function afficher(soumis) {
    var v = q.value.trim();
    res.textContent = "";
    if (cle(v).length < 2) { statut.textContent = soumis ? "Saisissez au moins 2 caractères : nom de la commune ou code postal." : ""; return; }
    charger().then(function () {
      if (q.value.trim() !== v) return;
      var r = chercher(v), n = r.liste.length;
      if (!n) {
        statut.textContent = r.chiffres && r.k.length === 5 && !/^(60|27|80)/.test(r.k)
          ? "Ce code postal n'est pas dans l'Oise, l'Eure ou la Somme, les trois départements couverts par ce site."
          : "Aucune commune de l'Oise, de l'Eure ou de la Somme ne correspond à « " + v + " ». Vérifiez l'orthographe ou saisissez le code postal.";
        return;
      }
      statut.textContent = n + (n > 1 ? " communes trouvées" : " commune trouvée") + (n > MAX ? " ; les " + MAX + " premières sont affichées, précisez la saisie." : ".");
      var ul = el("ul", "", { "class": "liens" });
      r.liste.slice(0, MAX).forEach(function (c) { ul.appendChild(ligne(c)); });
      res.appendChild(ul);
      var premier = r.liste[0], dvid = data.vid && data.vid[premier[1]];
      if (dvid) res.appendChild(blocVid(dvid, premier[1]));
    }).catch(function () {
      statut.textContent = "La recherche est indisponible pour le moment.";
    });
  }
  q.addEventListener("focus", function () { charger().catch(function () {}); }, { once: true });
  q.addEventListener("input", function () { clearTimeout(minuterie); minuterie = setTimeout(function () { afficher(false); }, 200); });
  form.addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(minuterie); afficher(true); });
})();
