import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function MembershipChart({ variables, degres }) {
  const data = variables
    .filter((v) => degres[v.key])
    .map((v) => ({
      name: v.court || v.label,
      Faible: degres[v.key].faible ?? 0,
      Moyen: degres[v.key].moyen ?? 0,
      Élevé: degres[v.key].eleve ?? 0,
    }));

  return (
    <div className="carte">
      <h2>Degrés d'appartenance complémentaires (Σ = 1.00)</h2>
      <p className="note">
        Chaque statistique est décomposée de manière complémentaire entre Faible, Moyen et Élevé (leur somme vaut toujours 1.00).
      </p>

      <div style={{ height: 290 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis
              dataKey="name"
              interval={0}
              tick={{ fill: "#cbd5e1", fontSize: 11 }}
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
                border: "1px solid rgba(52,211,153,0.35)",
                borderRadius: 10,
                color: "#f8fafc",
              }}
              formatter={(v) => Number(v).toFixed(3)}
            />
            <Legend />
            <Bar dataKey="Faible" stackId="comp" fill="#fb7185" />
            <Bar dataKey="Moyen" stackId="comp" fill="#fbbf24" />
            <Bar dataKey="Élevé" stackId="comp" fill="#34d399" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 10,
          marginTop: 14,
        }}
      >
        {variables
          .filter((v) => degres[v.key])
          .map((v) => {
            const d = degres[v.key];
            const somme = ((d.faible ?? 0) + (d.moyen ?? 0) + (d.eleve ?? 0)).toFixed(2);
            return (
              <div
                key={v.key}
                style={{
                  padding: "9px 11px",
                  borderRadius: 12,
                  background: "rgba(0,0,0,0.25)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: 4 }}>
                  <strong>{v.court || v.label}</strong>
                  <span style={{ color: "#6ee7b7", fontFamily: "var(--mono)" }}>Σ {somme}</span>
                </div>
                <div className="comp-pills">
                  <span className="tag-f">F {(d.faible ?? 0).toFixed(2)}</span>
                  <span className="tag-m">M {(d.moyen ?? 0).toFixed(2)}</span>
                  <span className="tag-e">É {(d.eleve ?? 0).toFixed(2)}</span>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
