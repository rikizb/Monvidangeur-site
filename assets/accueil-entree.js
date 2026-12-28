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
