import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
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
    <div className="charts-grid-2">
      <div className="carte">
        <h2>Radar tactique du joueur</h2>
        <p className="note">Signature athlétique & technique normalisée sur l'ensemble des critères actifs.</p>
        <div style={{ height: 290 }}>
          <ResponsiveContainer>
            <RadarChart data={data} outerRadius="72%">
              <PolarGrid stroke="rgba(255,255,255,0.14)" />
              <PolarAngleAxis
                dataKey="name"
                tick={{ fill: "#cbd5e1", fontSize: 11 }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 100]}
                tick={{ fill: "#64748b", fontSize: 10 }}
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(6, 22, 16, 0.92)",
                  border: "1px solid rgba(52,211,153,0.35)",
                  borderRadius: 10,
                  color: "#f8fafc",
                }}
                formatter={(value, _name, item) => [
                  `${item.payload.valeur} ${item.payload.unit} (${value}%)`,
                  item.payload.fullLabel,
                ]}
              />
              <Radar
                name="Profil"
                dataKey="pourcentage"
                stroke="#34d399"
                fill="#10b981"
                fillOpacity={0.35}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="carte">
        <h2>Critères normalisés ({variables.length})</h2>
        <p className="note">Valeur ramenée en % du domaine (inclut les sorties calculées des sous-SIF).</p>
        <div style={{ height: 290 }}>
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ left: 6, right: 18 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis
                type="number"
                domain={[0, 100]}
                unit="%"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                stroke="rgba(255,255,255,0.2)"
              />
              <YAxis
                type="category"
                dataKey="name"
                width={110}
                tick={{ fill: "#e2e8f0", fontSize: 11 }}
                stroke="rgba(255,255,255,0.2)"
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(6, 22, 16, 0.92)",
                  border: "1px solid rgba(52,211,153,0.35)",
                  borderRadius: 10,
                  color: "#f8fafc",
                }}
                formatter={(value, _name, item) => [
                  `${item.payload.valeur} ${item.payload.unit} (${value}%)`,
                  item.payload.fullLabel,
                ]}
              />
              <Bar dataKey="pourcentage" fill="#22d3ee" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
