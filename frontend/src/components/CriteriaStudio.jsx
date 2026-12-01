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

  // Brouillon ajout de composante sur l'entrée sélectionnée
  const [ajoutCompOuvert, setAjoutCompOuvert] = useState(false);
  const [nouvelleComp, setNouvelleComp] = useState(() => creerBrouillonComp());
  const [erreurComp, setErreurComp] = useState("");
  const [compEditeeKey, setCompEditeeKey] = useState(null);

  // Brouillon nouvelle règle globale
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
      setErreurCreation("Le nom de l'entrée est requis.");
      return;
    }
    if (nouvelleEntree.max <= nouvelleEntree.min) {
      setErreurCreation("Le maximum doit être strictement supérieur au minimum.");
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
      setErreurComp("Le nom de la composante est requis.");
      return;
    }
    if (nouvelleComp.max <= nouvelleComp.min) {
      setErreurComp("Le maximum doit être supérieur au minimum.");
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
    <div className="studio-grid">
      {/* Colonne gauche : liste des critères et modèles */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="carte">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h2 style={{ margin: 0 }}>Critères actifs ({variables.length})</h2>
            <button
              type="button"
              className="ghost-btn"
              onClick={onResetDefaults}
              title="Restaurer la configuration par défaut"
            >
              Réinitialiser
            </button>
          </div>
          <p className="note" style={{ marginTop: 6 }}>
            Sélectionnez un critère pour ajuster ses fonctions d'appartenance ou ajouter des composantes.
          </p>

          <button
            type="button"
            style={{ width: "100%", marginBottom: 10 }}
            onClick={() => {
              setModeCreation(true);
              setErreurCreation("");
            }}
          >
            + Ajouter une nouvelle entrée
          </button>

          <div className="criteria-list">
            {variables.map((v) => {
              const estSelectionne = !modeCreation && selection && selection.key === v.key;
              const nbComps = (v.composantes || []).length;
              return (
                <button
                  type="button"
                  key={v.key}
                  className={`criteria-item-btn ${estSelectionne ? "selected" : ""}`}
                  onClick={() => {
                    setModeCreation(false);
                    setSelectedKey(v.key);
                    setCompEditeeKey(null);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{v.label}</div>
                    <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                      [{v.min} → {v.max}] {v.unit} • Poids {Math.round((v.poids ?? 1) * 100)}%
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                    {nbComps > 0 ? (
                      <span className="badge-sif">{nbComps} comp.</span>
                    ) : (
                      <span style={{ fontSize: "0.7rem", color: "#64748b" }}>
                        {DEFAUT_KEYS.has(v.key) ? "Base" : "Custom"}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="carte">
          <h3>Modèles Scouting rapides</h3>
          <p className="note">
            Ajoutez en 1 clic des critères avancés (dont des entrées hiérarchiques composées).
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {MODELES_SCOUTING.map((m) => {
              const dejaActif = variables.some((v) => v.key === m.key);
              return (
                <button
                  type="button"
                  key={m.key}
                  className={`secondaire ${dejaActif ? "actif-pill" : ""}`}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}
                  onClick={() => ajouterModele(m)}
                >
                  <span>
                    <strong>{m.label}</strong>
                    {m.composantes.length > 0 && (
                      <small style={{ display: "block", color: "#67e8f9", fontSize: "0.72rem" }}>
                        SIF {m.composantes.map((c) => c.label).join(" + ")}
                      </small>
                    )}
                  </span>
                  <span>{dejaActif ? "Actif ✓" : "+ Ajouter"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Colonne droite : Création OU Édition de l'entrée sélectionnée + Règles */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {modeCreation ? (
          <form className="carte" onSubmit={creerEntreePersonnalisee}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>Nouvelle entrée de scouting</h2>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setModeCreation(false)}
              >
                Annuler
              </button>
            </div>
            <p className="note">
              Définissez le critère et ses intervalles d'appartenance complémentaires. Vous pourrez ensuite lui ajouter des composantes (sous-SIF).
            </p>

            <div className="field-row-2">
              <div className="field-group">
                <label>Nom du critère *</label>
                <input
                  type="text"
                  placeholder="Ex: Accélération, Vision de jeu, Pressing..."
                  value={nouvelleEntree.label}
                  onChange={(e) =>
                    setNouvelleEntree({ ...nouvelleEntree, label: e.target.value })
                  }
                />
              </div>
              <div className="field-group">
                <label>Nom court (graphiques)</label>
                <input
                  type="text"
                  placeholder="Ex: Accél."
                  value={nouvelleEntree.court}
                  onChange={(e) =>
                    setNouvelleEntree({ ...nouvelleEntree, court: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="field-row-3">
              <div className="field-group">
                <label>Minimum du domaine</label>
                <input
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
              <div className="field-group">
                <label>Maximum du domaine</label>
                <input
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
              <div className="field-group">
                <label>Unité & Importance</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  <input
                    type="text"
                    placeholder="Unité"
                    value={nouvelleEntree.unit}
                    onChange={(e) =>
                      setNouvelleEntree({ ...nouvelleEntree, unit: e.target.value })
                    }
                  />
                  <input
                    type="number"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={nouvelleEntree.poids}
                    onChange={(e) =>
                      setNouvelleEntree({ ...nouvelleEntree, poids: Number(e.target.value) })
                    }
                    title="Poids (0.1 à 1.0)"
                  />
                </div>
              </div>
            </div>

            <hr className="section-divider" />
            <h3>Fonction d'appartenance de l'entrée</h3>

            <IntervalEditor
              ensembles={nouvelleEntree.ensembles}
              min={Number(nouvelleEntree.min)}
              max={Number(nouvelleEntree.max)}
              unit={nouvelleEntree.unit}
              inverser={nouvelleEntree.inverser}
              onToggleInverser={(inv) =>
                setNouvelleEntree((prev) => ({ ...prev, inverser: inv }))
              }
              onChange={(ens) =>
                setNouvelleEntree((prev) => ({ ...prev, ensembles: ens }))
              }
            />

            {erreurCreation && <div className="alert-error">{erreurCreation}</div>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <button type="button" className="secondaire" onClick={() => setModeCreation(false)}>
                Annuler
              </button>
              <button type="submit">Créer l'entrée et l'activer</button>
            </div>
          </form>
        ) : selection ? (
          <div className="carte">
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0 }}>{selection.label}</h2>
                <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                  Clé : <code>{selection.key}</code>
                </span>
              </div>
              {variables.length > 1 && (
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => supprimerEntree(selection.key)}
                >
                  Retirer ce critère
                </button>
              )}
            </div>

            <div className="field-row-3">
              <div className="field-group">
                <label>Libellé</label>
                <input
                  type="text"
                  value={selection.label}
                  onChange={(e) => majVariable(selection.key, { label: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label>Nom court & Unité</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 80px", gap: 6 }}>
                  <input
                    type="text"
                    value={selection.court || ""}
                    onChange={(e) => majVariable(selection.key, { court: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Unité"
                    value={selection.unit || ""}
                    onChange={(e) => majVariable(selection.key, { unit: e.target.value })}
                  />
                </div>
              </div>
              <div className="field-group">
                <label>Importance (Poids : {Math.round((selection.poids ?? 1) * 100)}%)</label>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={selection.poids ?? 1}
                  onChange={(e) => majVariable(selection.key, { poids: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="field-row-2">
              <div className="field-group">
                <label>Borne minimale</label>
                <input
                  type="number"
                  step="any"
                  value={selection.min}
                  onChange={(e) => changerBornesEntree(selection, e.target.value, selection.max)}
                />
              </div>
              <div className="field-group">
                <label>Borne maximale</label>
                <input
                  type="number"
                  step="any"
                  value={selection.max}
                  onChange={(e) => changerBornesEntree(selection, selection.min, e.target.value)}
                />
              </div>
            </div>

            <hr className="section-divider" />
            <h3>Ajustement de la fonction d'appartenance (complémentaire)</h3>

            <IntervalEditor
              ensembles={selection.ensembles}
              min={selection.min}
              max={selection.max}
              unit={selection.unit}
              onChange={(ens) => majVariable(selection.key, { ensembles: ens })}
            />

            <hr className="section-divider" />

            {/* Section Composantes (Système d'inférence floue hiérarchique) */}
            <div className="sub-fis-card">
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, color: "#67e8f9" }}>
                    Composantes & Sous-système d'inférence floue ({(selection.composantes || []).length})
                  </h3>
                  <p className="note" style={{ margin: "4px 0 0" }}>
                    Si des composantes sont définies, leur sous-SIF Mamdani calcule automatiquement la valeur de « {selection.label} ».
                  </p>
                </div>
                <button
                  type="button"
                  className="secondaire"
                  onClick={() => {
                    setAjoutCompOuvert(!ajoutCompOuvert);
                    setErreurComp("");
                  }}
                >
                  {ajoutCompOuvert ? "Fermer" : "+ Ajouter une composante"}
                </button>
              </div>

              {ajoutCompOuvert && (
                <form
                  onSubmit={ajouterComposante}
                  style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 12,
                    background: "rgba(0,0,0,0.3)",
                    border: "1px solid rgba(34,211,238,0.28)",
                  }}
                >
                  <h4 style={{ fontSize: "0.9rem", marginBottom: 10 }}>Nouvelle composante</h4>
                  <div className="field-row-3">
                    <div className="field-group">
                      <label>Nom *</label>
                      <input
                        type="text"
                        placeholder="Ex: Temps de réaction"
                        value={nouvelleComp.label}
                        onChange={(e) => setNouvelleComp({ ...nouvelleComp, label: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label>Unité</label>
                      <input
                        type="text"
                        placeholder="Ex: km/h, s, m"
                        value={nouvelleComp.unit}
                        onChange={(e) => setNouvelleComp({ ...nouvelleComp, unit: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label>Poids ({Math.round(nouvelleComp.poids * 100)}%)</label>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        value={nouvelleComp.poids}
                        onChange={(e) => setNouvelleComp({ ...nouvelleComp, poids: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="field-row-2">
                    <div className="field-group">
                      <label>Minimum</label>
                      <input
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
                    <div className="field-group">
                      <label>Maximum</label>
                      <input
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
                    onToggleInverser={(inv) =>
                      setNouvelleComp((prev) => ({ ...prev, inverser: inv }))
                    }
                    onChange={(ens) => setNouvelleComp((prev) => ({ ...prev, ensembles: ens }))}
                    hauteurGraph={165}
                  />

                  {erreurComp && <div className="alert-error">{erreurComp}</div>}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                    <button type="submit">Ajouter la composante</button>
                  </div>
                </form>
              )}

              {(selection.composantes || []).length === 0 ? (
                <p className="note" style={{ marginTop: 12, marginBottom: 0 }}>
                  Aucune composante définie : la valeur de « {selection.label} » est saisie directement.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                  {selection.composantes.map((comp) => {
                    const estOuverte = compEditeeKey === comp.key;
                    return (
                      <div
                        key={comp.key}
                        style={{
                          background: "rgba(0,0,0,0.28)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 12,
                          padding: 12,
                        }}
                      >
                        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <div>
                            <strong>{comp.label}</strong>{" "}
                            <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                              [{comp.min} → {comp.max}] {comp.unit}
                            </span>
                            {comp.inverser && (
                              <span className="badge-inverser" style={{ marginLeft: 8 }}>
                                Plus bas = meilleur
                              </span>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="secondaire"
                              onClick={() => setCompEditeeKey(estOuverte ? null : comp.key)}
                            >
                              {estOuverte ? "Masquer MF" : "Ajuster MF"}
                            </button>
                            <button
                              type="button"
                              className="danger-btn"
                              onClick={() => supprimerComposante(comp.key)}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>

                        {estOuverte && (
                          <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                            <div className="field-row-3">
                              <div className="field-group">
                                <label>Nom</label>
                                <input
                                  type="text"
                                  value={comp.label}
                                  onChange={(e) => majComposante(comp.key, { label: e.target.value })}
                                />
                              </div>
                              <div className="field-group">
                                <label>Min / Max</label>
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
                              <div className="field-group">
                                <label>Poids ({Math.round((comp.poids ?? 1) * 100)}%)</label>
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

        {/* Gestion des règles personnalisées */}
        <div className="carte">
          <h2>Règles d'inférence du Scouter ({regles.length} règles configurées)</h2>
          <p className="note">
            Les nouvelles entrées génèrent automatiquement leurs règles unitaires. Vous pouvez également combiner des critères ci-dessous.
          </p>

          <form
            onSubmit={ajouterRegleGlobale}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 8,
              alignItems: "end",
              padding: 12,
              borderRadius: 12,
              background: "rgba(0,0,0,0.22)",
              marginBottom: 14,
            }}
          >
            <div className="field-group" style={{ margin: 0 }}>
              <label>SI Critère 1</label>
              <select
                value={regleVar1 || (variables[0] && variables[0].key) || ""}
                onChange={(e) => setRegleVar1(e.target.value)}
              >
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.court || v.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group" style={{ margin: 0 }}>
              <label>EST</label>
              <select value={regleEns1} onChange={(e) => setRegleEns1(e.target.value)}>
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div className="field-group" style={{ margin: 0 }}>
              <label>ET Critère 2 (opt.)</label>
              <select value={regleVar2} onChange={(e) => setRegleVar2(e.target.value)}>
                <option value="">— Aucun —</option>
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.court || v.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group" style={{ margin: 0 }}>
              <label>EST</label>
              <select
                value={regleEns2}
                onChange={(e) => setRegleEns2(e.target.value)}
                disabled={!regleVar2}
              >
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div className="field-group" style={{ margin: 0 }}>
              <label>ALORS Performance</label>
              <select value={regleAlors} onChange={(e) => setRegleAlors(e.target.value)}>
                <option value="excellent">Excellent</option>
                <option value="moyen">Moyen</option>
                <option value="faible">Faible</option>
              </select>
            </div>
            <div className="field-group" style={{ margin: 0 }}>
              <label>Poids ({reglePoids})</label>
              <input
                type="number"
                min="0.1"
                max="1"
                step="0.1"
                value={reglePoids}
                onChange={(e) => setReglePoids(e.target.value)}
              />
            </div>
            <button type="submit">+ Ajouter règle</button>
          </form>

          {regles.some((r) => r.personnalisee) && (
            <div className="table-wrap" style={{ marginBottom: 10 }}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Conditions (SI)</th>
                    <th>Conclusion (ALORS)</th>
                    <th>Poids</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {regles
                    .filter((r) => r.personnalisee)
                    .map((r) => (
                      <tr key={r.id}>
                        <td>{r.id}</td>
                        <td>
                          {Object.entries(r.si)
                            .map(([k, ens]) => {
                              const found = variables.find((v) => v.key === k);
                              return `${found ? found.court || found.label : k} = ${ens}`;
                            })
                            .join(" ET ")}
                        </td>
                        <td>
                          <span className={`badge ${r.alors}`}>{r.alors}</span>
                        </td>
                        <td>{r.poids}</td>
                        <td>
                          <button
                            type="button"
                            className="danger-btn"
                            onClick={() => supprimerRegle(r.id)}
                          >
                            Suppr.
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
