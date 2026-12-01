export default function RulesTable({ regles, variables = [] }) {
  const triees = [...regles].sort((a, b) => b.force - a.force);
  const labelsMap = Object.fromEntries(variables.map((v) => [v.key, v.court || v.label]));

  return (
    <div className="carte">
      <h2>Règles activées ({regles.length})</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Règle</th>
              <th>Groupe</th>
              <th>Conditions (SI)</th>
              <th>Conclusion</th>
              <th>Force</th>
            </tr>
          </thead>
          <tbody>
            {triees.map((r) => (
              <tr key={r.id}>
                <td><code>{r.id}</code></td>
                <td>{r.groupe}</td>
                <td style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>
                  {r.si
                    ? Object.entries(r.si)
                        .map(([k, ens]) => `${labelsMap[k] || k} = ${ens}`)
                        .join(" ET ")
                    : "—"}
                </td>
                <td>
                  <span className={`badge ${r.alors}`}>{r.alors}</span>
                </td>
                <td style={{ minWidth: 110 }}>
                  <div className="barre-fond">
                    <div className="barre" style={{ width: `${r.force * 100}%` }} />
                  </div>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "0.8rem" }}>
                    {r.force.toFixed(3)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
