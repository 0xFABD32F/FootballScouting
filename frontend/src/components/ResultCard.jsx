export default function ResultCard({ resultat, joueurNom, poste }) {
  const { score, categorie, degres_categorie, points_forts, points_faibles } = resultat;
  const catClass = categorie.toLowerCase();
  const f = degres_categorie?.faible ?? 0;
  const m = degres_categorie?.moyen ?? 0;
  const ex = degres_categorie?.excellent ?? 0;

  return (
    <div className="glass-sheet verdict-sheet">
      <div className="verdict-header">
        <div className="verdict-score-block">
          <span className="verdict-number">{score.toFixed(1)}</span>
          <span className="verdict-denom">/ 100</span>
        </div>

        <div className="verdict-meta">
          <div className="verdict-title-row">
            <h2 className="verdict-player">{joueurNom || "Joueur observé"}</h2>
            <span className="verdict-poste">{poste || "Ailier Droit (RW)"}</span>
            <span className={`status-tag ${catClass}`}>{categorie}</span>
          </div>

          <div className="partition-meter" style={{ marginTop: 6 }}>
            <div className="partition-track" style={{ height: 8 }}>
              <div className="seg-low" style={{ width: `${f * 100}%` }} />
              <div className="seg-mid" style={{ width: `${m * 100}%` }} />
              <div className="seg-high" style={{ width: `${ex * 100}%` }} />
            </div>
            <div className="partition-readout">
              <span className="readout-low">Faible {(f * 100).toFixed(0)} %</span>
              <span className="readout-mid">Moyen {(m * 100).toFixed(0)} %</span>
              <span className="readout-high">Excellent {(ex * 100).toFixed(0)} %</span>
              <span className="readout-sum">Σ {(f + m + ex).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="two-col-split scouting-lists">
        <div>
          <h3>Points d'appui</h3>
          {points_forts.length === 0 ? (
            <p style={{ color: "var(--chalk-muted)", fontSize: "0.86rem" }}>
              Aucun critère nettement dominant
            </p>
          ) : (
            <ul className="trait-list">
              {points_forts.map((p) => (
                <li key={p} className="trait-item">
                  <span className="trait-dot high" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3>Axes de progression</h3>
          {points_faibles.length === 0 ? (
            <p style={{ color: "var(--chalk-muted)", fontSize: "0.86rem" }}>
              Aucun déficit critique relevé
            </p>
          ) : (
            <ul className="trait-list">
              {points_faibles.map((p) => (
                <li key={p} className="trait-item">
                  <span className="trait-dot low" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
