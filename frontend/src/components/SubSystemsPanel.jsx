import { Fragment } from "react";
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

function SousSystemeBloc({ sub, parentLabel = null }) {
  return (
    <Fragment>
      <div className="glass-sheet">
        <div className="sheet-head">
          <div>
            <h2>
              Sous-système flou : {sub.label} — {sub.valeur_calculee.toFixed(2)} {sub.unit}
            </h2>
            {parentLabel && (
              <span style={{ fontSize: "0.78rem", color: "var(--sub-fis-cyan)" }}>
                Composante de « {parentLabel} »
              </span>
            )}
          </div>
          <span style={{ fontSize: "0.8rem", color: "var(--chalk-muted)", fontVariantNumeric: "tabular-nums" }}>
            Domaine [{sub.min} à {sub.max}] · {sub.regles_activees.length} règles actives
          </span>
        </div>

        <div className="two-col-split" style={{ alignItems: "start" }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Composante</th>
                  <th className="num">Valeur</th>
                  <th className="num">F</th>
                  <th className="num">M</th>
                  <th className="num">É</th>
                  <th className="num">Σ</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(sub.degres_composantes).map(([compKey, d]) => {
                  const lbl = (sub.labels_composantes && sub.labels_composantes[compKey]) || compKey;
                  const val = sub.valeurs_composantes && sub.valeurs_composantes[compKey];
                  const f = d.faible ?? 0;
                  const m = d.moyen ?? 0;
                  const e = d.eleve ?? 0;
                  return (
                    <tr key={compKey}>
                      <td>{lbl}</td>
                      <td className="num">{typeof val === "number" ? val.toFixed(2) : val}</td>
                      <td className="num readout-low">{f.toFixed(2)}</td>
                      <td className="num readout-mid">{m.toFixed(2)}</td>
                      <td className="num readout-high">{e.toFixed(2)}</td>
                      <td className="num readout-sum">{(f + m + e).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div>
            <h3 style={{ fontSize: "0.9rem", marginBottom: 8 }}>
              Agrégation et centroïde ({sub.label})
            </h3>
            <div style={{ height: 210 }}>
              <ResponsiveContainer>
                <AreaChart data={sub.courbe_agregee}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,243,239,0.08)" />
                  <XAxis
                    dataKey="x"
                    type="number"
                    domain={[sub.min, sub.max]}
                    tick={{ fill: "#a3b3aa", fontSize: 11 }}
                    stroke="rgba(239,243,239,0.2)"
                  />
                  <YAxis
                    domain={[0, 1]}
                    tick={{ fill: "#a3b3aa", fontSize: 11 }}
                    stroke="rgba(239,243,239,0.2)"
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#0f2219",
                      border: "1px solid rgba(239,243,239,0.24)",
                      borderRadius: 6,
                      color: "#eff3ef",
                      fontSize: 12,
                    }}
                    formatter={(v) => Number(v).toFixed(3)}
                    labelFormatter={(x) => `${sub.label} : ${x}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="y"
                    stroke="#5cb8c9"
                    fill="#5cb8c9"
                    fillOpacity={0.24}
                    strokeWidth={2}
                  />
                  <ReferenceLine
                    x={sub.valeur_calculee}
                    stroke="#e2a83b"
                    strokeWidth={2}
                    label={{ value: sub.valeur_calculee.toFixed(1), position: "top", fill: "#e2a83b", fontSize: 12 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {(sub.sous_systemes || []).map((enfant) => (
        <SousSystemeBloc key={`${sub.key}.${enfant.key}`} sub={enfant} parentLabel={sub.label} />
      ))}
    </Fragment>
  );
}

export default function SubSystemsPanel({ sousSystemes }) {
  if (!sousSystemes || sousSystemes.length === 0) return null;

  return (
    <>
      {sousSystemes.map((sub) => (
        <SousSystemeBloc key={sub.key} sub={sub} />
      ))}
    </>
  );
}
