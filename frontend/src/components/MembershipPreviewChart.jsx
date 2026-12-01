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
  hauteur = 200,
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
    <div style={{ marginTop: 14 }}>
      <div style={{ height: hauteur }}>
        <ResponsiveContainer>
          <AreaChart data={courbe} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,243,239,0.08)" />
            <XAxis
              dataKey="x"
              type="number"
              domain={[min, max]}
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
              labelFormatter={(x) => `Valeur : ${x}${unit ? ` ${unit}` : ""}`}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area
              type="linear"
              dataKey="faible"
              name="Faible"
              stroke="#d96b75"
              fill="#d96b75"
              fillOpacity={0.14}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Area
              type="linear"
              dataKey="moyen"
              name="Moyen"
              stroke="#e2a83b"
              fill="#e2a83b"
              fillOpacity={0.14}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Area
              type="linear"
              dataKey="eleve"
              name="Élevé"
              stroke="#4cc38a"
              fill="#4cc38a"
              fillOpacity={0.16}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <ReferenceLine
              x={valBornee}
              stroke="#eff3ef"
              strokeDasharray="4 3"
              strokeWidth={1.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          marginTop: 10,
          paddingTop: 10,
          borderTop: "1px solid var(--chalk-line)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            marginBottom: 4,
            fontSize: "0.82rem",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span style={{ color: "var(--chalk-muted)" }}>
            Simulation à <strong style={{ color: "var(--chalk-ink)" }}>{valBornee} {unit}</strong>
          </span>
          <span className="readout-sum">Σ = {somme}</span>
        </div>
        <input
          type="range"
          aria-label="Simuler une valeur sur la courbe d'appartenance"
          min={min}
          max={max}
          step={step}
          value={valBornee}
          onChange={(e) => setTestVal(Number(e.target.value))}
        />
        <div className="partition-readout" style={{ marginTop: 4 }}>
          <span className="readout-low">Faible {degresTest.faible.toFixed(2)}</span>
          <span className="readout-mid">Moyen {degresTest.moyen.toFixed(2)}</span>
          <span className="readout-high">Élevé {degresTest.eleve.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
