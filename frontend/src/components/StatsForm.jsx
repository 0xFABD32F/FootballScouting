import { useMemo, useState } from "react";
import { EXEMPLES } from "../constants";
import {
  evaluerEnsemblesComplementaires,
  verifierCompletudeCombinaisons,
} from "../fuzzyMath";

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

function lireChemin(objet, chemin) {
  let courant = objet;
  for (const cle of chemin) {
    if (!courant || typeof courant !== "object") return undefined;
    courant = courant[cle];
  }
  return courant;
}

function ecrireChemin(objet, chemin, valeur) {
  if (chemin.length === 0) return valeur;
  const [tete, ...reste] = chemin;
  const base = objet && typeof objet === "object" ? objet : {};
  return {
    ...base,
    [tete]: reste.length === 0 ? valeur : ecrireChemin(base[tete], reste, valeur),
  };
}

function initialiserNoeudExemple(noeud, exSection) {
  const comps = noeud.composantes || [];
  if (comps.length === 0) {
    if (exSection !== undefined && typeof exSection !== "object") {
      return String(exSection);
    }
    return String(Number(((noeud.min + noeud.max) / 2).toFixed(2)));
  }
  const res = {};
  for (const c of comps) {
    const subEx = exSection && typeof exSection === "object" ? exSection[c.key] : undefined;
    res[c.key] = initialiserNoeudExemple(c, subEx);
  }
  return res;
}

function validerNoeudSaisie(noeud, valeurBrute, chemin, erreurs) {
  const comps = noeud.composantes || [];
  const cheminId = chemin.join(".");
  if (comps.length > 0) {
    const complet = verifierCompletudeCombinaisons(comps, noeud.sub_regles || []);
    if (!complet.estComplet) {
      if (complet.applicable) {
        const manquantes = complet.totalAttendu - complet.definies;
        erreurs[cheminId] = `Il manque ${manquantes} combinaison(s) sur ${complet.totalAttendu} pour « ${noeud.label} ». Définissez toutes les combinaisons dans l'onglet Critères.`;
      } else {
        erreurs[cheminId] = `Définissez au moins une règle pour « ${noeud.label} » dans l'onglet Critères.`;
      }
    }
    const res = {};
    for (const c of comps) {
      const valEnfant = valeurBrute && typeof valeurBrute === "object" ? valeurBrute[c.key] : undefined;
      res[c.key] = validerNoeudSaisie(c, valEnfant, [...chemin, c.key], erreurs);
    }
    return res;
  }

  const raw = String(valeurBrute ?? "").trim().replace(",", ".");
  const n = Number(raw);
  if (raw === "" || Number.isNaN(n)) {
    erreurs[cheminId] = "Saisissez un nombre valide";
    return 0;
  }
  if (n < noeud.min || n > noeud.max) {
    erreurs[cheminId] = `Valeur attendue entre ${noeud.min} et ${noeud.max}`;
    return 0;
  }
  return n;
}

