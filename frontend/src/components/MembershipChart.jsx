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
  const actifs = variables.filter((v) => degres[v.key]);
  const data = actifs.map((v) => ({
    name: v.court || v.label,
    fullLabel: v.label,
    Faible: degres[v.key].faible ?? 0,
    Moyen: degres[v.key].moyen ?? 0,
    Élevé: degres[v.key].eleve ?? 0,
  }));

  return (
    <div className="glass-sheet">
      <div className="sheet-head">
        <h2>Degrés d'appartenance complémentaires</h2>
        <span className="complement-note">Somme normalisée à 1,00 par critère</span>
      </div>

      <div style={{ height: 270, marginBottom: 16 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(239,243,239,0.08)" />
            <XAxis
              dataKey="name"
              interval={0}
              tick={{ fill: "#eff3ef", fontSize: 11 }}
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
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Faible" stackId="comp" fill="#d96b75" />
            <Bar dataKey="Moyen" stackId="comp" fill="#e2a83b" />
            <Bar dataKey="Élevé" stackId="comp" fill="#4cc38a" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Critère</th>
              <th className="num">Faible</th>
              <th className="num">Moyen</th>
              <th className="num">Élevé</th>
              <th className="num">Somme</th>
            </tr>
          </thead>
          <tbody>
            {actifs.map((v) => {
              const d = degres[v.key];
              const f = d.faible ?? 0;
              const m = d.moyen ?? 0;
              const e = d.eleve ?? 0;
              return (
                <tr key={v.key}>
                  <td>{v.label}</td>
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
    </div>
  );
}
