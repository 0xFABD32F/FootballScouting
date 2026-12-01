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

  // Persister les critères et règles du scouter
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

  // Assurer que toute nouvelle entrée ou composante possède une valeur initiale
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
      {/* Motif terrain de football tactique en arrière-plan */}
      <div className="stadium-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke="rgba(52, 211, 153, 0.35)" strokeWidth="1.5">
            <rect x="60" y="50" width="1080" height="700" rx="8" />
            <line x1="600" y1="50" x2="600" y2="750" />
            <circle cx="600" cy="400" r="105" />
            <circle cx="600" cy="400" r="4" fill="rgba(52, 211, 153, 0.45)" />
            <rect x="60" y="210" width="165" height="380" />
            <rect x="60" y="300" width="60" height="200" />
            <rect x="975" y="210" width="165" height="380" />
            <rect x="1080" y="300" width="60" height="200" />
            <path d="M 225 320 A 90 90 0 0 1 225 480" />
            <path d="M 975 320 A 90 90 0 0 0 975 480" />
          </g>
        </svg>
      </div>

      <div className="page">
        <header className="hero-header">
          <div className="hero-brand">
            <div className="hero-crest" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6ee7b7" strokeWidth="1.8">
                <circle cx="12" cy="12" r="9.5" />
                <polygon points="12,6.5 16.5,9.8 14.8,15.2 9.2,15.2 7.5,9.8" />
                <line x1="12" y1="2.5" x2="12" y2="6.5" />
                <line x1="21" y1="9" x2="16.5" y2="9.8" />
                <line x1="17.5" y1="19.5" x2="14.8" y2="15.2" />
                <line x1="6.5" y1="19.5" x2="9.2" y2="15.2" />
                <line x1="3" y1="9" x2="7.5" y2="9.8" />
              </svg>
            </div>
            <div className="hero-title-group">
              <h1>ScoutLab Fuzzy</h1>
              <p>
                Scouting Football & Logique Floue Hiérarchique • {variables.length} critères actifs
                {nbComposees > 0 ? ` (${nbComposees} composé${nbComposees > 1 ? "s" : ""})` : ""}
              </p>
            </div>
          </div>

          <div className="hero-actions">
            <nav className="nav-tabs" aria-label="Navigation principale">
              <button
                type="button"
                className={`nav-tab ${onglet === "evaluation" ? "actif" : ""}`}
                onClick={() => setOnglet("evaluation")}
              >
                Évaluation joueur
              </button>
              <button
                type="button"
                className={`nav-tab ${onglet === "criteres" ? "actif" : ""}`}
                onClick={() => setOnglet("criteres")}
              >
                Critères & Fonctions d'appartenance
              </button>
            </nav>
          </div>
        </header>

        <div className="scouter-bar">
          <div className="scouter-bar-left">
            <span className="scouter-bar-label">Philosophie Scouter :</span>
            <button
              type="button"
              className={`secondaire ${variables.length === 6 && nbComposees === 0 ? "actif-pill" : ""}`}
              onClick={() => appliquerProfilScouter("standard")}
            >
              Ailier Classique (6)
            </button>
            <button
              type="button"
              className={`secondaire ${variables.some((v) => v.key === "acceleration") && variables.length === 7 ? "actif-pill" : ""}`}
              onClick={() => appliquerProfilScouter("explosif")}
            >
              Ailier Explosif (+ Accélération SIF)
            </button>
            <button
              type="button"
              className={`secondaire ${variables.length >= 9 ? "actif-pill" : ""}`}
              onClick={() => appliquerProfilScouter("complet")}
            >
              Scouting Avancé (9 critères)
            </button>
          </div>

          <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
            Degrés complémentaires garantis : <strong style={{ color: "#6ee7b7" }}>Σ μ(x) = 1.00</strong>
          </div>
        </div>

        {onglet === "evaluation" ? (
          <div className="grille">
            <div>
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
            </div>

            <div className="resultats">
              {erreur && <div className="carte erreur">Erreur : {erreur}</div>}

              {!resultat && !erreur && (
                <div className="carte vide">
                  <h2 style={{ justifyContent: "center" }}>Prêt pour l'analyse tactique</h2>
                  <p className="note" style={{ marginBottom: 14 }}>
                    Ajustez les statistiques du joueur (et les composantes des critères composés comme l'Accélération), puis cliquez sur « Évaluer le profil joueur ».
                  </p>
                  <button type="button" className="secondaire" onClick={() => setOnglet("criteres")}>
                    Personnaliser les critères & fonctions d'appartenance
                  </button>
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
            </div>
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
      </div>
    </>
  );
}
