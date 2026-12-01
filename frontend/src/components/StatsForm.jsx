import { useMemo, useState } from "react";
import { EXEMPLES } from "../constants";
import { evaluerEnsemblesComplementaires } from "../fuzzyMath";

function BarreComplementaire({ valeur, ensembles }) {
  const degres = useMemo(() => {
    const n = Number(valeur);
    if (Number.isNaN(n)) return { faible: 0, moyen: 0, eleve: 0 };
    return evaluerEnsemblesComplementaires(n, ensembles);
  }, [valeur, ensembles]);

  const f = degres.faible ?? 0;
  const m = degres.moyen ?? 0;
  const e = degres.eleve ?? 0;
  const somme = (f + m + e).toFixed(2);

  return (
    <div className="comp-bar-wrap">
      <div className="comp-stacked-bar">
        <div className="seg-faible" style={{ width: `${f * 100}%` }} />
        <div className="seg-moyen" style={{ width: `${m * 100}%` }} />
        <div className="seg-eleve" style={{ width: `${e * 100}%` }} />
      </div>
      <div className="comp-pills">
        <span className="tag-f">F {f.toFixed(2)}</span>
        <span className="tag-m">M {m.toFixed(2)}</span>
        <span className="tag-e">É {e.toFixed(2)}</span>
        <span className="tag-sum">Σ {somme}</span>
      </div>
    </div>
  );
}

