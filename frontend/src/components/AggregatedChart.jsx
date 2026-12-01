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

export default function AggregatedChart({ courbe, score }) {
  return (
    <div className="glass-sheet">
      <div className="sheet-head">
        <h2>Courbe agrégée globale</h2>
        <span className="complement-note">Centroïde à {score.toFixed(2)} / 100</span>
      </div>
      <p className="sheet-lead">
        Enveloppe issue de l'agrégation MAX des règles activées ; la ligne verticale repère le centre de gravité.
      </p>
      <div style={{ height: 260 }}>
        <ResponsiveContainer>
          <AreaChart data={courbe}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,243,239,0.08)" />
            <XAxis
              dataKey="x"
              type="number"
              domain={[0, 100]}
              ticks={[0, 20, 40, 60, 80, 100]}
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
              labelFormatter={(x) => `Performance : ${x} / 100`}
            />
            <Area
              type="monotone"
              dataKey="y"
              stroke="#4cc38a"
              fill="#4cc38a"
              fillOpacity={0.24}
              strokeWidth={2}
            />
            <ReferenceLine
              x={score}
              stroke="#e2a83b"
              strokeWidth={2}
              label={{ value: score.toFixed(1), position: "top", fill: "#e2a83b", fontSize: 12 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
