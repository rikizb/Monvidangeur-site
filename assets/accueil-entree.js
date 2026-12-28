(() => {
  const CLE = "mv-commune";
  const carton = document.querySelector("div.entree");
  const form = carton ? carton.querySelector("form") : document.querySelector("form.entree, form.entree-form");
  const champ = document.getElementById("e-commune");
  if (form && champ) {
    let st = null;
    try { st = window.sessionStorage; st.getItem(CLE); } catch (e) { st = null; }
    if (st) {
      const garder = () => {
        const v = champ.value.replace(/\s+/g, " ").trim().slice(0, 80);
        try { if (v) st.setItem(CLE, v); else st.removeItem(CLE); } catch (e) {   }
      };
      if (!champ.value) { const v = st.getItem(CLE); if (v) champ.value = v; }
      champ.addEventListener("change", garder);
      form.addEventListener("submit", garder);
    }
  }

  if (form && champ) {
    let donnees = null, attente = null, minuteur = null;
    const zone = document.createElement("div");
    zone.id = "e-somme";
    zone.className = "mini";
    zone.setAttribute("role", "status");
    zone.hidden = true;
    champ.insertAdjacentElement("afterend", zone);
    const cle = (s) => String(s || "").replace(/[\u2019]/g, "'").replace(/\u0153/gi, "oe").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
      .replace(/\bst\b/g, "saint").replace(/\bste\b/g, "sainte");
    const charger = () => {
      if (!attente) attente = fetch("/data/recherche-communes.json").then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }).then((j) => { donnees = j; return j; });
      return attente;
    };

    const communesSomme = (v) => {
      const k = cle(v), chiffres = k.replace(/ /g, "");
      if (/^\d+$/.test(chiffres)) {
        if (!/^80/.test(chiffres)) return [];
        if (chiffres.length !== 5) return [];
        return donnees ? donnees.c.filter((c) => c[1] === "80" && c[2].split(" ").indexOf(chiffres) >= 0) : [];
      }
      if (!donnees || k.length < 2) return [];
      const exact = donnees.c.filter((c) => cle(c[0]) === k);
      if (!exact.length || exact.some((c) => c[1] !== "80")) return [];
      return exact;
    };
    const estSomme = (v) => {
      const chiffres = String(v || "").replace(/\s+/g, "");
      if (/^80\d{3}$/.test(chiffres)) return true;
      return communesSomme(v).length > 0;
    };
    const lien = (href, texte) => { const a = document.createElement("a"); a.href = href; a.textContent = texte; return a; };
    const afficherSomme = (v) => {
      const liste = communesSomme(v);
      zone.textContent = "";
      const noms = [...new Set(liste.map((c) => (c[5] >= 0 ? donnees.c[c[5]][0] : c[0])))];
      const intro = document.createElement("span");
      intro.textContent = (noms.length === 1 ? noms[0] + " (Somme)" : "Somme") + " : le simulateur vente ne couvre pas encore la Somme. ";
      zone.appendChild(intro);
      const vus = new Set();
      liste.forEach((c) => {
        const p = c[5] >= 0 ? donnees.c[c[5]] : c;
        if (p[4] >= 0 && !vus.has(p[4])) {
          vus.add(p[4]);
          const s = donnees.spanc[p[4]];
          zone.appendChild(document.createTextNode("SPANC : "));
          zone.appendChild(lien(s[1], s[0]));
          zone.appendChild(document.createTextNode(". "));
        }
      });
      const a = lien("/vidangeurs-agrees/somme/", "Vidangeurs agréés de la Somme");
      a.setAttribute("data-evt-action", "liste");
      zone.appendChild(a);
      zone.hidden = false;
    };
    const cacher = () => { zone.hidden = true; zone.textContent = ""; };
    const majSomme = () => {
      const v = champ.value.trim();
      if (!v) { cacher(); return; }
      charger().then(() => { if (champ.value.trim() === v) { if (estSomme(v)) afficherSomme(v); else cacher(); } }).catch(() => {});
    };
    champ.addEventListener("input", () => { clearTimeout(minuteur); minuteur = setTimeout(majSomme, 200); });
    champ.addEventListener("change", majSomme);
    if (champ.value.trim()) majSomme();
    form.addEventListener("submit", (e) => {
      const bouton = e.submitter;
      if (bouton && bouton.getAttribute("formaction")) return;
      const v = champ.value.trim();
      if (!v) return;
      const chiffres = v.replace(/\s+/g, "");
      const possible = /^80\d{3}$/.test(chiffres) || !/^\d+$/.test(chiffres);
      if (!possible) return;
      if (donnees) {
        if (estSomme(v)) { e.preventDefault(); afficherSomme(v); }
        return;
      }

      e.preventDefault();
      charger().then(() => {
        if (estSomme(v)) { afficherSomme(v); return; }

        window.location.href = "/controle-spanc/vente-immobiliere/?projet=vente";
      }).catch(() => {
        if (/^80\d{3}$/.test(chiffres)) { afficherSomme(v); return; }
        window.location.href = "/controle-spanc/vente-immobiliere/?projet=vente";
      });
    });
  }
  const bloc = document.querySelector(".vid-proche[data-vid-page='accueil']");
  if (!bloc) return;
  const montrer = (code) => {
    bloc.querySelectorAll(".vid-dep").forEach((el) => { el.hidden = el.getAttribute("data-vid-dep") !== code; });
    bloc.querySelectorAll("[data-vid-switch]").forEach((el) => {
      if (el.getAttribute("data-vid-switch") === code) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    });
  };
  bloc.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-vid-switch]");
    if (!b) return;
    e.preventDefault();
    montrer(b.getAttribute("data-vid-switch"));
  });
  if (!champ) return;
  const depDe = (v) => {
    const s = String(v || "").replace(/\s+/g, "");
    if (/^60\d{0,3}$/.test(s)) return "60";
    if (/^27\d{0,3}$/.test(s)) return "27";
    if (/^80\d{0,3}$/.test(s)) return "80";
    return null;
  };
  const maj = () => { const c = depDe(champ.value.trim()); if (c) montrer(c); };
  champ.addEventListener("input", maj);
  champ.addEventListener("change", maj);
  maj();
})();
