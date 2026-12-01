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
    <div className="carte">
      <h2>Courbe agrégée globale & Centroïde</h2>
      <p className="note">La ligne dorée marque le centre de gravité (score final de recrutement).</p>
      <div style={{ height: 270 }}>
        <ResponsiveContainer>
          <AreaChart data={courbe}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis
              dataKey="x"
              type="number"
              domain={[0, 100]}
              ticks={[0, 20, 40, 60, 80, 100]}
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
                border: "1px solid rgba(52,211,153,0.35)",
                borderRadius: 10,
                color: "#f8fafc",
              }}
              formatter={(v) => Number(v).toFixed(3)}
              labelFormatter={(x) => `Performance : ${x} / 100`}
            />
            <Area
              type="monotone"
              dataKey="y"
              stroke="#34d399"
              fill="#10b981"
              fillOpacity={0.35}
            />
            <ReferenceLine
              x={score}
              stroke="#fbbf24"
              strokeWidth={2.5}
              label={{ value: score.toFixed(1), position: "top", fill: "#fbbf24", fontSize: 12 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