export default function StatsForm({
  variables,
  valeurs,
  setValeurs,
  composantesValeurs,
  setComposantesValeurs,
  joueurNom,
  setJoueurNom,
  poste,
  setPoste,
  onSubmit,
  onEditVariable,
  onOpenStudio,
  chargement,
  valeursCalculees,
}) {
  const [erreurs, setErreurs] = useState({});

  function appliquerExemple(ex) {
    setJoueurNom(ex.joueurNom || ex.nom);
    setPoste(ex.poste || "Ailier Droit (RW)");

    const nouvVals = { ...valeurs };
    const nouvComps = { ...composantesValeurs };

    for (const v of variables) {
      if ((v.composantes || []).length > 0) {
        const prevComp = nouvComps[v.key] || {};
        const exComp = (ex.composantes && ex.composantes[v.key]) || {};
        const nextComp = {};
        for (const c of v.composantes) {
          if (exComp[c.key] !== undefined) {
            nextComp[c.key] = String(exComp[c.key]);
          } else if (prevComp[c.key] !== undefined) {
            nextComp[c.key] = prevComp[c.key];
          } else {
            nextComp[c.key] = String(Number(((c.min + c.max) / 2).toFixed(2)));
          }
        }
        nouvComps[v.key] = nextComp;
      } else {
        if (ex.valeurs && ex.valeurs[v.key] !== undefined) {
          nouvVals[v.key] = String(ex.valeurs[v.key]);
        } else if (nouvVals[v.key] === undefined) {
          nouvVals[v.key] = String(Number(((v.min + v.max) / 2).toFixed(2)));
        }
      }
    }

    setValeurs(nouvVals);
    setComposantesValeurs(nouvComps);
    setErreurs({});
  }

  function changerValeur(key, texte) {
    setValeurs((prev) => ({ ...prev, [key]: texte }));
  }

  function changerComposante(parentKey, compKey, texte) {
    setComposantesValeurs((prev) => ({
      ...prev,
      [parentKey]: {
        ...(prev[parentKey] || {}),
        [compKey]: texte,
      },
    }));
  }

  function soumettre(e) {
    e.preventDefault();
    const nouvellesErreurs = {};
    const valsFinales = {};
    const compsFinales = {};

    for (const v of variables) {
      const comps = v.composantes || [];
      if (comps.length > 0) {
        compsFinales[v.key] = {};
        for (const c of comps) {
          const raw = String((composantesValeurs[v.key] && composantesValeurs[v.key][c.key]) ?? "")
            .trim()
            .replace(",", ".");
          const n = Number(raw);
          const errKey = `${v.key}.${c.key}`;
          if (raw === "" || Number.isNaN(n)) {
            nouvellesErreurs[errKey] = "Nombre requis";
          } else if (n < c.min || n > c.max) {
            nouvellesErreurs[errKey] = `Entre ${c.min} et ${c.max}`;
          } else {
            compsFinales[v.key][c.key] = n;
          }
        }
      } else {
        const raw = String(valeurs[v.key] ?? "").trim().replace(",", ".");
        const n = Number(raw);
        if (raw === "" || Number.isNaN(n)) {
          nouvellesErreurs[v.key] = "Nombre requis";
        } else if (n < v.min || n > v.max) {
          nouvellesErreurs[v.key] = `Doit être entre ${v.min} et ${v.max}`;
        } else {
          valsFinales[v.key] = n;
        }
      }
    }

    setErreurs(nouvellesErreurs);
    if (Object.keys(nouvellesErreurs).length === 0) {
      onSubmit(valsFinales, compsFinales);
    }
  }

  return (
    <form onSubmit={soumettre} className="carte">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>Fiche & Critères du joueur</h2>
        <button type="button" className="ghost-btn" onClick={onOpenStudio}>
          + Critère / MF
        </button>
      </div>

      <div className="player-meta-grid">
        <div>
          <label style={{ fontSize: "0.74rem", color: "#94a3b8", display: "block", marginBottom: 3 }}>
            Nom du joueur
          </label>
          <input
            type="text"
            value={joueurNom}
            onChange={(e) => setJoueurNom(e.target.value)}
            placeholder="Ex: L. Yamal"
          />
        </div>
        <div>
          <label style={{ fontSize: "0.74rem", color: "#94a3b8", display: "block", marginBottom: 3 }}>
            Poste observé
          </label>
          <select value={poste} onChange={(e) => setPoste(e.target.value)}>
            <option value="Ailier Droit (RW)">Ailier Droit (RW)</option>
            <option value="Ailier Gauche (LW)">Ailier Gauche (LW)</option>
            <option value="Milieu Offensif (MOC)">Milieu Offensif (MOC)</option>
            <option value="Attaquant (BU)">Attaquant (BU)</option>
          </select>
        </div>
      </div>

      <div className="exemples">
        {EXEMPLES.map((ex) => (
          <button
            type="button"
            key={ex.nom}
            className="secondaire"
            onClick={() => appliquerExemple(ex)}
          >
            {ex.nom}
          </button>
        ))}
      </div>

      {variables.map((v) => {
        const comps = v.composantes || [];
        const estCompose = comps.length > 0;
        const valCourante = valeurs[v.key] ?? String((v.min + v.max) / 2);
        const step = Math.max(0.01, Number(((v.max - v.min) / 100).toFixed(3)));
        const scoreCalcule = valeursCalculees && valeursCalculees[v.key];

        return (
          <div
            key={v.key}
            className={`critere-card ${estCompose ? "compose" : ""}`}
          >
            <div className="critere-header">
              <div>
                <span className="critere-title">{v.label}</span>
                <span className="critere-domain">
                  ({v.min} → {v.max}{v.unit ? ` ${v.unit}` : ""})
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {estCompose && (
                  <span className="badge-sif">
                    SIF ({comps.length} comp.)
                  </span>
                )}
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => onEditVariable(v.key)}
                  title="Ajuster la fonction d'appartenance ou ses composantes"
                >
                  MF
                </button>
              </div>
            </div>

            {!estCompose ? (
              <>
                <div className="critere-input-row">
                  <input
                    type="range"
                    min={v.min}
                    max={v.max}
                    step={step}
                    value={Math.min(v.max, Math.max(v.min, Number(String(valCourante).replace(",", ".")) || v.min))}
                    onChange={(e) => changerValeur(v.key, e.target.value)}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={valCourante}
                    onChange={(e) => changerValeur(v.key, e.target.value)}
                    className={erreurs[v.key] ? "invalide" : ""}
                  />
                </div>
                {erreurs[v.key] && <em className="erreur-champ">{erreurs[v.key]}</em>}
                <BarreComplementaire
                  valeur={String(valCourante).replace(",", ".")}
                  ensembles={v.ensembles}
                />
              </>
            ) : (
              <>
                {scoreCalcule !== undefined && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "0.8rem",
                      background: "rgba(16,185,129,0.12)",
                      border: "1px solid rgba(52,211,153,0.3)",
                      borderRadius: 9,
                      padding: "6px 10px",
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ color: "#cbd5e1" }}>Sortie sous-SIF calculée :</span>
                    <strong style={{ color: "#6ee7b7" }}>
                      {Number(scoreCalcule).toFixed(2)} {v.unit}
                    </strong>
                  </div>
                )}

                <div className="composantes-list">
                  {comps.map((c) => {
                    const compVal =
                      (composantesValeurs[v.key] && composantesValeurs[v.key][c.key]) ??
                      String(Number(((c.min + c.max) / 2).toFixed(2)));
                    const compStep = Math.max(0.01, Number(((c.max - c.min) / 100).toFixed(3)));
                    const errKey = `${v.key}.${c.key}`;

                    return (
                      <div key={c.key} className="composante-item">
                        <div className="critere-header" style={{ marginBottom: 6 }}>
                          <div>
                            <span style={{ fontSize: "0.83rem", fontWeight: 600 }}>{c.label}</span>
                            <span className="critere-domain">
                              ({c.min} → {c.max}{c.unit ? ` ${c.unit}` : ""})
                            </span>
                          </div>
                          {c.inverser && <span className="badge-inverser">Bas = fort</span>}
                        </div>
                        <div className="critere-input-row">
                          <input
                            type="range"
                            min={c.min}
                            max={c.max}
                            step={compStep}
                            value={Math.min(c.max, Math.max(c.min, Number(String(compVal).replace(",", ".")) || c.min))}
                            onChange={(e) => changerComposante(v.key, c.key, e.target.value)}
                          />
                          <input
                            type="text"
                            inputMode="decimal"
                            value={compVal}
                            onChange={(e) => changerComposante(v.key, c.key, e.target.value)}
                            className={erreurs[errKey] ? "invalide" : ""}
                          />
                        </div>
                        {erreurs[errKey] && <em className="erreur-champ">{erreurs[errKey]}</em>}
                        <BarreComplementaire
                          valeur={String(compVal).replace(",", ".")}
                          ensembles={c.ensembles}
                        />
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        );
      })}

      <button type="submit" className="submit-btn" disabled={chargement}>
        {chargement ? "Inférence floue en cours..." : "Évaluer le profil joueur"}
      </button>
    </form>
  );
}
