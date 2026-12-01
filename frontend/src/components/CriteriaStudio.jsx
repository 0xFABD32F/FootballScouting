import { Fragment, useState } from "react";
import { MODELES_SCOUTING, VARIABLES_DEFAUT } from "../constants";
import {
  cleCombinaison,
  genererReglesComposantes,
  listerCombinaisons,
  partitionRuspini,
  slugifyKey,
  validerEnsembles,
  verifierCompletudeCombinaisons,
} from "../fuzzyMath";
import IntervalEditor from "./IntervalEditor";

const DEFAUT_KEYS = new Set(VARIABLES_DEFAUT.map((v) => v.key));

function trouverNoeudParChemin(variables, chemin) {
  if (!chemin || chemin.length === 0) return { noeud: variables[0] || null, ancetres: [] };
  let courant = variables.find((v) => v.key === chemin[0]);
  if (!courant) return { noeud: variables[0] || null, ancetres: [] };
  const ancetres = [courant];
  for (let i = 1; i < chemin.length; i++) {
    const enfant = (courant.composantes || []).find((c) => c.key === chemin[i]);
    if (!enfant) break;
    courant = enfant;
    ancetres.push(courant);
  }
  return { noeud: courant, ancetres };
}

function majNoeudParChemin(liste, chemin, transform) {
  const [tete, ...reste] = chemin;
  return liste.map((item) => {
    if (item.key !== tete) return item;
    if (reste.length === 0) return transform(item);
    return {
      ...item,
      composantes: majNoeudParChemin(item.composantes || [], reste, transform),
    };
  });
}

function supprimerNoeudParChemin(liste, chemin) {
  const [tete, ...reste] = chemin;
  if (reste.length === 0) {
    return liste.filter((item) => item.key !== tete);
  }
  return liste.map((item) =>
    item.key === tete
      ? { ...item, composantes: supprimerNoeudParChemin(item.composantes || [], reste) }
      : item
  );
}

function compterComposantesRecursif(noeud) {
  const directs = noeud.composantes || [];
  return directs.reduce((acc, c) => acc + 1 + compterComposantesRecursif(c), 0);
}

function ArbreNavigation({ noeuds, prefixe = [], profondeur = 0, cheminActif, modeCreation, onSelect }) {
  return noeuds.map((n) => {
    const chemin = [...prefixe, n.key];
    const estSelectionne =
      !modeCreation &&
      cheminActif.length === chemin.length &&
      cheminActif.every((k, i) => k === chemin[i]);
    const nbDirects = (n.composantes || []).length;
    const nbSubRegles = (n.sub_regles || []).length;

    return (
      <Fragment key={chemin.join(".")}>
        <button
          type="button"
          className={`criteria-nav-item ${estSelectionne ? "is-selected" : ""}`}
          style={{ paddingInlineStart: 10 + profondeur * 16 }}
          onClick={() => onSelect(chemin)}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: profondeur === 0 ? 600 : 500, fontSize: profondeur === 0 ? "0.9rem" : "0.84rem" }}>
              {profondeur > 0 ? "↳ " : ""}
              {n.label}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--chalk-muted)", fontVariantNumeric: "tabular-nums" }}>
              {n.min} à {n.max} {n.unit}
              {nbDirects > 0 ? ` · ${nbDirects} comp. · ${nbSubRegles} règle${nbSubRegles > 1 ? "s" : ""}` : ""}
            </div>
          </div>
          <span style={{ fontSize: "0.73rem", color: nbDirects > 0 ? "var(--sub-fis-cyan)" : "var(--chalk-dim)", flexShrink: 0 }}>
            {nbDirects > 0
              ? "Sous-SIF"
              : profondeur > 0
              ? "Composante"
              : DEFAUT_KEYS.has(n.key)
              ? "Standard"
              : "Ajouté"}
          </span>
        </button>

        {nbDirects > 0 && (
          <ArbreNavigation
            noeuds={n.composantes}
            prefixe={chemin}
            profondeur={profondeur + 1}
            cheminActif={cheminActif}
            modeCreation={modeCreation}
            onSelect={onSelect}
          />
        )}
      </Fragment>
    );
  });
}

