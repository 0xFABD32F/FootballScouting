import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export default function StatsChart({ variables, valeursUtilisees }) {
  const data = variables.map((v) => {
    const val = Number(valeursUtilisees[v.key] ?? v.min);
    const etendue = v.max - v.min || 1;
    const pct = Math.max(0, Math.min(100, ((val - v.min) / etendue) * 100));
    return {
      name: v.court || v.label,
      fullLabel: v.label,
      pourcentage: Number(pct.toFixed(1)),
      valeur: Number(val.toFixed(2)),
      unit: v.unit || "",
      compose: (v.composantes || []).length > 0,
    };
  });

  return (
    <div className="glass-sheet">
      <div className="sheet-head">
        <h2>Profil tactique et valeurs retenues</h2>
        <span style={{ fontSize: "0.8rem", color: "var(--chalk-muted)" }}>
          {variables.length} critères ramenés sur 0–100 %
        </span>
      </div>

      <div className="two-col-split" style={{ alignItems: "center" }}>
        <div style={{ height: 280 }}>
          <ResponsiveContainer>
            <RadarChart data={data} outerRadius="74%">
              <PolarGrid stroke="rgba(239,243,239,0.14)" />
              <PolarAngleAxis
                dataKey="name"
                tick={{ fill: "#eff3ef", fontSize: 11 }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 100]}
                tick={{ fill: "#73867b", fontSize: 10 }}
              />
              <Tooltip
                contentStyle={{
                  background: "#0f2219",
                  border: "1px solid rgba(239,243,239,0.24)",
                  borderRadius: 6,
                  color: "#eff3ef",
                  fontSize: 12,
                }}
                formatter={(value, _name, item) => [
                  `${item.payload.valeur} ${item.payload.unit} (${value} %)`,
                  item.payload.fullLabel,
                ]}
              />
              <Radar
                name="Profil"
                dataKey="pourcentage"
                stroke="#e2a83b"
                fill="#e2a83b"
                fillOpacity={0.26}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Critère</th>
                <th className="num">Valeur</th>
                <th className="num">Indice</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.fullLabel}>
                  <td>
                    {row.fullLabel}
                    {row.compose && (
                      <span style={{ display: "block", fontSize: "0.73rem", color: "var(--sub-fis-cyan)" }}>
                        Calculé par sous-SIF
                      </span>
                    )}
                  </td>
                  <td className="num">
                    {row.valeur} {row.unit}
                  </td>
                  <td className="num">{row.pourcentage.toFixed(0)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
