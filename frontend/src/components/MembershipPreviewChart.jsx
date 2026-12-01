import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  evaluerEnsemblesComplementaires,
  genererCourbeComplementaire,
} from "../fuzzyMath";

export default function MembershipPreviewChart({
  ensembles,
  min,
  max,
  unit = "",
  hauteur = 210,
  valeurInitiale,
}) {
  const milieu = Number(((min + max) / 2).toFixed(2));
  const [testVal, setTestVal] = useState(
    valeurInitiale !== undefined ? valeurInitiale : milieu
  );

  const valBornee = Math.min(max, Math.max(min, Number(testVal) || min));

  const courbe = useMemo(
    () => genererCourbeComplementaire(ensembles, min, max, 81),
    [ensembles, min, max]
  );

  const degresTest = useMemo(
    () => evaluerEnsemblesComplementaires(valBornee, ensembles),
    [valBornee, ensembles]
  );

  const step = Math.max(0.01, Number(((max - min) / 100).toFixed(3)));
  const somme = (degresTest.faible + degresTest.moyen + degresTest.eleve).toFixed(2);

  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ height: hauteur }}>
        <ResponsiveContainer>
          <AreaChart data={courbe} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis
              dataKey="x"
              type="number"
              domain={[min, max]}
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
                fontSize: 12,
              }}
              formatter={(v) => Number(v).toFixed(3)}
              labelFormatter={(x) => `Valeur : ${x}${unit ? ` ${unit}` : ""}`}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area
              type="linear"
              dataKey="faible"
              name="Faible"
              stroke="#fb7185"
              fill="#fb7185"
              fillOpacity={0.18}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Area
              type="linear"
              dataKey="moyen"
              name="Moyen"
              stroke="#fbbf24"
              fill="#fbbf24"
              fillOpacity={0.18}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Area
              type="linear"
              dataKey="eleve"
              name="Élevé"
              stroke="#34d399"
              fill="#34d399"
              fillOpacity={0.2}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <ReferenceLine
              x={valBornee}
              stroke="#e2e8f0"
              strokeDasharray="4 3"
              strokeWidth={1.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          marginTop: 10,
          padding: "10px 12px",
          borderRadius: 12,
          background: "rgba(0,0,0,0.24)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            marginBottom: 6,
            fontSize: "0.8rem",
          }}
        >
          <span style={{ color: "#cbd5e1" }}>
            Simulation complémentaire à <strong>{valBornee}</strong> {unit}
          </span>
          <span className="tag-sum" style={{ fontFamily: "var(--mono)", fontSize: "0.76rem", color: "#6ee7b7" }}>
            Σ = {somme}
          </span>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={valBornee}
          onChange={(e) => setTestVal(Number(e.target.value))}
        />
        <div className="comp-pills" style={{ marginTop: 6 }}>
          <span className="tag-f">Faible : {degresTest.faible.toFixed(2)}</span>
          <span className="tag-m">Moyen : {degresTest.moyen.toFixed(2)}</span>
          <span className="tag-e">Élevé : {degresTest.eleve.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
