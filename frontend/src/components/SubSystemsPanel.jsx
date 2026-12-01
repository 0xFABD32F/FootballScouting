import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function SubSystemsPanel({ sousSystemes }) {
  if (!sousSystemes || sousSystemes.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {sousSystemes.map((sub) => (
        <div key={sub.key} className="carte" style={{ borderColor: "rgba(34, 211, 238, 0.3)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div>
              <span className="badge-sif" style={{ marginBottom: 6, display: "inline-block" }}>
                Sous-système d'inférence floue (Mamdani)
              </span>
              <h2 style={{ margin: 0 }}>
                {sub.label} — Sortie calculée : {sub.valeur_calculee.toFixed(2)} {sub.unit}
              </h2>
            </div>
            <div style={{ fontSize: "0.82rem", color: "#94a3b8" }}>
              Domaine [{sub.min} → {sub.max}] • {sub.regles_activees.length} règles actives
            </div>
          </div>

          <div className="charts-grid-2">
            <div>
              <h3>Composantes & Degrés complémentaires</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                {Object.entries(sub.degres_composantes).map(([compKey, d]) => {
                  const lbl = (sub.labels_composantes && sub.labels_composantes[compKey]) || compKey;
                  const val = sub.valeurs_composantes && sub.valeurs_composantes[compKey];
                  const f = d.faible ?? 0;
                  const m = d.moyen ?? 0;
                  const e = d.eleve ?? 0;
                  return (
                    <div
                      key={compKey}
                      style={{
                        background: "rgba(0,0,0,0.26)",
                        border: "1px solid rgba(255,255,255,0.09)",
                        borderRadius: 12,
                        padding: "9px 11px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: 5 }}>
                        <strong>{lbl}</strong>
                        <span style={{ color: "#67e8f9", fontFamily: "var(--mono)" }}>
                          {val}
                        </span>
                      </div>
                      <div className="comp-stacked-bar">
                        <div className="seg-faible" style={{ width: `${f * 100}%` }} />
                        <div className="seg-moyen" style={{ width: `${m * 100}%` }} />
                        <div className="seg-eleve" style={{ width: `${e * 100}%` }} />
                      </div>
                      <div className="comp-pills">
                        <span className="tag-f">F {f.toFixed(2)}</span>
                        <span className="tag-m">M {m.toFixed(2)}</span>
                        <span className="tag-e">É {e.toFixed(2)}</span>
                        <span className="tag-sum">Σ {(f + m + e).toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3>Agrégation du sous-système ({sub.label})</h3>
              <div style={{ height: 220 }}>
                <ResponsiveContainer>
                  <AreaChart data={sub.courbe_agregee}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis
                      dataKey="x"
                      type="number"
                      domain={[sub.min, sub.max]}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      stroke="rgba(255,255,255,0.2)"
                    />
                    <YAxis
                      domain={[0, 1]}
                      tick={{ fill: "#94a3b8", fontSize: 11 }}
                      stroke="rgba(255,255,255,0.2)"
                    />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(6, 22, 16, 0.92)",
                        border: "1px solid rgba(34,211,238,0.4)",
                        borderRadius: 10,
                        color: "#f8fafc",
                      }}
                      formatter={(v) => Number(v).toFixed(3)}
                      labelFormatter={(x) => `${sub.label} : ${x}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="y"
                      stroke="#22d3ee"
                      fill="#22d3ee"
                      fillOpacity={0.32}
                    />
                    <ReferenceLine
                      x={sub.valeur_calculee}
                      stroke="#fde047"
                      strokeWidth={2}
                      label={{ value: sub.valeur_calculee.toFixed(1), position: "top", fill: "#fde047", fontSize: 12 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
