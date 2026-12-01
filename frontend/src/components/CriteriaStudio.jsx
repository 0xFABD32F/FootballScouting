import { useState } from "react";
import { MODELES_SCOUTING, VARIABLES_DEFAUT } from "../constants";
import { partitionRuspini, slugifyKey, validerEnsembles } from "../fuzzyMath";
import IntervalEditor from "./IntervalEditor";

const DEFAUT_KEYS = new Set(VARIABLES_DEFAUT.map((v) => v.key));

export default function CriteriaStudio({
  variables,
  setVariables,
  regles,
  setRegles,
  selectedKey,
  setSelectedKey,
  onResetDefaults,
}) {
  const [modeCreation, setModeCreation] = useState(false);
  const [nouvelleEntree, setNouvelleEntree] = useState(() => creerBrouillonEntree());
  const [erreurCreation, setErreurCreation] = useState("");

  const [ajoutCompOuvert, setAjoutCompOuvert] = useState(false);
  const [nouvelleComp, setNouvelleComp] = useState(() => creerBrouillonComp());
  const [erreurComp, setErreurComp] = useState("");
  const [compEditeeKey, setCompEditeeKey] = useState(null);

  const [regleVar1, setRegleVar1] = useState("");
  const [regleEns1, setRegleEns1] = useState("eleve");
  const [regleVar2, setRegleVar2] = useState("");
  const [regleEns2, setRegleEns2] = useState("eleve");
  const [regleAlors, setRegleAlors] = useState("excellent");
  const [reglePoids, setReglePoids] = useState(1.0);

  const selection = variables.find((v) => v.key === selectedKey) || variables[0];

  function creerBrouillonEntree() {
    return {
      label: "",
      court: "",
      unit: "/100",
      min: 0,
      max: 100,
      poids: 0.85,
      inverser: false,
      ensembles: partitionRuspini(0, 100, false),
    };
  }

  function creerBrouillonComp() {
    return {
      label: "",
      unit: "",
      min: 0,
      max: 100,
      poids: 1.0,
      inverser: false,
      ensembles: partitionRuspini(0, 100, false),
    };
  }

  function majVariable(key, patch) {
    setVariables((prev) =>
      prev.map((v) => (v.key === key ? { ...v, ...patch } : v))
    );
  }

  function changerBornesEntree(v, nouveauMin, nouveauMax) {
    const minVal = Number(nouveauMin);
    const maxVal = Number(nouveauMax);
    if (Number.isNaN(minVal) || Number.isNaN(maxVal)) return;
    const patch = { min: minVal, max: maxVal };
    if (maxVal > minVal) {
      patch.ensembles = partitionRuspini(minVal, maxVal, false);
    }
    majVariable(v.key, patch);
  }

  function ajouterModele(modele) {
    if (variables.some((v) => v.key === modele.key)) {
      setSelectedKey(modele.key);
      setModeCreation(false);
      return;
    }
    const clone = JSON.parse(JSON.stringify(modele));
    setVariables((prev) => [...prev, clone]);
    setSelectedKey(clone.key);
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
    };

    setVariables((prev) => [...prev, entree]);
    setSelectedKey(key);
    setModeCreation(false);
    setErreurCreation("");
    setNouvelleEntree(creerBrouillonEntree());
  }

  function supprimerEntree(key) {
    if (variables.length <= 1) return;
    const restantes = variables.filter((v) => v.key !== key);
    setVariables(restantes);
    if (selectedKey === key && restantes.length > 0) {
      setSelectedKey(restantes[0].key);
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
    };

    majVariable(selection.key, {
      composantes: [...compsExistantes, comp],
    });
    setAjoutCompOuvert(false);
    setErreurComp("");
    setNouvelleComp(creerBrouillonComp());
    setCompEditeeKey(comp.key);
  }

  function majComposante(compKey, patch) {
    if (!selection) return;
    const comps = (selection.composantes || []).map((c) =>
      c.key === compKey ? { ...c, ...patch } : c
    );
    majVariable(selection.key, { composantes: comps });
  }

  function supprimerComposante(compKey) {
    if (!selection) return;
    const comps = (selection.composantes || []).filter((c) => c.key !== compKey);
    majVariable(selection.key, { composantes: comps });
    if (compEditeeKey === compKey) setCompEditeeKey(null);
  }

  function ajouterRegleGlobale(e) {
    e.preventDefault();
    const v1 = regleVar1 || (variables[0] && variables[0].key);
    if (!v1) return;
    const si = { [v1]: regleEns1 };
    if (regleVar2 && regleVar2 !== v1) {
      si[regleVar2] = regleEns2;
    }
    const nouvelle = {
      id: `P${Date.now().toString().slice(-4)}`,
      groupe: "Règle Scouter",
      si,
      alors: regleAlors,
      poids: Number(reglePoids) || 1.0,
      personnalisee: true,
    };
    setRegles((prev) => [...prev, nouvelle]);
  }

  function supprimerRegle(id) {
    setRegles((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="studio-workspace">
      {/* Colonne gauche : index des critères et modèles */}
      <aside className="report-stack" aria-label="Index des critères">
        <div className="glass-sheet">
          <div className="sheet-head">
            <h2>Critères ({variables.length})</h2>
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
            {variables.map((v) => {
              const estSelectionne = !modeCreation && selection && selection.key === v.key;
              const nbComps = (v.composantes || []).length;
              return (
                <button
                  type="button"
                  key={v.key}
                  className={`criteria-nav-item ${estSelectionne ? "is-selected" : ""}`}
                  onClick={() => {
                    setModeCreation(false);
                    setSelectedKey(v.key);
                    setCompEditeeKey(null);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{v.label}</div>
                    <div style={{ fontSize: "0.76rem", color: "var(--chalk-muted)", fontVariantNumeric: "tabular-nums" }}>
                      {v.min} à {v.max} {v.unit} — poids {Math.round((v.poids ?? 1) * 100)} %
                    </div>
                  </div>
                  <span style={{ fontSize: "0.74rem", color: nbComps > 0 ? "var(--sub-fis-cyan)" : "var(--chalk-dim)" }}>
                    {nbComps > 0 ? `${nbComps} comp.` : DEFAUT_KEYS.has(v.key) ? "Standard" : "Ajouté"}
                  </span>
                </button>
              );
            })}
          </div>

          <hr className="section-rule" />
          <h3 style={{ fontSize: "0.92rem", marginBottom: 6 }}>Modèles prêts à ajouter</h3>
          <p className="sheet-lead" style={{ marginBottom: 10 }}>
            Critères additionnels pré-étalonnés, dont des entrées hiérarchiques composées.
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

      {/* Colonne droite : Création, Édition d'entrée + composantes, Règles */}
      <div className="report-stack">
        {modeCreation ? (
          <form className="glass-sheet" onSubmit={creerEntreePersonnalisee}>
            <div className="sheet-head">
              <h2>Nouvelle entrée de repérage</h2>
              <button type="button" className="btn-text" onClick={() => setModeCreation(false)}>
                Annuler
              </button>
            </div>
            <p className="sheet-lead">
              Définissez le domaine de la métrique ainsi que ses trois intervalles triangulaires complémentaires. Vous pourrez ensuite y rattacher des composantes.
            </p>

            <div className="form-grid-2">
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-label">Nom du critère</label>
                <input
                  id="new-label"
                  type="text"
                  placeholder="Ex. Vision du jeu, Endurance"
                  value={nouvelleEntree.label}
                  onChange={(e) => setNouvelleEntree({ ...nouvelleEntree, label: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label className="field-label" htmlFor="new-court">Nom court (axes graphiques)</label>
                <input
                  id="new-court"
                  type="text"
                  placeholder="Ex. Vision"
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
                <label className="field-label" htmlFor="new-unit">Unité et poids (0,1 à 1)</label>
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
                    aria-label="Poids du critère"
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
            <h3 style={{ marginBottom: 8 }}>Intervalles de la fonction d'appartenance</h3>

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
          <div className="glass-sheet">
            <div className="sheet-head">
              <div>
                <h2>{selection.label}</h2>
                <span style={{ fontSize: "0.78rem", color: "var(--chalk-muted)" }}>
                  Identifiant : <code>{selection.key}</code>
                </span>
              </div>
              {variables.length > 1 && (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => supprimerEntree(selection.key)}
                >
                  Retirer ce critère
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
                  onChange={(e) => majVariable(selection.key, { label: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="edit-court">Nom court et unité</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 78px", gap: 6 }}>
                  <input
                    id="edit-court"
                    type="text"
                    value={selection.court || ""}
                    onChange={(e) => majVariable(selection.key, { court: e.target.value })}
                  />
                  <input
                    type="text"
                    aria-label="Unité"
                    value={selection.unit || ""}
                    onChange={(e) => majVariable(selection.key, { unit: e.target.value })}
                  />
                </div>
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
                  onChange={(e) => majVariable(selection.key, { poids: Number(e.target.value) })}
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
                  onChange={(e) => changerBornesEntree(selection, e.target.value, selection.max)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="edit-max">Borne maximale</label>
                <input
                  id="edit-max"
                  type="number"
                  step="any"
                  value={selection.max}
                  onChange={(e) => changerBornesEntree(selection, selection.min, e.target.value)}
                />
              </div>
            </div>

            <hr className="section-rule" />
            <h3 style={{ marginBottom: 8 }}>Fonction d'appartenance</h3>

            <IntervalEditor
              ensembles={selection.ensembles}
              min={selection.min}
              max={selection.max}
              unit={selection.unit}
              onChange={(ens) => majVariable(selection.key, { ensembles: ens })}
            />

            <hr className="section-rule" />

            <div>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
                <div>
                  <h3 style={{ color: "var(--sub-fis-cyan)" }}>
                    Composantes du sous-système flou ({(selection.composantes || []).length})
                  </h3>
                  <p className="sheet-lead" style={{ marginBottom: 0, marginTop: 4 }}>
                    Lorsqu'au moins une composante est présente, un sous-SIF Mamdani calcule automatiquement la valeur de « {selection.label} ».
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
                  <h4 style={{ fontSize: "0.92rem", marginBottom: 10 }}>Nouvelle composante</h4>
                  <div className="form-grid-3">
                    <div style={{ marginBottom: 10 }}>
                      <label className="field-label" htmlFor="comp-label">Nom de la composante</label>
                      <input
                        id="comp-label"
                        type="text"
                        placeholder="Ex. Temps de réaction"
                        value={nouvelleComp.label}
                        onChange={(e) => setNouvelleComp({ ...nouvelleComp, label: e.target.value })}
                      />
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <label className="field-label" htmlFor="comp-unit">Unité</label>
                      <input
                        id="comp-unit"
                        type="text"
                        placeholder="km/h, s, m"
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

              {(selection.composantes || []).length === 0 ? (
                <p className="sheet-lead" style={{ marginTop: 10, marginBottom: 0 }}>
                  Aucune composante associée. La valeur de « {selection.label} » est saisie directement.
                </p>
              ) : (
                <div style={{ marginTop: 12, borderTop: "1px solid var(--chalk-line)" }}>
                  {selection.composantes.map((comp) => {
                    const estOuverte = compEditeeKey === comp.key;
                    return (
                      <div key={comp.key} className="criterion-row">
                        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <div>
                            <strong style={{ fontSize: "0.9rem" }}>{comp.label}</strong>
                            <span className="criterion-range">
                              [{comp.min} à {comp.max} {comp.unit}]{comp.inverser ? " — bas optimal" : ""}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setCompEditeeKey(estOuverte ? null : comp.key)}
                            >
                              {estOuverte ? "Fermer" : "Ajuster intervalles"}
                            </button>
                            <button
                              type="button"
                              className="btn-danger"
                              onClick={() => supprimerComposante(comp.key)}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>

                        {estOuverte && (
                          <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--chalk-line)" }}>
                            <div className="form-grid-3" style={{ marginBottom: 12 }}>
                              <div>
                                <label className="field-label">Nom</label>
                                <input
                                  type="text"
                                  value={comp.label}
                                  onChange={(e) => majComposante(comp.key, { label: e.target.value })}
                                />
                              </div>
                              <div>
                                <label className="field-label">Bornes min / max</label>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                                  <input
                                    type="number"
                                    step="any"
                                    value={comp.min}
                                    onChange={(e) => {
                                      const minVal = Number(e.target.value);
                                      const patch = { min: minVal };
                                      if (comp.max > minVal) {
                                        patch.ensembles = partitionRuspini(minVal, comp.max, comp.inverser);
                                      }
                                      majComposante(comp.key, patch);
                                    }}
                                  />
                                  <input
                                    type="number"
                                    step="any"
                                    value={comp.max}
                                    onChange={(e) => {
                                      const maxVal = Number(e.target.value);
                                      const patch = { max: maxVal };
                                      if (maxVal > comp.min) {
                                        patch.ensembles = partitionRuspini(comp.min, maxVal, comp.inverser);
                                      }
                                      majComposante(comp.key, patch);
                                    }}
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="field-label">
                                  Poids : {Math.round((comp.poids ?? 1) * 100)} %
                                </label>
                                <input
                                  type="range"
                                  min="0.1"
                                  max="1"
                                  step="0.05"
                                  value={comp.poids ?? 1}
                                  onChange={(e) => majComposante(comp.key, { poids: Number(e.target.value) })}
                                />
                              </div>
                            </div>

                            <IntervalEditor
                              ensembles={comp.ensembles}
                              min={comp.min}
                              max={comp.max}
                              unit={comp.unit}
                              inverser={Boolean(comp.inverser)}
                              onToggleInverser={(inv) => majComposante(comp.key, { inverser: inv })}
                              onChange={(ens) => majComposante(comp.key, { ensembles: ens })}
                              hauteurGraph={165}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Règles personnalisées */}
        <div className="glass-sheet">
          <div className="sheet-head">
            <h2>Règles d'inférence ({regles.length})</h2>
          </div>
          <p className="sheet-lead">
            Chaque nouvelle entrée génère ses règles unitaires automatiquement. Ajoutez ici des combinaisons spécifiques entre plusieurs critères.
          </p>

          <form
            onSubmit={ajouterRegleGlobale}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
              gap: 10,
              alignItems: "end",
              paddingBottom: 14,
              borderBottom: "1px solid var(--chalk-line)",
            }}
          >
            <div>
              <label className="field-label" htmlFor="r-var1">SI critère 1</label>
              <select
                id="r-var1"
                value={regleVar1 || (variables[0] && variables[0].key) || ""}
                onChange={(e) => setRegleVar1(e.target.value)}
              >
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>{v.court || v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="r-ens1">EST</label>
              <select id="r-ens1" value={regleEns1} onChange={(e) => setRegleEns1(e.target.value)}>
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="r-var2">ET critère 2</label>
              <select id="r-var2" value={regleVar2} onChange={(e) => setRegleVar2(e.target.value)}>
                <option value="">Aucun</option>
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>{v.court || v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="r-ens2">EST</label>
              <select
                id="r-ens2"
                value={regleEns2}
                onChange={(e) => setRegleEns2(e.target.value)}
                disabled={!regleVar2}
              >
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="r-alors">ALORS sortie</label>
              <select id="r-alors" value={regleAlors} onChange={(e) => setRegleAlors(e.target.value)}>
                <option value="excellent">Excellent</option>
                <option value="moyen">Moyen</option>
                <option value="faible">Faible</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="r-poids">Poids</label>
              <input
                id="r-poids"
                type="number"
                min="0.1"
                max="1"
                step="0.1"
                value={reglePoids}
                onChange={(e) => setReglePoids(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-secondary" style={{ minHeight: 38 }}>
              Ajouter la règle
            </button>
          </form>

          {regles.some((r) => r.personnalisee) && (
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Conditions</th>
                    <th>Conclusion</th>
                    <th className="num">Poids</th>
                    <th className="num">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {regles
                    .filter((r) => r.personnalisee)
                    .map((r) => (
                      <tr key={r.id}>
                        <td><code>{r.id}</code></td>
                        <td>
                          {Object.entries(r.si)
                            .map(([k, ens]) => {
                              const found = variables.find((v) => v.key === k);
                              return `${found ? found.court || found.label : k} = ${ens}`;
                            })
                            .join(" ET ")}
                        </td>
                        <td>
                          <span className={`status-tag ${r.alors}`}>{r.alors}</span>
                        </td>
                        <td className="num">{Number(r.poids).toFixed(2)}</td>
                        <td className="num">
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => supprimerRegle(r.id)}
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
        </div>
      </div>
    </div>
  );
}
