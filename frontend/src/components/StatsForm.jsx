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
    <div className="partition-meter">
      <div className="partition-track">
        <div className="seg-low" style={{ width: `${f * 100}%` }} />
        <div className="seg-mid" style={{ width: `${m * 100}%` }} />
        <div className="seg-high" style={{ width: `${e * 100}%` }} />
      </div>
      <div className="partition-readout">
        <span className="readout-low">Faible {f.toFixed(2)}</span>
        <span className="readout-mid">Moyen {m.toFixed(2)}</span>
        <span className="readout-high">Élevé {e.toFixed(2)}</span>
        <span className="readout-sum">Σ {somme}</span>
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
            nouvellesErreurs[errKey] = "Saisissez un nombre valide";
          } else if (n < c.min || n > c.max) {
            nouvellesErreurs[errKey] = `Valeur attendue entre ${c.min} et ${c.max}`;
          } else {
            compsFinales[v.key][c.key] = n;
          }
        }
      } else {
        const raw = String(valeurs[v.key] ?? "").trim().replace(",", ".");
        const n = Number(raw);
        if (raw === "" || Number.isNaN(n)) {
          nouvellesErreurs[v.key] = "Saisissez un nombre valide";
        } else if (n < v.min || n > v.max) {
          nouvellesErreurs[v.key] = `Valeur attendue entre ${v.min} et ${v.max}`;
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
    <form onSubmit={soumettre} className="glass-sheet" noValidate>
      <div className="sheet-head">
        <h2>Fiche du joueur</h2>
        <button type="button" className="btn-text" onClick={onOpenStudio}>
          Gérer les critères
        </button>
      </div>

      <div className="meta-row">
        <div>
          <label className="field-label" htmlFor="joueur-nom">
            Joueur observé
          </label>
          <input
            id="joueur-nom"
            type="text"
            value={joueurNom}
            onChange={(e) => setJoueurNom(e.target.value)}
            placeholder="Nom du joueur"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="joueur-poste">
            Poste
          </label>
          <select id="joueur-poste" value={poste} onChange={(e) => setPoste(e.target.value)}>
            <option value="Ailier Droit (RW)">Ailier Droit (RW)</option>
            <option value="Ailier Gauche (LW)">Ailier Gauche (LW)</option>
            <option value="Milieu Offensif (MOC)">Milieu Offensif (MOC)</option>
            <option value="Attaquant (BU)">Attaquant (BU)</option>
          </select>
        </div>
      </div>

      <div className="preset-row" aria-label="Exemples de profils">
        {EXEMPLES.map((ex) => (
          <button
            type="button"
            key={ex.nom}
            className="btn-secondary"
            onClick={() => appliquerExemple(ex)}
          >
            {ex.nom}
          </button>
        ))}
      </div>

      <div>
        {variables.map((v) => {
          const comps = v.composantes || [];
          const estCompose = comps.length > 0;
          const valCourante = valeurs[v.key] ?? String((v.min + v.max) / 2);
          const step = Math.max(0.01, Number(((v.max - v.min) / 100).toFixed(3)));
          const scoreCalcule = valeursCalculees && valeursCalculees[v.key];
          const inputId = `stat-${v.key}`;
          const errId = `err-${v.key}`;

          return (
            <div key={v.key} className="criterion-row">
              <div className="criterion-top">
                <div>
                  <label className="criterion-name" htmlFor={estCompose ? undefined : inputId}>
                    {v.label}
                  </label>
                  <span className="criterion-range">
                    [{v.min} à {v.max}{v.unit ? ` ${v.unit}` : ""}]
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {estCompose && (
                    <span className="sub-fis-tag">Sous-SIF ({comps.length})</span>
                  )}
                  <button
                    type="button"
                    className="btn-text"
                    onClick={() => onEditVariable(v.key)}
                    title={`Régler la fonction d'appartenance de ${v.label}`}
                  >
                    Régler
                  </button>
                </div>
              </div>

              {!estCompose ? (
                <>
                  <div className="criterion-controls">
                    <input
                      type="range"
                      aria-label={`Curseur ${v.label}`}
                      min={v.min}
                      max={v.max}
                      step={step}
                      value={Math.min(
                        v.max,
                        Math.max(v.min, Number(String(valCourante).replace(",", ".")) || v.min)
                      )}
                      onChange={(e) => changerValeur(v.key, e.target.value)}
                    />
                    <input
                      id={inputId}
                      type="text"
                      inputMode="decimal"
                      value={valCourante}
                      onChange={(e) => changerValeur(v.key, e.target.value)}
                      className={erreurs[v.key] ? "invalide" : ""}
                      aria-invalid={Boolean(erreurs[v.key])}
                      aria-describedby={erreurs[v.key] ? errId : undefined}
                    />
                  </div>
                  {erreurs[v.key] && (
                    <span id={errId} className="field-error" role="alert">
                      {erreurs[v.key]}
                    </span>
                  )}
                  <BarreComplementaire
                    valeur={String(valCourante).replace(",", ".")}
                    ensembles={v.ensembles}
                  />
                </>
              ) : (
                <>
                  {scoreCalcule !== undefined && (
                    <div className="sub-computed-line">
                      <span>Valeur calculée par le sous-système</span>
                      <strong>
                        {Number(scoreCalcule).toFixed(2)} {v.unit}
                      </strong>
                    </div>
                  )}

                  <div className="sub-components-block">
                    {comps.map((c) => {
                      const compVal =
                        (composantesValeurs[v.key] && composantesValeurs[v.key][c.key]) ??
                        String(Number(((c.min + c.max) / 2).toFixed(2)));
                      const compStep = Math.max(0.01, Number(((c.max - c.min) / 100).toFixed(3)));
                      const errKey = `${v.key}.${c.key}`;
                      const compInputId = `stat-${v.key}-${c.key}`;
                      const compErrId = `err-${v.key}-${c.key}`;

                      return (
                        <div key={c.key}>
                          <div className="criterion-top" style={{ marginBottom: 4 }}>
                            <div>
                              <label className="criterion-name" htmlFor={compInputId} style={{ fontSize: "0.85rem" }}>
                                {c.label}
                              </label>
                              <span className="criterion-range">
                                [{c.min} à {c.max}{c.unit ? ` ${c.unit}` : ""}]
                                {c.inverser ? " — bas optimal" : ""}
                              </span>
                            </div>
                          </div>
                          <div className="criterion-controls">
                            <input
                              type="range"
                              aria-label={`Curseur ${c.label}`}
                              min={c.min}
                              max={c.max}
                              step={compStep}
                              value={Math.min(
                                c.max,
                                Math.max(c.min, Number(String(compVal).replace(",", ".")) || c.min)
                              )}
                              onChange={(e) => changerComposante(v.key, c.key, e.target.value)}
                            />
                            <input
                              id={compInputId}
                              type="text"
                              inputMode="decimal"
                              value={compVal}
                              onChange={(e) => changerComposante(v.key, c.key, e.target.value)}
                              className={erreurs[errKey] ? "invalide" : ""}
                              aria-invalid={Boolean(erreurs[errKey])}
                              aria-describedby={erreurs[errKey] ? compErrId : undefined}
                            />
                          </div>
                          {erreurs[errKey] && (
                            <span id={compErrId} className="field-error" role="alert">
                              {erreurs[errKey]}
                            </span>
                          )}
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
      </div>

      <button type="submit" className="btn-primary" style={{ width: "100%", marginTop: 12 }} disabled={chargement}>
        {chargement ? "Évaluation en cours..." : "Évaluer le profil"}
      </button>
    </form>
  );
}
