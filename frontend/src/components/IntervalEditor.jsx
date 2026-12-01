import { partitionRuspini, validerEnsembles } from "../fuzzyMath";
import MembershipPreviewChart from "./MembershipPreviewChart";

const SETS_META = [
  { key: "faible", titre: "Faible", cls: "faible" },
  { key: "moyen", titre: "Moyen", cls: "moyen" },
  { key: "eleve", titre: "Élevé / Fort", cls: "eleve" },
];

export default function IntervalEditor({
  ensembles,
  min,
  max,
  unit = "",
  inverser = false,
  onChange,
  onToggleInverser,
  hauteurGraph = 200,
}) {
  const verification = validerEnsembles(ensembles, min, max);
  const step = Math.max(0.01, Number(((max - min) / 100).toFixed(3)));

  function majPoint(setKey, index, raw) {
    const val = raw === "" ? 0 : Number(raw);
    if (Number.isNaN(val)) return;
    const courant = [...ensembles[setKey]];
    courant[index] = val;
    onChange({
      ...ensembles,
      [setKey]: courant,
    });
  }

  function appliquerRuspini(modeInverse = inverser) {
    onChange(partitionRuspini(min, max, modeInverse));
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span className="note" style={{ margin: 0 }}>
          Définition des triangles (a ≤ b ≤ c) — normalisés automatiquement pour que Σ = 1.
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <button
            type="button"
            className="secondaire"
            onClick={() => appliquerRuspini(inverser)}
          >
            Partition auto (Ruspini)
          </button>
          {onToggleInverser && (
            <button
              type="button"
              className={`secondaire ${inverser ? "actif-pill" : ""}`}
              onClick={() => {
                const next = !inverser;
                onToggleInverser(next);
                onChange(partitionRuspini(min, max, next));
              }}
              title="Utile par ex. pour un temps de réaction : plus la valeur est petite, meilleur est le joueur"
            >
              {inverser ? "Sens inversé actif (bas = fort)" : "Inverser (bas = meilleur)"}
            </button>
          )}
        </div>
      </div>

      <div className="interval-grid">
        {SETS_META.map((s) => {
          const [a, b, c] = ensembles[s.key] || [min, min, max];
          return (
            <div key={s.key} className={`interval-box ${s.cls}`}>
              <strong style={{ fontSize: "0.86rem" }}>{s.titre}</strong>
              <div className="abc-inputs">
                {["a (début)", "b (sommet)", "c (fin)"].map((lbl, idx) => (
                  <div key={lbl} className="abc-field">
                    <label>{lbl}</label>
                    <input
                      type="number"
                      step={step}
                      min={min}
                      max={max}
                      value={[a, b, c][idx]}
                      onChange={(e) => majPoint(s.key, idx, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {!verification.valide && (
        <div className="alert-error">
          {verification.erreurs.map((err, i) => (
            <div key={i}>• {err}</div>
          ))}
        </div>
      )}

      {verification.valide && !verification.couvertureComplete && (
        <div className="alert-warning">
          Attention : une zone du domaine [{min}, {max}] n'est couverte par aucun triangle.
          Utilisez « Partition auto » ou élargissez les intervalles pour éviter les trous.
        </div>
      )}

      {verification.valide && (
        <MembershipPreviewChart
          ensembles={ensembles}
          min={min}
          max={max}
          unit={unit}
          hauteur={hauteurGraph}
        />
      )}
    </div>
  );
}
