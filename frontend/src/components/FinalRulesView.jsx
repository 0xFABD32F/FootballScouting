import { useState } from "react";
import { REGLES_DEFAUT } from "../constants";

export default function FinalRulesView({ variables, regles, setRegles }) {
  const [var1, setVar1] = useState(variables[0]?.key || "");
  const [ens1, setEns1] = useState("eleve");
  const [var2, setVar2] = useState("");
  const [ens2, setEns2] = useState("eleve");
  const [var3, setVar3] = useState("");
  const [ens3, setEns3] = useState("eleve");
  const [alors, setAlors] = useState("excellent");
  const [groupe, setGroupe] = useState("Règle scouter");
  const [poids, setPoids] = useState(1.0);
  const [filtreGroupe, setFiltreGroupe] = useState("tous");

  const labelsMap = Object.fromEntries(variables.map((v) => [v.key, v.label]));
  const varKeysSet = new Set(variables.map((v) => v.key));

  const groupesDisponibles = Array.from(new Set(regles.map((r) => r.groupe)));
  const reglesFiltrees =
    filtreGroupe === "tous" ? regles : regles.filter((r) => r.groupe === filtreGroupe);

  function ajouterRegle(e) {
    e.preventDefault();
    const k1 = var1 && varKeysSet.has(var1) ? var1 : variables[0]?.key;
    if (!k1) return;

    const si = { [k1]: ens1 };
    if (var2 && var2 !== k1 && varKeysSet.has(var2)) {
      si[var2] = ens2;
    }
    if (var3 && var3 !== k1 && var3 !== var2 && varKeysSet.has(var3)) {
      si[var3] = ens3;
    }

    const nouvelle = {
      id: `RF_${Date.now().toString().slice(-4)}`,
      groupe: groupe.trim() || "Règle scouter",
      si,
      alors,
      poids: Math.min(1, Math.max(0.1, Number(poids) || 1.0)),
      personnalisee: true,
    };

    setRegles((prev) => [nouvelle, ...prev]);
  }

  function majPoidsRegle(id, nouveauPoids) {
    const val = Math.min(1, Math.max(0.1, Number(nouveauPoids) || 1));
    setRegles((prev) => prev.map((r) => (r.id === id ? { ...r, poids: val } : r)));
  }

  function supprimerRegle(id) {
    setRegles((prev) => prev.filter((r) => r.id !== id));
  }

  function reinitialiserRegles() {
    setRegles(JSON.parse(JSON.stringify(REGLES_DEFAUT)));
    setFiltreGroupe("tous");
  }

  return (
    <div className="report-stack">
      <div className="glass-sheet">
        <div className="sheet-head">
          <h2>Règles d'inférence du SIF final (Ailier droit)</h2>
          <button type="button" className="btn-text" onClick={reinitialiserRegles}>
            Restaurer les 20 règles de base
          </button>
        </div>
        <p className="sheet-lead">
          Cette section définit exclusivement les règles qui produisent la sortie finale (score de l'ailier droit sur 100). Les règles internes des composantes se définissent directement dans l'onglet « Critères et fonctions d'appartenance ».
        </p>

        <form
          onSubmit={ajouterRegle}
          style={{
            paddingBottom: 18,
            borderBottom: "1px solid var(--chalk-line)",
            marginBottom: 18,
          }}
        >
          <h3 style={{ fontSize: "0.95rem", marginBottom: 10 }}>
            Ajouter une règle pour le SIF final
          </h3>

          <div className="form-grid-3" style={{ marginBottom: 10 }}>
            <div>
              <label className="field-label" htmlFor="fr-v1">SI critère 1</label>
              <select
                id="fr-v1"
                value={var1 && varKeysSet.has(var1) ? var1 : variables[0]?.key || ""}
                onChange={(e) => setVar1(e.target.value)}
              >
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="fr-e1">EST</label>
              <select id="fr-e1" value={ens1} onChange={(e) => setEns1(e.target.value)}>
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="fr-groupe">Groupe</label>
              <input
                id="fr-groupe"
                type="text"
                value={groupe}
                onChange={(e) => setGroupe(e.target.value)}
                placeholder="Ex. Profil offensif"
              />
            </div>
          </div>

          <div className="form-grid-3" style={{ marginBottom: 10 }}>
            <div>
              <label className="field-label" htmlFor="fr-v2">ET critère 2 (optionnel)</label>
              <select id="fr-v2" value={var2} onChange={(e) => setVar2(e.target.value)}>
                <option value="">Aucun</option>
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="fr-e2">EST</label>
              <select id="fr-e2" value={ens2} onChange={(e) => setEns2(e.target.value)} disabled={!var2}>
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="fr-alors">ALORS Performance Ailier droit</label>
              <select id="fr-alors" value={alors} onChange={(e) => setAlors(e.target.value)}>
                <option value="excellent">Excellent</option>
                <option value="moyen">Moyen</option>
                <option value="faible">Faible</option>
              </select>
            </div>
          </div>

          <div className="form-grid-3" style={{ alignItems: "end" }}>
            <div>
              <label className="field-label" htmlFor="fr-v3">ET critère 3 (optionnel)</label>
              <select id="fr-v3" value={var3} onChange={(e) => setVar3(e.target.value)}>
                <option value="">Aucun</option>
                {variables.map((v) => (
                  <option key={v.key} value={v.key}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="fr-e3">EST</label>
              <select id="fr-e3" value={ens3} onChange={(e) => setEns3(e.target.value)} disabled={!var3}>
                <option value="faible">Faible</option>
                <option value="moyen">Moyen</option>
                <option value="eleve">Élevé</option>
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "92px 1fr", gap: 10, alignItems: "end" }}>
              <div>
                <label className="field-label" htmlFor="fr-poids">Poids</label>
                <input
                  id="fr-poids"
                  type="number"
                  min="0.1"
                  max="1"
                  step="0.1"
                  value={poids}
                  onChange={(e) => setPoids(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary">
                Ajouter au SIF final
              </button>
            </div>
          </div>
        </form>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <h3 style={{ fontSize: "0.95rem" }}>
            Base de règles actives ({reglesFiltrees.length} sur {regles.length})
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label className="field-label" htmlFor="fr-filtre" style={{ margin: 0 }}>
              Filtrer par groupe :
            </label>
            <select
              id="fr-filtre"
              style={{ width: "auto", minWidth: 180 }}
              value={filtreGroupe}
              onChange={(e) => setFiltreGroupe(e.target.value)}
            >
              <option value="tous">Tous les groupes</option>
              {groupesDisponibles.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Groupe</th>
                <th>Conditions (SI)</th>
                <th>Sortie (ALORS)</th>
                <th className="num">Poids</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {reglesFiltrees.map((r) => {
                const applicable = Object.keys(r.si || {}).every((k) => varKeysSet.has(k));
                return (
                  <tr key={r.id} style={{ opacity: applicable ? 1 : 0.45 }}>
                    <td><code>{r.id}</code></td>
                    <td>{r.groupe}</td>
                    <td style={{ color: "var(--chalk-muted)" }}>
                      {Object.entries(r.si || {})
                        .map(([k, ens]) => `${labelsMap[k] || k} = ${ens}`)
                        .join(" ET ")}
                      {!applicable && (
                        <span style={{ display: "block", fontSize: "0.73rem", color: "#efb1b7" }}>
                          Critère absent de la grille active (ignorée)
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`status-tag ${r.alors}`}>{r.alors}</span>
                    </td>
                    <td className="num" style={{ width: 92 }}>
                      <input
                        type="number"
                        aria-label={`Poids de la règle ${r.id}`}
                        min="0.1"
                        max="1"
                        step="0.1"
                        value={r.poids ?? 1}
                        onChange={(e) => majPoidsRegle(r.id, e.target.value)}
                        style={{ minHeight: 30, padding: "4px 6px", textAlign: "right" }}
                      />
                    </td>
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
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