function ComposantesInputs({
  noeud,
  chemin,
  composantesValeurs,
  changerComposante,
  erreurs,
  onEditPath,
}) {
  const comps = noeud.composantes || [];
  const errParent = erreurs[chemin.join(".")];

  return (
    <div className="sub-components-block">
      {errParent && (
        <div className="alert-box error" role="alert" style={{ marginTop: 0 }}>
          <div>{errParent}</div>
          <button
            type="button"
            className="btn-secondary"
            style={{ marginTop: 6 }}
            onClick={() => onEditPath(chemin)}
          >
            Compléter les combinaisons de « {noeud.label} »
          </button>
        </div>
      )}
      {comps.map((c) => {
        const compChemin = [...chemin, c.key];
        const compId = compChemin.join(".");
        const sousComps = c.composantes || [];
        const estSousCompose = sousComps.length > 0;
        const valCourante =
          lireChemin(composantesValeurs, compChemin) ??
          String(Number(((c.min + c.max) / 2).toFixed(2)));
        const compStep = Math.max(0.01, Number(((c.max - c.min) / 100).toFixed(3)));
        const compInputId = `stat-${compChemin.join("-")}`;
        const compErrId = `err-${compChemin.join("-")}`;

        return (
          <div key={compId}>
            <div className="criterion-top" style={{ marginBottom: 4 }}>
              <div>
                <label className="criterion-name" htmlFor={estSousCompose ? undefined : compInputId} style={{ fontSize: "0.85rem" }}>
                  {c.label}
                </label>
                <span className="criterion-range">
                  [{c.min} à {c.max}{c.unit ? ` ${c.unit}` : ""}]
                  {c.inverser ? " — bas optimal" : ""}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {estSousCompose && (
                  <span className="sub-fis-tag">Sous-SIF ({sousComps.length})</span>
                )}
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => onEditPath(compChemin)}
                  title={`Régler ${c.label} et ses règles`}
                >
                  Régler
                </button>
              </div>
            </div>

            {!estSousCompose ? (
              <>
                <div className="criterion-controls">
                  <input
                    type="range"
                    aria-label={`Curseur ${c.label}`}
                    min={c.min}
                    max={c.max}
                    step={compStep}
                    value={Math.min(
                      c.max,
                      Math.max(c.min, Number(String(valCourante).replace(",", ".")) || c.min)
                    )}
                    onChange={(e) => changerComposante(compChemin, e.target.value)}
                  />
                  <input
                    id={compInputId}
                    type="text"
                    inputMode="decimal"
                    value={valCourante}
                    onChange={(e) => changerComposante(compChemin, e.target.value)}
                    className={erreurs[compId] ? "invalide" : ""}
                    aria-invalid={Boolean(erreurs[compId])}
                    aria-describedby={erreurs[compId] ? compErrId : undefined}
                  />
                </div>
                {erreurs[compId] && (
                  <span id={compErrId} className="field-error" role="alert">
                    {erreurs[compId]}
                  </span>
                )}
                <BarreComplementaire
                  valeur={String(valCourante).replace(",", ".")}
                  ensembles={c.ensembles}
                />
              </>
            ) : (
              <ComposantesInputs
                noeud={c}
                chemin={compChemin}
                composantesValeurs={composantesValeurs}
                changerComposante={changerComposante}
                erreurs={erreurs}
                onEditPath={onEditPath}
              />
            )}
          </div>
        );
      })}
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
  onSubmit,
  onEditVariable,
  onOpenStudio,
  chargement,
  valeursCalculees,
}) {
  const [erreurs, setErreurs] = useState({});

  function appliquerExemple(ex) {
    setJoueurNom(ex.joueurNom || ex.nom);

    const nouvVals = { ...valeurs };
    const nouvComps = { ...composantesValeurs };

    for (const v of variables) {
      if ((v.composantes || []).length > 0) {
        const exComp = (ex.composantes && ex.composantes[v.key]) || {};
        nouvComps[v.key] = initialiserNoeudExemple(v, exComp);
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

  function changerComposante(chemin, texte) {
    setComposantesValeurs((prev) => ecrireChemin(prev, chemin, texte));
  }

  function soumettre(e) {
    e.preventDefault();
    const nouvellesErreurs = {};
    const valsFinales = {};
    const compsFinales = {};

    for (const v of variables) {
      const comps = v.composantes || [];
      if (comps.length > 0) {
        compsFinales[v.key] = validerNoeudSaisie(
          v,
          composantesValeurs[v.key],
          [v.key],
          nouvellesErreurs
        );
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
        <div>
          <h2>Fiche de l'ailier droit</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--chalk-muted)" }}>
            Poste évalué : Ailier droit (RW)
          </span>
        </div>
        <button type="button" className="btn-text" onClick={onOpenStudio}>
          Gérer les critères
        </button>
      </div>

      <div style={{ marginBottom: 14 }}>
        <label className="field-label" htmlFor="joueur-nom">
          Joueur observé (Ailier droit)
        </label>
        <input
          id="joueur-nom"
          type="text"
          value={joueurNom}
          onChange={(e) => setJoueurNom(e.target.value)}
          placeholder="Nom du joueur"
        />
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
                    onClick={() => onEditVariable([v.key])}
                    title={`Régler ${v.label}`}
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

                  <ComposantesInputs
                    noeud={v}
                    chemin={[v.key]}
                    composantesValeurs={composantesValeurs}
                    changerComposante={changerComposante}
                    erreurs={erreurs}
                    onEditPath={onEditVariable}
                  />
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
