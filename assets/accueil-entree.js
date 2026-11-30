(() => {
  const CLE = "mv-commune";
  const form = document.querySelector("form.entree"), champ = document.getElementById("e-commune");
  if (!form || !champ) return;
  let st = null;
  try { st = window.sessionStorage; st.getItem(CLE); } catch (e) { st = null; }
  if (!st) return;
  const garder = () => {
    const v = champ.value.replace(/\s+/g, " ").trim().slice(0, 80);
    try { if (v) st.setItem(CLE, v); else st.removeItem(CLE); } catch (e) {   }
  };
  if (!champ.value) { const v = st.getItem(CLE); if (v) champ.value = v; }
  champ.addEventListener("change", garder);
  form.addEventListener("submit", garder);
})();
