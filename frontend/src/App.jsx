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

const STORAGE_KEY_VARS = "scoutlab_fuzzy_variables_v1";
const STORAGE_KEY_REGLES = "scoutlab_fuzzy_regles_v1";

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

function construireValeursInitiales(varsList, exemple = EXEMPLES[0]) {
  const vals = {};
  const comps = {};
  for (const v of varsList) {
    if ((v.composantes || []).length > 0) {
      comps[v.key] = {};
      const exComp = (exemple.composantes && exemple.composantes[v.key]) || {};
      for (const c of v.composantes) {
        comps[v.key][c.key] = String(
          exComp[c.key] !== undefined
            ? exComp[c.key]
            : Number(((c.min + c.max) / 2).toFixed(2))
        );
      }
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

export default function App() {
  const [onglet, setOnglet] = useState("evaluation");
  const [variables, setVariables] = useState(() =>
    chargerDepuisStorage(STORAGE_KEY_VARS, VARIABLES_DEFAUT)
  );
  const [regles, setRegles] = useState(() =>
    chargerDepuisStorage(STORAGE_KEY_REGLES, REGLES_DEFAUT)
  );
  const [selectedKey, setSelectedKey] = useState(() => variables[0]?.key || "goals_per_90");

  const init = construireValeursInitiales(variables, EXEMPLES[0]);
  const [valeurs, setValeurs] = useState(init.vals);
  const [composantesValeurs, setComposantesValeurs] = useState(init.comps);
  const [joueurNom, setJoueurNom] = useState(EXEMPLES[0].joueurNom);
  const [poste, setPoste] = useState(EXEMPLES[0].poste);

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
        const comps = v.composantes || [];
        if (comps.length > 0) {
          const curr = { ...(next[v.key] || {}) };
          const exComp = (EXEMPLES[0].composantes && EXEMPLES[0].composantes[v.key]) || {};
          for (const c of comps) {
            if (curr[c.key] === undefined) {
              curr[c.key] = String(
                exComp[c.key] !== undefined
                  ? exComp[c.key]
                  : Number(((c.min + c.max) / 2).toFixed(2))
              );
              modifie = true;
            }
          }
          next[v.key] = curr;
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
    setSelectedKey(nouvVars[0].key);
    setResultat(null);
    setErreur("");
  }

  async function lancerEvaluation(valsSaisies, compsSaisies) {
    setChargement(true);
    setErreur("");
    try {
      const payload = {
        variables: variables.map((v) => ({
          key: v.key,
          label: v.label,
          court: v.court || v.label,
          unit: v.unit || "",
          min: Number(v.min),
          max: Number(v.max),
          poids: Number(v.poids ?? 1.0),
          ensembles: v.ensembles,
          composantes: (v.composantes || []).map((c) => ({
            key: c.key,
            label: c.label,
            unit: c.unit || "",
            min: Number(c.min),
            max: Number(c.max),
            poids: Number(c.poids ?? 1.0),
            inverser: Boolean(c.inverser),
            ensembles: c.ensembles,
          })),
        })),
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
        poste,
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

  function ouvrirEditeurCritere(key) {
    setSelectedKey(key);
    setOnglet("criteres");
  }

  const nbComposees = variables.filter((v) => (v.composantes || []).length > 0).length;

  return (
    <>
      {/* Tracé tactique du terrain en arrière-plan (repère spatial du sujet) */}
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
              <h1 className="brand-title">ScoutLab — Repérage par logique floue</h1>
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
              Évaluation joueur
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
              Ailier classique (6)
            </button>
            <button
              type="button"
              className={`btn-secondary ${variables.some((v) => v.key === "acceleration") && variables.length === 7 ? "is-active" : ""}`}
              onClick={() => appliquerProfilScouter("explosif")}
            >
              Ailier explosif avec Accélération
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
              <section aria-label="Saisie de la fiche joueur">
                <StatsForm
                  variables={variables}
                  valeurs={valeurs}
                  setValeurs={setValeurs}
                  composantesValeurs={composantesValeurs}
                  setComposantesValeurs={setComposantesValeurs}
                  joueurNom={joueurNom}
                  setJoueurNom={setJoueurNom}
                  poste={poste}
                  setPoste={setPoste}
                  onSubmit={lancerEvaluation}
                  onEditVariable={ouvrirEditeurCritere}
                  onOpenStudio={() => setOnglet("criteres")}
                  chargement={chargement}
                  valeursCalculees={resultat?.valeurs_utilisees}
                />
              </section>

              <section className="report-stack" aria-label="Rapport de repérage" aria-live="polite">
                {erreur && (
                  <div className="glass-sheet alert-box error" role="alert">
                    <strong>Évaluation impossible :</strong> {erreur}. Vérifiez les bornes saisies puis relancez l'analyse.
                  </div>
                )}

                {!resultat && !erreur && (
                  <div className="glass-sheet">
                    <div className="sheet-head">
                      <h2>Feuille de verdict</h2>
                      <button type="button" className="btn-secondary" onClick={() => setOnglet("criteres")}>
                        Régler les critères
                      </button>
                    </div>
                    <p className="sheet-lead">
                      Renseignez les données du joueur à gauche (ou sélectionnez un profil type), puis cliquez sur « Évaluer le profil » pour calculer son score sur 100 et la partition complémentaire de chaque critère.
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
                            <span className="verdict-poste">{poste}</span>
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
                      poste={poste}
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
          ) : (
            <CriteriaStudio
              variables={variables}
              setVariables={setVariables}
              regles={regles}
              setRegles={setRegles}
              selectedKey={selectedKey}
              setSelectedKey={setSelectedKey}
              onResetDefaults={() => appliquerProfilScouter("standard")}
            />
          )}
        </main>
      </div>
    </>
  );
}