export default function CriteriaStudio({
  variables,
  setVariables,
  selectedPath,
  setSelectedPath,
  onResetDefaults,
}) {
  const [modeCreation, setModeCreation] = useState(false);
  const [nouvelleEntree, setNouvelleEntree] = useState(() => creerBrouillon());
  const [erreurCreation, setErreurCreation] = useState("");

  const [ajoutCompOuvert, setAjoutCompOuvert] = useState(false);
  const [nouvelleComp, setNouvelleComp] = useState(() => creerBrouillon(true));
  const [erreurComp, setErreurComp] = useState("");

  // Constructeur de règle pour le sous-SIF du nœud sélectionné
  const [subVar1, setSubVar1] = useState("");
  const [subEns1, setSubEns1] = useState("eleve");
  const [subVar2, setSubVar2] = useState("");
  const [subEns2, setSubEns2] = useState("eleve");
  const [subVar3, setSubVar3] = useState("");
  const [subEns3, setSubEns3] = useState("eleve");
  const [subAlors, setSubAlors] = useState("eleve");
  const [subPoids, setSubPoids] = useState(1.0);

  const { noeud: selection, ancetres } = trouverNoeudParChemin(variables, selectedPath);
  const cheminReel = ancetres.map((a) => a.key);
  const estRacine = cheminReel.length <= 1;

  function creerBrouillon(estComposante = false) {
    return {
      label: "",
      court: "",
      unit: estComposante ? "" : "/100",
      min: 0,
      max: 100,
      poids: estComposante ? 1.0 : 0.85,
      inverser: false,
      ensembles: partitionRuspini(0, 100, false),
    };
  }

  function majSelection(patch) {
    if (!selection) return;
    setVariables((prev) =>
      majNoeudParChemin(prev, cheminReel, (item) => ({ ...item, ...patch }))
    );
  }

  function changerBornes(nouveauMin, nouveauMax) {
    if (!selection) return;
    const minVal = Number(nouveauMin);
    const maxVal = Number(nouveauMax);
    if (Number.isNaN(minVal) || Number.isNaN(maxVal)) return;
    const patch = { min: minVal, max: maxVal };
    if (maxVal > minVal) {
      patch.ensembles = partitionRuspini(minVal, maxVal, Boolean(selection.inverser));
    }
    majSelection(patch);
  }

  function ajouterModele(modele) {
    if (variables.some((v) => v.key === modele.key)) {
      setSelectedPath([modele.key]);
      setModeCreation(false);
      return;
    }
    const clone = JSON.parse(JSON.stringify(modele));
    setVariables((prev) => [...prev, clone]);
    setSelectedPath([clone.key]);
    setModeCreation(false);
  }

  function creerEntreePersonnalisee(e) {
    e.preventDefault();
    const label = nouvelleEntree.label.trim();
    if (!label) {
      setErreurCreation("Indiquez un nom pour la nouvelle entrée.");
      return;
    }
    if (nouvelleEntree.max <= nouvelleEntree.min) {
      setErreurCreation("La borne maximale doit dépasser la borne minimale.");
      return;
    }
    const verif = validerEnsembles(
      nouvelleEntree.ensembles,
      nouvelleEntree.min,
      nouvelleEntree.max
    );
    if (!verif.valide) {
      setErreurCreation(verif.erreurs[0]);
      return;
    }

    let key = slugifyKey(label);
    let suffix = 2;
    while (variables.some((v) => v.key === key)) {
      key = `${slugifyKey(label)}_${suffix++}`;
    }

    const entree = {
      key,
      label,
      court: nouvelleEntree.court.trim() || label.slice(0, 14),
      unit: nouvelleEntree.unit.trim(),
      min: Number(nouvelleEntree.min),
      max: Number(nouvelleEntree.max),
      poids: Number(nouvelleEntree.poids) || 0.85,
      ensembles: nouvelleEntree.ensembles,
      composantes: [],
      sub_regles: [],
    };

    setVariables((prev) => [...prev, entree]);
    setSelectedPath([key]);
    setModeCreation(false);
    setErreurCreation("");
    setNouvelleEntree(creerBrouillon());
  }

  function supprimerSelection() {
    if (!selection) return;
    if (estRacine && variables.length <= 1) return;
    const parentChemin = cheminReel.slice(0, -1);
    setVariables((prev) => supprimerNoeudParChemin(prev, cheminReel));
    if (parentChemin.length > 0) {
      setSelectedPath(parentChemin);
    } else {
      const restant = variables.find((v) => v.key !== selection.key);
      if (restant) setSelectedPath([restant.key]);
    }
  }

  function ajouterComposante(e) {
    e.preventDefault();
    if (!selection) return;
    const label = nouvelleComp.label.trim();
    if (!label) {
      setErreurComp("Indiquez un nom pour la composante.");
      return;
    }
    if (nouvelleComp.max <= nouvelleComp.min) {
      setErreurComp("La borne maximale doit dépasser la borne minimale.");
      return;
    }
    const verif = validerEnsembles(
      nouvelleComp.ensembles,
      nouvelleComp.min,
      nouvelleComp.max
    );
    if (!verif.valide) {
      setErreurComp(verif.erreurs[0]);
      return;
    }

    const compsExistantes = selection.composantes || [];
    let key = slugifyKey(label);
    let suffix = 2;
    while (compsExistantes.some((c) => c.key === key)) {
      key = `${slugifyKey(label)}_${suffix++}`;
    }

    const comp = {
      key,
      label,
      unit: nouvelleComp.unit.trim(),
      min: Number(nouvelleComp.min),
      max: Number(nouvelleComp.max),
      poids: Number(nouvelleComp.poids) || 1.0,
      inverser: Boolean(nouvelleComp.inverser),
      ensembles: nouvelleComp.ensembles,
      composantes: [],
      sub_regles: [],
    };

    majSelection({
      composantes: [...compsExistantes, comp],
      sub_regles: selection.sub_regles || [],
    });
    setAjoutCompOuvert(false);
    setErreurComp("");
    setNouvelleComp(creerBrouillon(true));
  }

  function ajouterSubRegle(e) {
    e.preventDefault();
    if (!selection) return;
    const comps = selection.composantes || [];
    if (comps.length === 0) return;

    const compKeys = new Set(comps.map((c) => c.key));
    const k1 = subVar1 && compKeys.has(subVar1) ? subVar1 : comps[0].key;
    const si = { [k1]: subEns1 };
    if (subVar2 && subVar2 !== k1 && compKeys.has(subVar2)) {
      si[subVar2] = subEns2;
    }
    if (subVar3 && subVar3 !== k1 && subVar3 !== subVar2 && compKeys.has(subVar3)) {
      si[subVar3] = subEns3;
    }

    const existantes = selection.sub_regles || [];
    const nouvelle = {
      id: `S${existantes.length + 1}_${Date.now().toString().slice(-3)}`,
      groupe: `SIF ${selection.label}`,
      si,
      alors: subAlors,
      poids: Math.min(1, Math.max(0.1, Number(subPoids) || 1.0)),
    };
    majSelection({ sub_regles: [...existantes, nouvelle] });
  }

  function definirCombinaison(si, alors) {
    if (!selection) return;
    const comps = selection.composantes || [];
    const cleCible = cleCombinaison(si, comps);
    const existantes = selection.sub_regles || [];
    let trouve = false;
    const maj = existantes.map((r) => {
      if (
        Object.keys(r.si || {}).length === comps.length &&
        cleCombinaison(r.si, comps) === cleCible
      ) {
        trouve = true;
        return { ...r, alors };
      }
      return r;
    });
    if (!trouve) {
      maj.push({
        id: `S${maj.length + 1}`,
        groupe: `SIF ${selection.label}`,
        si,
        alors,
        poids: 1.0,
      });
    }
    majSelection({ sub_regles: maj });
  }

  function completerManquantesParDefaut() {
    if (!selection) return;
    const comps = selection.composantes || [];
    if (comps.length === 0) return;
    const suggestions = genererReglesComposantes(comps, `SIF ${selection.label}`);
    const existantes = selection.sub_regles || [];
    const deja = new Set(
      existantes
        .filter((r) => Object.keys(r.si || {}).length === comps.length)
        .map((r) => cleCombinaison(r.si, comps))
    );
    const ajouts = suggestions.filter((s) => !deja.has(cleCombinaison(s.si, comps)));
    const fusion = [...existantes, ...ajouts].map((r, idx) => ({
      ...r,
      id: `S${idx + 1}`,
    }));
    majSelection({ sub_regles: fusion });
  }

  function viderSubRegles() {
    if (!selection) return;
    majSelection({ sub_regles: [] });
  }

  const compsDirectes = selection?.composantes || [];
  const subRegles = selection?.sub_regles || [];
  const compLabelsMap = Object.fromEntries(compsDirectes.map((c) => [c.key, c.label]));
  const compKeysSet = new Set(compsDirectes.map((c) => c.key));
  const completude = verifierCompletudeCombinaisons(compsDirectes, subRegles);
  const toutesCombinaisons = listerCombinaisons(compsDirectes);
  const mapReglesParCle = Object.fromEntries(
    subRegles
      .filter((r) => Object.keys(r.si || {}).length === compsDirectes.length)
      .map((r) => [cleCombinaison(r.si, compsDirectes), r])
  );

  return (
    <div className="studio-workspace">
      {/* Colonne gauche : arbre récursif des critères et composantes */}
      <aside className="report-stack" aria-label="Arborescence des critères">
        <div className="glass-sheet">
          <div className="sheet-head">
            <h2>Critères et composantes</h2>
            <button type="button" className="btn-text" onClick={onResetDefaults}>
              Réinitialiser
            </button>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: "100%", marginBottom: 14 }}
            onClick={() => {
              setModeCreation(true);
              setErreurCreation("");
            }}
          >
            Ajouter une entrée
          </button>

          <div className="criteria-nav-list">
            <ArbreNavigation
              noeuds={variables}
              cheminActif={cheminReel}
              modeCreation={modeCreation}
              onSelect={(chemin) => {
                setModeCreation(false);
                setAjoutCompOuvert(false);
                setSelectedPath(chemin);
              }}
            />
          </div>

          <hr className="section-rule" />
          <h3 style={{ fontSize: "0.92rem", marginBottom: 6 }}>Modèles prêts à ajouter</h3>
          <p className="sheet-lead" style={{ marginBottom: 10 }}>
            Critères additionnels pré-étalonnés pour l'ailier droit.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {MODELES_SCOUTING.map((m) => {
              const dejaActif = variables.some((v) => v.key === m.key);
              return (
                <button
                  type="button"
                  key={m.key}
                  className={`btn-secondary ${dejaActif ? "is-active" : ""}`}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}
                  onClick={() => ajouterModele(m)}
                >
                  <span>
                    <strong style={{ display: "block", fontSize: "0.85rem" }}>{m.label}</strong>
                    {m.composantes.length > 0 && (
                      <small style={{ color: "var(--chalk-muted)", fontSize: "0.74rem" }}>
                        {m.composantes.map((c) => c.label).join(", ")}
                      </small>
                    )}
                  </span>
                  <span>{dejaActif ? "Actif" : "Ajouter"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Colonne droite : Création OU Édition du nœud (entrée ou composante) + ses sous-composantes + ses règles de sous-SIF */}
      <div className="report-stack">
        {modeCreation ? (
          <form className="glass-sheet" onSubmit={creerEntreePersonnalisee}>
            <div className="sheet-head">
              <h2>Nouvelle entrée pour l'ailier droit</h2>
              <button type="button" className="btn-text" onClick={() => setModeCreation(false)}>
                Annuler
              </button>
            </div>
            <p className="sheet-lead">
              Définissez le domaine de l'entrée et ses intervalles d'appartenance complémentaires. Vous pourrez ensuite lui ajouter des composantes et ses règles internes.
            </p>

            <div className="form-grid-2">
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-label">Nom de l'entrée</label>
                <input
                  id="new-label"
                  type="text"
                  placeholder="Ex. Accélération, Vision du jeu"
                  value={nouvelleEntree.label}
                  onChange={(e) => setNouvelleEntree({ ...nouvelleEntree, label: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-court">Nom court</label>
                <input
                  id="new-court"
                  type="text"
                  placeholder="Ex. Accél."
                  value={nouvelleEntree.court}
                  onChange={(e) => setNouvelleEntree({ ...nouvelleEntree, court: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-min">Minimum</label>
                <input
                  id="new-min"
                  type="number"
                  step="any"
                  value={nouvelleEntree.min}
                  onChange={(e) => {
                    const minVal = Number(e.target.value);
                    setNouvelleEntree((prev) => ({
                      ...prev,
                      min: minVal,
                      ensembles:
                        prev.max > minVal
                          ? partitionRuspini(minVal, prev.max, prev.inverser)
                          : prev.ensembles,
                    }));
                  }}
                />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-max">Maximum</label>
                <input
                  id="new-max"
                  type="number"
                  step="any"
                  value={nouvelleEntree.max}
                  onChange={(e) => {
                    const maxVal = Number(e.target.value);
                    setNouvelleEntree((prev) => ({
                      ...prev,
                      max: maxVal,
                      ensembles:
                        maxVal > prev.min
                          ? partitionRuspini(prev.min, maxVal, prev.inverser)
                          : prev.ensembles,
                    }));
                  }}
                />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-unit">Unité et poids</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  <input
                    id="new-unit"
                    type="text"
                    placeholder="Unité"
                    value={nouvelleEntree.unit}
                    onChange={(e) => setNouvelleEntree({ ...nouvelleEntree, unit: e.target.value })}
                  />
                  <input
                    type="number"
                    aria-label="Poids"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={nouvelleEntree.poids}
                    onChange={(e) => setNouvelleEntree({ ...nouvelleEntree, poids: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            <hr className="section-rule" />
            <h3 style={{ marginBottom: 8 }}>Fonction d'appartenance de l'entrée</h3>

            <IntervalEditor
              ensembles={nouvelleEntree.ensembles}
              min={Number(nouvelleEntree.min)}
              max={Number(nouvelleEntree.max)}
              unit={nouvelleEntree.unit}
              inverser={nouvelleEntree.inverser}
              onToggleInverser={(inv) => setNouvelleEntree((prev) => ({ ...prev, inverser: inv }))}
              onChange={(ens) => setNouvelleEntree((prev) => ({ ...prev, ensembles: ens }))}
            />

            {erreurCreation && <div className="alert-box error" role="alert">{erreurCreation}</div>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <button type="button" className="btn-secondary" onClick={() => setModeCreation(false)}>
                Annuler
              </button>
              <button type="submit" className="btn-primary">
                Ajouter l'entrée
              </button>
            </div>
          </form>
        ) : selection ? (
          <>
            <div className="glass-sheet">
              {/* Fil d'Ariane pour naviguer dans l'arbre récursif des composantes */}
              {ancetres.length > 1 && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 6,
                    fontSize: "0.82rem",
                    color: "var(--chalk-muted)",
                    marginBottom: 10,
                  }}
                >
                  {ancetres.map((a, idx) => {
                    const cible = ancetres.slice(0, idx + 1).map((x) => x.key);
                    const estDernier = idx === ancetres.length - 1;
                    return (
                      <Fragment key={cible.join(".")}>
                        {idx > 0 && <span>/</span>}
                        {estDernier ? (
                          <strong style={{ color: "var(--whistle-gold)" }}>{a.label}</strong>
                        ) : (
                          <button
                            type="button"
                            className="btn-text"
                            style={{ padding: "2px 6px", minHeight: "auto" }}
                            onClick={() => setSelectedPath(cible)}
                          >
                            {a.label}
                          </button>
                        )}
                      </Fragment>
                    );
                  })}
                </div>
              )}

              <div className="sheet-head">
                <div>
                  <h2>
                    {selection.label}
                    {!estRacine && (
                      <span style={{ fontSize: "0.8rem", fontWeight: 400, color: "var(--sub-fis-cyan)", marginInlineStart: 10 }}>
                        Composante niveau {ancetres.length - 1}
                      </span>
                    )}
                  </h2>
                  <span style={{ fontSize: "0.78rem", color: "var(--chalk-muted)" }}>
                    Identifiant : <code>{selection.key}</code>
                    {compterComposantesRecursif(selection) > 0 &&
                      ` · ${compterComposantesRecursif(selection)} sous-composante(s) au total`}
                  </span>
                </div>
                {(!estRacine || variables.length > 1) && (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={supprimerSelection}
                  >
                    {estRacine ? "Retirer ce critère" : "Supprimer cette composante"}
                  </button>
                )}
              </div>

              <div className="form-grid-3">
                <div>
                  <label className="field-label" htmlFor="edit-label">Libellé</label>
                  <input
                    id="edit-label"
                    type="text"
                    value={selection.label}
                    onChange={(e) => majSelection({ label: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="edit-unit">
                    {estRacine ? "Nom court et unité" : "Unité"}
                  </label>
                  {estRacine ? (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 78px", gap: 6 }}>
                      <input
                        id="edit-court"
                        type="text"
                        aria-label="Nom court"
                        value={selection.court || ""}
                        onChange={(e) => majSelection({ court: e.target.value })}
                      />
                      <input
                        id="edit-unit"
                        type="text"
                        aria-label="Unité"
                        value={selection.unit || ""}
                        onChange={(e) => majSelection({ unit: e.target.value })}
                      />
                    </div>
                  ) : (
                    <input
                      id="edit-unit"
                      type="text"
                      value={selection.unit || ""}
                      onChange={(e) => majSelection({ unit: e.target.value })}
                    />
                  )}
                </div>
                <div>
                  <label className="field-label" htmlFor="edit-poids">
                    Poids : {Math.round((selection.poids ?? 1) * 100)} %
                  </label>
                  <input
                    id="edit-poids"
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={selection.poids ?? 1}
                    onChange={(e) => majSelection({ poids: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: 12 }}>
                <div>
                  <label className="field-label" htmlFor="edit-min">Borne minimale</label>
                  <input
                    id="edit-min"
                    type="number"
                    step="any"
                    value={selection.min}
                    onChange={(e) => changerBornes(e.target.value, selection.max)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="edit-max">Borne maximale</label>
                  <input
                    id="edit-max"
                    type="number"
                    step="any"
                    value={selection.max}
                    onChange={(e) => changerBornes(selection.min, e.target.value)}
                  />
                </div>
              </div>

              <hr className="section-rule" />
              <h3 style={{ marginBottom: 8 }}>Fonction d'appartenance de « {selection.label} »</h3>

              <IntervalEditor
                ensembles={selection.ensembles}
                min={selection.min}
                max={selection.max}
                unit={selection.unit}
                inverser={!estRacine ? Boolean(selection.inverser) : undefined}
                onToggleInverser={!estRacine ? (inv) => majSelection({ inverser: inv }) : undefined}
                onChange={(ens) => majSelection({ ensembles: ens })}
              />

              <hr className="section-rule" />

              {/* Sous-composantes directes (récursif à l'infini) */}
              <div>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
                  <div>
                    <h3 style={{ color: "var(--sub-fis-cyan)" }}>
                      Composantes de « {selection.label} » ({compsDirectes.length})
                    </h3>
                    <p className="sheet-lead" style={{ marginBottom: 0, marginTop: 4 }}>
                      Ajoutez des composantes à ce critère ; vous pouvez ensuite ouvrir chacune d'elles pour répéter le processus et y ajouter ses propres sous-composantes.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setAjoutCompOuvert(!ajoutCompOuvert);
                      setErreurComp("");
                    }}
                  >
                    {ajoutCompOuvert ? "Fermer l'ajout" : "Ajouter une composante"}
                  </button>
                </div>

                {ajoutCompOuvert && (
                  <form
                    onSubmit={ajouterComposante}
                    style={{
                      marginTop: 14,
                      paddingTop: 14,
                      borderTop: "1px solid var(--chalk-line)",
                    }}
                  >
                    <h4 style={{ fontSize: "0.92rem", marginBottom: 10 }}>
                      Nouvelle composante de « {selection.label} »
                    </h4>
                    <div className="form-grid-3">
                      <div style={{ marginBottom: 10 }}>
                        <label className="field-label" htmlFor="comp-label">Nom de la composante</label>
                        <input
                          id="comp-label"
                          type="text"
                          placeholder="Ex. Explosivité au départ"
                          value={nouvelleComp.label}
                          onChange={(e) => setNouvelleComp({ ...nouvelleComp, label: e.target.value })}
                        />
                      </div>
                      <div style={{ marginBottom: 10 }}>
                        <label className="field-label" htmlFor="comp-unit">Unité</label>
                        <input
                          id="comp-unit"
                          type="text"
                          placeholder="km/h, s, m, /100"
                          value={nouvelleComp.unit}
                          onChange={(e) => setNouvelleComp({ ...nouvelleComp, unit: e.target.value })}
                        />
                      </div>
                      <div style={{ marginBottom: 10 }}>
                        <label className="field-label" htmlFor="comp-poids">
                          Poids : {Math.round(nouvelleComp.poids * 100)} %
                        </label>
                        <input
                          id="comp-poids"
                          type="range"
                          min="0.1"
                          max="1"
                          step="0.05"
                          value={nouvelleComp.poids}
                          onChange={(e) => setNouvelleComp({ ...nouvelleComp, poids: Number(e.target.value) })}
                        />
                      </div>
                    </div>

                    <div className="form-grid-2" style={{ marginBottom: 12 }}>
                      <div>
                        <label className="field-label" htmlFor="comp-min">Minimum</label>
                        <input
                          id="comp-min"
                          type="number"
                          step="any"
                          value={nouvelleComp.min}
                          onChange={(e) => {
                            const minVal = Number(e.target.value);
                            setNouvelleComp((prev) => ({
                              ...prev,
                              min: minVal,
                              ensembles:
                                prev.max > minVal
                                  ? partitionRuspini(minVal, prev.max, prev.inverser)
                                  : prev.ensembles,
                            }));
                          }}
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="comp-max">Maximum</label>
                        <input
                          id="comp-max"
                          type="number"
                          step="any"
                          value={nouvelleComp.max}
                          onChange={(e) => {
                            const maxVal = Number(e.target.value);
                            setNouvelleComp((prev) => ({
                              ...prev,
                              max: maxVal,
                              ensembles:
                                maxVal > prev.min
                                  ? partitionRuspini(prev.min, maxVal, prev.inverser)
                                  : prev.ensembles,
                            }));
                          }}
                        />
                      </div>
                    </div>

                    <IntervalEditor
                      ensembles={nouvelleComp.ensembles}
                      min={Number(nouvelleComp.min)}
                      max={Number(nouvelleComp.max)}
                      unit={nouvelleComp.unit}
                      inverser={nouvelleComp.inverser}
                      onToggleInverser={(inv) => setNouvelleComp((prev) => ({ ...prev, inverser: inv }))}
                      onChange={(ens) => setNouvelleComp((prev) => ({ ...prev, ensembles: ens }))}
                      hauteurGraph={165}
                    />

                    {erreurComp && <div className="alert-box error" role="alert">{erreurComp}</div>}
                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                      <button type="submit" className="btn-primary">Ajouter la composante</button>
                    </div>
                  </form>
                )}

                {compsDirectes.length === 0 ? (
                  <p className="sheet-lead" style={{ marginTop: 10, marginBottom: 0 }}>
                    Aucune composante définie : la valeur de « {selection.label} » est saisie directement.
                  </p>
                ) : (
                  <div style={{ marginTop: 12, borderTop: "1px solid var(--chalk-line)" }}>
                    {compsDirectes.map((comp) => {
                      const nbEnfants = (comp.composantes || []).length;
                      return (
                        <div key={comp.key} className="criterion-row">
                          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <div>
                              <strong style={{ fontSize: "0.9rem" }}>{comp.label}</strong>
                              <span className="criterion-range">
                                [{comp.min} à {comp.max} {comp.unit}]
                                {comp.inverser ? " — bas optimal" : ""}
                                {nbEnfants > 0 ? ` · ${nbEnfants} sous-composante(s)` : ""}
                              </span>
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => {
                                  setAjoutCompOuvert(false);
                                  setSelectedPath([...cheminReel, comp.key]);
                                }}
                              >
                                Ouvrir / sous-composantes
                              </button>
                              <button
                                type="button"
                                className="btn-danger"
                                onClick={() =>
                                  majSelection({
                                    composantes: compsDirectes.filter((c) => c.key !== comp.key),
                                    sub_regles: subRegles.filter(
                                      (r) => !Object.prototype.hasOwnProperty.call(r.si || {}, comp.key)
                                    ),
                                  })
                                }
                              >
                                Supprimer
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Section dédiée aux règles du sous-SIF impliquant TOUTES les combinaisons des composantes */}
            {compsDirectes.length > 0 && (
              <div className="glass-sheet">
                <div className="sheet-head">
                  <div>
                    <h2>
                      Règles du SIF « {selection.label} »
                    </h2>
                    <span style={{ fontSize: "0.8rem", color: completude.estComplet ? "var(--tier-high)" : "var(--whistle-gold)", fontVariantNumeric: "tabular-nums" }}>
                      {completude.applicable
                        ? `${completude.definies} / ${completude.totalAttendu} combinaisons définies`
                        : `${subRegles.length} règle(s) définie(s)`}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    <button type="button" className="btn-secondary" onClick={completerManquantesParDefaut}>
                      Compléter les manquantes
                    </button>
                    {subRegles.length > 0 && (
                      <button type="button" className="btn-text" onClick={viderSubRegles}>
                        Tout effacer
                      </button>
                    )}
                  </div>
                </div>

                <p className="sheet-lead">
                  Avec la valeur de ET sur {"{Faible, Moyen, Élevé}"}, définissez la sortie de « {selection.label} » pour chacune des combinaisons possibles de ses {compsDirectes.length} composante(s).
                </p>

                {!completude.estComplet && (
                  <div className="alert-box warn" role="status" style={{ marginBottom: 14 }}>
                    {completude.applicable
                      ? `Il manque ${completude.totalAttendu - completude.definies} combinaison(s) sur ${completude.totalAttendu}. Renseignez chaque cellule ci-dessous ou cliquez sur « Compléter les manquantes ».`
                      : `Ajoutez au moins une règle pour « ${selection.label} » avant d'évaluer un joueur.`}
                  </div>
                )}

                {compsDirectes.length === 2 ? (
                  <div className="table-wrap">
                    <table className="combo-matrix">
                      <thead>
                        <tr>
                          <th>
                            {compsDirectes[0].label} \ {compsDirectes[1].label}
                          </th>
                          {["faible", "moyen", "eleve"].map((n2) => (
                            <th key={n2}>
                              {compsDirectes[1].label} = {n2 === "eleve" ? "Élevé" : n2 === "moyen" ? "Moyen" : "Faible"}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {["faible", "moyen", "eleve"].map((n1) => (
                          <tr key={n1}>
                            <th>
                              {compsDirectes[0].label} = {n1 === "eleve" ? "Élevé" : n1 === "moyen" ? "Moyen" : "Faible"}
                            </th>
                            {["faible", "moyen", "eleve"].map((n2) => {
                              const si = {
                                [compsDirectes[0].key]: n1,
                                [compsDirectes[1].key]: n2,
                              };
                              const cle = cleCombinaison(si, compsDirectes);
                              const regleExistante = mapReglesParCle[cle];
                              const valAlors =
                                regleExistante?.alors === "excellent"
                                  ? "eleve"
                                  : regleExistante?.alors || "";

                              return (
                                <td key={cle}>
                                  <div className="tier-seg-group" role="group" aria-label={`${compsDirectes[0].label} ${n1} et ${compsDirectes[1].label} ${n2}`}>
                                    {[
                                      { k: "faible", lbl: "F" },
                                      { k: "moyen", lbl: "M" },
                                      { k: "eleve", lbl: "É" },
                                    ].map((opt) => (
                                      <button
                                        key={opt.k}
                                        type="button"
                                        className={`tier-seg-btn ${valAlors === opt.k ? `is-${opt.k}` : ""}`}
                                        onClick={() => definirCombinaison(si, opt.k)}
                                        aria-pressed={valAlors === opt.k}
                                        title={`Définir « ${selection.label} » à ${opt.k === "eleve" ? "Élevé" : opt.k}`}
                                      >
                                        {opt.lbl}
                                      </button>
                                    ))}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : compsDirectes.length <= 4 ? (
                  <div className="table-wrap" style={{ maxHeight: 440, overflowY: "auto" }}>
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          {compsDirectes.map((c) => (
                            <th key={c.key}>{c.label}</th>
                          ))}
                          <th>ALORS {selection.label}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {toutesCombinaisons.map((combo, idx) => {
                          const regleExistante = mapReglesParCle[combo.cle];
                          const valAlors =
                            regleExistante?.alors === "excellent"
                              ? "eleve"
                              : regleExistante?.alors || "";
                          return (
                            <tr key={combo.cle}>
                              <td><code>{idx + 1}</code></td>
                              {compsDirectes.map((c) => {
                                const niv = combo.si[c.key];
                                return (
                                  <td key={c.key}>
                                    <span className={`status-tag ${niv === "eleve" ? "excellent" : niv}`}>
                                      {niv === "eleve" ? "Élevé" : niv === "moyen" ? "Moyen" : "Faible"}
                                    </span>
                                  </td>
                                );
                              })}
                              <td style={{ minWidth: 165 }}>
                                <div className="tier-seg-group" role="group" aria-label={`Combinaison ${idx + 1}`}>
                                  {[
                                    { k: "faible", lbl: "Faible" },
                                    { k: "moyen", lbl: "Moyen" },
                                    { k: "eleve", lbl: "Élevé" },
                                  ].map((opt) => (
                                    <button
                                      key={opt.k}
                                      type="button"
                                      className={`tier-seg-btn ${valAlors === opt.k ? `is-${opt.k}` : ""}`}
                                      onClick={() => definirCombinaison(combo.si, opt.k)}
                                      aria-pressed={valAlors === opt.k}
                                    >
                                      {opt.lbl}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={ajouterSubRegle}
                      style={{
                        paddingBottom: 14,
                        borderBottom: "1px solid var(--chalk-line)",
                        marginBottom: 14,
                      }}
                    >
                      <div className="form-grid-3" style={{ marginBottom: 10 }}>
                        <div>
                          <label className="field-label" htmlFor="sr-v1">SI composante 1</label>
                          <select
                            id="sr-v1"
                            value={subVar1 && compKeysSet.has(subVar1) ? subVar1 : compsDirectes[0].key}
                            onChange={(e) => setSubVar1(e.target.value)}
                          >
                            {compsDirectes.map((c) => (
                              <option key={c.key} value={c.key}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="field-label" htmlFor="sr-e1">EST</label>
                          <select id="sr-e1" value={subEns1} onChange={(e) => setSubEns1(e.target.value)}>
                            <option value="faible">Faible</option>
                            <option value="moyen">Moyen</option>
                            <option value="eleve">Élevé</option>
                          </select>
                        </div>
                        <div>
                          <label className="field-label" htmlFor="sr-alors">ALORS {selection.label}</label>
                          <select id="sr-alors" value={subAlors} onChange={(e) => setSubAlors(e.target.value)}>
                            <option value="eleve">Élevé</option>
                            <option value="moyen">Moyen</option>
                            <option value="faible">Faible</option>
                          </select>
                        </div>
                      </div>
                      <div className="form-grid-3" style={{ marginBottom: 10 }}>
                        <div>
                          <label className="field-label" htmlFor="sr-v2">ET composante 2 (opt.)</label>
                          <select id="sr-v2" value={subVar2} onChange={(e) => setSubVar2(e.target.value)}>
                            <option value="">Aucune</option>
                            {compsDirectes.map((c) => (
                              <option key={c.key} value={c.key}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="field-label" htmlFor="sr-e2">EST</label>
                          <select id="sr-e2" value={subEns2} onChange={(e) => setSubEns2(e.target.value)} disabled={!subVar2}>
                            <option value="faible">Faible</option>
                            <option value="moyen">Moyen</option>
                            <option value="eleve">Élevé</option>
                          </select>
                        </div>
                        <div>
                          <label className="field-label" htmlFor="sr-poids">Poids</label>
                          <input
                            id="sr-poids"
                            type="number"
                            min="0.1"
                            max="1"
                            step="0.1"
                            value={subPoids}
                            onChange={(e) => setSubPoids(e.target.value)}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button type="submit" className="btn-primary">
                          Ajouter la règle à « {selection.label} »
                        </button>
                      </div>
                    </form>

                    {subRegles.length > 0 && (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Conditions (SI)</th>
                              <th>Conclusion</th>
                              <th className="num">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subRegles.map((r) => (
                              <tr key={r.id}>
                                <td><code>{r.id}</code></td>
                                <td style={{ color: "var(--chalk-muted)" }}>
                                  {Object.entries(r.si || {})
                                    .map(([k, ens]) => `${compLabelsMap[k] || k} = ${ens}`)
                                    .join(" ET ")}
                                </td>
                                <td>
                                  <span className={`status-tag ${r.alors === "eleve" ? "excellent" : r.alors}`}>
                                    {r.alors === "eleve" ? "élevé" : r.alors}
                                  </span>
                                </td>
                                <td className="num">
                                  <button
                                    type="button"
                                    className="btn-danger"
                                    onClick={() =>
                                      majSelection({
                                        sub_regles: subRegles.filter((x) => x.id !== r.id),
                                      })
                                    }
                                  >
                                    Supprimer
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
