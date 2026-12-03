(() => {
  const bloc = document.querySelector(".rev-choix");
  const choix = document.getElementById("rev-fiche");
  const lien = document.getElementById("rev-lien");
  const statut = document.getElementById("rev-statut");
  if (!bloc || !choix || !lien) return;
  const mail = bloc.getAttribute("data-rev-mail");
  const objet = bloc.getAttribute("data-rev-objet");
  const slugs = Array.prototype.map.call(choix.options, (o) => o.value).filter(Boolean);
  const maj = () => {
    const s = choix.value;
    const sujet = s ? objet + " : " + s : objet;
    const fiche = s ? location.origin + "/vidangeur/" + s + "/" : "(adresse de votre fiche)";
    const corps = "Fiche : " + fiche + "\n\nVérification (liste de la préfecture)\n- N° d'agrément : \n- Nom de l'entreprise : \n- Commune du siège : \n\n"
      + "À ajouter ou corriger\n- Téléphone : \n- Site internet : \n- E-mail professionnel : \n- Communes servies : \n";
    lien.setAttribute("href", "mailto:" + mail + "?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(corps));
    if (statut) statut.textContent = s ? "Fiche choisie : " + choix.options[choix.selectedIndex].text : "";
  };
  let demande = "";
  try { demande = new URLSearchParams(location.search).get("fiche") || ""; } catch (e) { demande = ""; }
  if (/^[a-z0-9-]{1,100}$/.test(demande) && slugs.indexOf(demande) >= 0) choix.value = demande;
  choix.addEventListener("change", maj);
  maj();
})();
