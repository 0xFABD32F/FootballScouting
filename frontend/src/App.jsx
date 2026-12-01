import { useEffect, useState } from "react";
import "./App.css";
import { evaluerScouting } from "./api";
import {
  EXEMPLES,
  MODELES_SCOUTING,
  REGLES_DEFAUT,
  VARIABLES_DEFAUT,
} from "./constants";
import StatsForm from "./components/StatsForm";
import ResultCard from "./components/ResultCard";
import StatsChart from "./components/StatsChart";
import MembershipChart from "./components/MembershipChart";
import SubSystemsPanel from "./components/SubSystemsPanel";
import AggregatedChart from "./components/AggregatedChart";
import RulesTable from "./components/RulesTable";
import CriteriaStudio from "./components/CriteriaStudio";
import FinalRulesView from "./components/FinalRulesView";

const STORAGE_KEY_VARS = "scoutlab_fuzzy_variables_v2";
const STORAGE_KEY_REGLES = "scoutlab_fuzzy_regles_v2";

function chargerDepuisStorage(cle, fallback) {
  try {
    const brut = localStorage.getItem(cle);
    if (!brut) return fallback;
    const parsed = JSON.parse(brut);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function construireNoeudValeurs(noeud, exSection) {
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
    res[c.key] = construireNoeudValeurs(c, subEx);
  }
  return res;
}

function synchroniserNoeudValeurs(noeud, existant, exSection) {
  const comps = noeud.composantes || [];
  if (comps.length === 0) {
    if (existant !== undefined && typeof existant !== "object") {
      return existant;
    }
    if (exSection !== undefined && typeof exSection !== "object") {
      return String(exSection);
    }
    return String(Number(((noeud.min + noeud.max) / 2).toFixed(2)));
  }
  const base = existant && typeof existant === "object" ? existant : {};
  const next = {};
  for (const c of comps) {
    const subEx = exSection && typeof exSection === "object" ? exSection[c.key] : undefined;
    next[c.key] = synchroniserNoeudValeurs(c, base[c.key], subEx);
  }
  return next;
}

function construireValeursInitiales(varsList, exemple = EXEMPLES[0]) {
  const vals = {};
  const comps = {};
  for (const v of varsList) {
    if ((v.composantes || []).length > 0) {
      const exComp = (exemple.composantes && exemple.composantes[v.key]) || {};
      comps[v.key] = construireNoeudValeurs(v, exComp);
    } else {
      vals[v.key] = String(
        exemple.valeurs && exemple.valeurs[v.key] !== undefined
          ? exemple.valeurs[v.key]
          : Number(((v.min + v.max) / 2).toFixed(2))
      );
    }
  }
  return { vals, comps };
}

function serialiserNoeud(noeud, estRacine = false) {
  const base = {
    key: noeud.key,
    label: noeud.label,
    unit: noeud.unit || "",
    min: Number(noeud.min),
    max: Number(noeud.max),
    poids: Number(noeud.poids ?? 1.0),
    ensembles: noeud.ensembles,
    composantes: (noeud.composantes || []).map((c) => serialiserNoeud(c, false)),
    sub_regles:
      (noeud.composantes || []).length > 0
        ? (noeud.sub_regles || []).map((r) => ({
            id: r.id,
            groupe: r.groupe || `SIF ${noeud.label}`,
            si: r.si,
            alors: r.alors,
            poids: Number(r.poids ?? 1.0),
          }))
        : null,
  };
  if (estRacine) {
    base.court = noeud.court || noeud.label;
  } else {
    base.inverser = Boolean(noeud.inverser);
  }
  return base;
}

export default function App() {
  const [onglet, setOnglet] = useState("evaluation");
  const [variables, setVariables] = useState(() =>
    chargerDepuisStorage(STORAGE_KEY_VARS, VARIABLES_DEFAUT)
  );
  const [regles, setRegles] = useState(() =>
    chargerDepuisStorage(STORAGE_KEY_REGLES, REGLES_DEFAUT)
  );
  const [selectedPath, setSelectedPath] = useState(() => [variables[0]?.key || "goals_per_90"]);

  const init = construireValeursInitiales(variables, EXEMPLES[0]);
  const [valeurs, setValeurs] = useState(init.vals);
  const [composantesValeurs, setComposantesValeurs] = useState(init.comps);
  const [joueurNom, setJoueurNom] = useState(EXEMPLES[0].joueurNom);

  const [resultat, setResultat] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VARS, JSON.stringify(variables));
    } catch {
      // Ignore storage quota errors
    }
  }, [variables]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REGLES, JSON.stringify(regles));
    } catch {
      // Ignore storage quota errors
    }
  }, [regles]);

  // Synchroniser les champs de saisie lorsqu'une entrée ou sous-composante est ajoutée
  useEffect(() => {
    setValeurs((prev) => {
      const next = { ...prev };
      let modifie = false;
      for (const v of variables) {
        if ((v.composantes || []).length === 0 && next[v.key] === undefined) {
          const exVal = EXEMPLES[0].valeurs[v.key];
          next[v.key] = String(
            exVal !== undefined ? exVal : Number(((v.min + v.max) / 2).toFixed(2))
          );
          modifie = true;
        }
      }
      return modifie ? next : prev;
    });

    setComposantesValeurs((prev) => {
      const next = { ...prev };
      let modifie = false;
      for (const v of variables) {
        if ((v.composantes || []).length > 0) {
          const exComp = (EXEMPLES[0].composantes && EXEMPLES[0].composantes[v.key]) || {};
          const synced = synchroniserNoeudValeurs(v, next[v.key], exComp);
          if (JSON.stringify(synced) !== JSON.stringify(next[v.key])) {
            next[v.key] = synced;
            modifie = true;
          }
        }
      }
      return modifie ? next : prev;
    });
  }, [variables]);

  function appliquerProfilScouter(mode) {
    let nouvVars;
    if (mode === "standard") {
      nouvVars = JSON.parse(JSON.stringify(VARIABLES_DEFAUT));
    } else if (mode === "explosif") {
      nouvVars = [
        ...JSON.parse(JSON.stringify(VARIABLES_DEFAUT)),
        JSON.parse(JSON.stringify(MODELES_SCOUTING[0])),
      ];
    } else {
      nouvVars = [
        ...JSON.parse(JSON.stringify(VARIABLES_DEFAUT)),
        ...JSON.parse(JSON.stringify(MODELES_SCOUTING)),
      ];
    }
    setVariables(nouvVars);
    setRegles(JSON.parse(JSON.stringify(REGLES_DEFAUT)));
    setSelectedPath([nouvVars[0].key]);
    setResultat(null);
    setErreur("");
  }

  async function lancerEvaluation(valsSaisies, compsSaisies) {
    setChargement(true);
    setErreur("");
    try {
      const payload = {
        variables: variables.map((v) => serialiserNoeud(v, true)),
        valeurs: valsSaisies,
        composantes_valeurs: compsSaisies,
        regles: regles.map((r) => ({
          id: r.id,
          groupe: r.groupe,
          si: r.si,
          alors: r.alors,
          poids: Number(r.poids ?? 1.0),
        })),
        joueur_nom: joueurNom,
      };
      const res = await evaluerScouting(payload);
      setResultat(res);
    } catch (e) {
      setResultat(null);
      setErreur(e.message);
    } finally {
      setChargement(false);
    }
  }

  function ouvrirEditeurChemin(chemin) {
    setSelectedPath(Array.isArray(chemin) ? chemin : [chemin]);
    setOnglet("criteres");
  }

  const nbComposees = variables.filter((v) => (v.composantes || []).length > 0).length;

  return (
    <>
      <div className="pitch-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke="rgba(239, 243, 239, 0.25)" strokeWidth="1.25">
            <rect x="60" y="50" width="1080" height="700" />
            <line x1="600" y1="50" x2="600" y2="750" />
            <circle cx="600" cy="400" r="105" />
            <circle cx="600" cy="400" r="3" fill="rgba(239, 243, 239, 0.35)" />
            <rect x="60" y="210" width="165" height="380" />
            <rect x="60" y="300" width="60" height="200" />
            <rect x="975" y="210" width="165" height="380" />
            <rect x="1080" y="300" width="60" height="200" />
            <path d="M 225 320 A 90 90 0 0 1 225 480" />
            <path d="M 975 320 A 90 90 0 0 0 975 480" />
          </g>
        </svg>
      </div>

      <div className="desk-shell">
        <header className="desk-topbar">
          <div className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#e2a83b" strokeWidth="1.75">
                <rect x="2.5" y="4" width="19" height="16" rx="1" />
                <line x1="12" y1="4" x2="12" y2="20" />
                <circle cx="12" cy="12" r="3.2" />
              </svg>
            </div>
            <div>
              <h1 className="brand-title">ScoutLab — Évaluation de l'ailier droit (RW)</h1>
              <p className="brand-subtitle">
                {variables.length} critères actifs
                {nbComposees > 0 ? ` dont ${nbComposees} avec sous-système flou` : ""} — inférence de Mamdani par centroïde
              </p>
            </div>
          </div>

          <nav className="tab-strip" role="tablist" aria-label="Vues de la console">
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "evaluation"}
              className="tab-btn"
              onClick={() => setOnglet("evaluation")}
            >
              Évaluation ailier droit
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "criteres"}
              className="tab-btn"
              onClick={() => setOnglet("criteres")}
            >
              Critères et fonctions d'appartenance
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "regles"}
              className="tab-btn"
              onClick={() => setOnglet("regles")}
            >
              Règles du SIF final ({regles.length})
            </button>
          </nav>
        </header>

        <div className="philosophy-strip">
          <div className="philosophy-group">
            <span className="strip-label">Grille d'analyse :</span>
            <button
              type="button"
              className={`btn-secondary ${variables.length === 6 && nbComposees === 0 ? "is-active" : ""}`}
              onClick={() => appliquerProfilScouter("standard")}
            >
              Ailier droit classique (6)
            </button>
            <button
              type="button"
              className={`btn-secondary ${variables.some((v) => v.key === "acceleration") && variables.length === 7 ? "is-active" : ""}`}
              onClick={() => appliquerProfilScouter("explosif")}
            >
              Ailier droit explosif avec Accélération
            </button>
            <button
              type="button"
              className={`btn-secondary ${variables.length >= 9 ? "is-active" : ""}`}
              onClick={() => appliquerProfilScouter("complet")}
            >
              Grille étendue (9)
            </button>
          </div>

          <div className="complement-note">
            Partition complémentaire : la somme des degrés vaut 1,00 sur chaque critère.
          </div>
        </div>

        <main>
          {onglet === "evaluation" ? (
            <div className="desk-workspace">
              <section aria-label="Saisie des données de l'ailier droit">
                <StatsForm
                  variables={variables}
                  valeurs={valeurs}
                  setValeurs={setValeurs}
                  composantesValeurs={composantesValeurs}
                  setComposantesValeurs={setComposantesValeurs}
                  joueurNom={joueurNom}
                  setJoueurNom={setJoueurNom}
                  onSubmit={lancerEvaluation}
                  onEditVariable={ouvrirEditeurChemin}
                  onOpenStudio={() => setOnglet("criteres")}
                  chargement={chargement}
                  valeursCalculees={resultat?.valeurs_utilisees}
                />
              </section>

              <section className="report-stack" aria-label="Rapport de repérage" aria-live="polite">
                {erreur && (
                  <div className="glass-sheet alert-box error" role="alert">
                    <strong>Évaluation impossible :</strong> {erreur}
                  </div>
                )}

                {!resultat && !erreur && (
                  <div className="glass-sheet">
                    <div className="sheet-head">
                      <h2>Feuille de verdict (Ailier droit)</h2>
                      <button type="button" className="btn-secondary" onClick={() => setOnglet("criteres")}>
                        Régler les critères
                      </button>
                    </div>
                    <p className="sheet-lead">
                      Renseignez les données de l'ailier droit à gauche, puis cliquez sur « Évaluer le profil » pour calculer son score sur 100, les sorties des sous-systèmes et les règles activées.
                    </p>
                    <div className="empty-specimen" aria-hidden="true">
                      <div className="verdict-header" style={{ borderBottom: "none", marginBottom: 0, paddingBottom: 0 }}>
                        <div className="verdict-score-block">
                          <span className="verdict-number">—</span>
                          <span className="verdict-denom">/ 100</span>
                        </div>
                        <div className="verdict-meta">
                          <div className="verdict-title-row">
                            <span className="verdict-player">{joueurNom || "Joueur observé"}</span>
                            <span className="verdict-poste">Ailier droit (RW)</span>
                          </div>
                          <div className="partition-track">
                            <div className="seg-low" style={{ width: "20%" }} />
                            <div className="seg-mid" style={{ width: "45%" }} />
                            <div className="seg-high" style={{ width: "35%" }} />
                          </div>
                          <div className="partition-readout">
                            <span>Aperçu de la répartition complémentaire (Faible, Moyen, Excellent)</span>
                            <span>Σ = 1,00</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {resultat && (
                  <>
                    <ResultCard
                      resultat={resultat}
                      joueurNom={joueurNom}
                    />
                    <StatsChart
                      variables={variables}
                      valeursUtilisees={resultat.valeurs_utilisees}
                    />
                    <MembershipChart
                      variables={variables}
                      degres={resultat.degres}
                    />
                    <SubSystemsPanel sousSystemes={resultat.sous_systemes} />
                    <AggregatedChart
                      courbe={resultat.courbe_agregee}
                      score={resultat.score}
                    />
                    <RulesTable
                      regles={resultat.regles_activees}
                      variables={variables}
                    />
                  </>
                )}
              </section>
            </div>
          ) : onglet === "criteres" ? (
            <CriteriaStudio
              variables={variables}
              setVariables={setVariables}
              selectedPath={selectedPath}
              setSelectedPath={setSelectedPath}
              onResetDefaults={() => appliquerProfilScouter("standard")}
            />
          ) : (
            <FinalRulesView
              variables={variables}
              regles={regles}
              setRegles={setRegles}
            />
          )}
        </main>
      </div>
    </>
  );
}
