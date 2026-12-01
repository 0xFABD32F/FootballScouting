import { partitionRuspini, validerEnsembles } from "../fuzzyMath";
import MembershipPreviewChart from "./MembershipPreviewChart";

const SETS_META = [
  { key: "faible", titre: "Faible", cls: "faible" },
  { key: "moyen", titre: "Moyen", cls: "moyen" },
  { key: "eleve", titre: "Élevé", cls: "eleve" },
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
        <span style={{ color: "var(--chalk-muted)", fontSize: "0.83rem" }}>
          Triangles (a ≤ b ≤ c) normalisés automatiquement pour garantir Σ = 1,00.
        </span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onChange(partitionRuspini(min, max, inverser))}
          >
            Partition auto (Ruspini)
          </button>
          {onToggleInverser && (
            <button
              type="button"
              className={`btn-secondary ${inverser ? "is-active" : ""}`}
              onClick={() => {
                const next = !inverser;
                onToggleInverser(next);
                onChange(partitionRuspini(min, max, next));
              }}
              title="Utile par exemple pour un temps de réaction : plus la valeur est basse, meilleur est le joueur"
            >
              {inverser ? "Sens inversé (bas optimal)" : "Inverser le sens"}
            </button>
          )}
        </div>
      </div>

      <div className="interval-row-grid">
        {SETS_META.map((s) => {
          const [a, b, c] = ensembles[s.key] || [min, min, max];
          return (
            <div key={s.key} className={`interval-column ${s.cls}`}>
              <strong style={{ fontSize: "0.86rem" }}>{s.titre}</strong>
              <div className="abc-grid">
                {["a", "b", "c"].map((lbl, idx) => (
                  <div key={lbl}>
                    <label className="field-label" style={{ fontSize: "0.73rem" }}>
                      {lbl === "a" ? "Début a" : lbl === "b" ? "Sommet b" : "Fin c"}
                    </label>
                    <input
                      type="number"
                      aria-label={`${s.titre} ${lbl}`}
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
        <div className="alert-box error" role="alert">
          {verification.erreurs.map((err, i) => (
            <div key={i}>{err}</div>
          ))}
        </div>
      )}

      {verification.valide && !verification.couvertureComplete && (
        <div className="alert-box warn" role="status">
          Une portion du domaine [{min}, {max}] n'est couverte par aucun triangle. Utilisez « Partition auto (Ruspini) » ou élargissez les intervalles.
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
