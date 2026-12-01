export default function RulesTable({ regles, variables = [] }) {
  const triees = [...regles].sort((a, b) => b.force - a.force);
  const labelsMap = Object.fromEntries(variables.map((v) => [v.key, v.court || v.label]));

  return (
    <div className="glass-sheet">
      <div className="sheet-head">
        <h2>Règles activées ({regles.length})</h2>
        <span style={{ fontSize: "0.8rem", color: "var(--chalk-muted)" }}>
          Triées par force d'activation décroissante
        </span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Règle</th>
              <th>Groupe</th>
              <th>Conditions (SI)</th>
              <th>Conclusion</th>
              <th className="num">Force</th>
            </tr>
          </thead>
          <tbody>
            {triees.map((r) => (
              <tr key={r.id}>
                <td><code>{r.id}</code></td>
                <td>{r.groupe}</td>
                <td style={{ color: "var(--chalk-muted)", fontSize: "0.82rem" }}>
                  {r.si
                    ? Object.entries(r.si)
                        .map(([k, ens]) => `${labelsMap[k] || k} = ${ens}`)
                        .join(" ET ")
                    : "—"}
                </td>
                <td>
                  <span className={`status-tag ${r.alors}`}>{r.alors}</span>
                </td>
                <td className="num" style={{ minWidth: 150 }}>
                  <span className="force-track" aria-hidden="true">
                    <span className="force-fill" style={{ display: "block", width: `${r.force * 100}%` }} />
                  </span>
                  <span>{r.force.toFixed(3)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
