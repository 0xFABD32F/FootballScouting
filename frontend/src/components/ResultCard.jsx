export default function ResultCard({ resultat, joueurNom, poste }) {
  const { score, categorie, degres_categorie, points_forts, points_faibles } = resultat;
  const catClass = categorie.toLowerCase();
  const f = degres_categorie?.faible ?? 0;
  const m = degres_categorie?.moyen ?? 0;
  const ex = degres_categorie?.excellent ?? 0;

  return (
    <div className="carte">
      <div className="result-hero">
        <div className={`score-ring ${catClass}`}>
          <div className="score-val">{score.toFixed(1)}</div>
          <div className="score-max">/ 100</div>
        </div>

        <div className="result-summary">
          <div className="player-badge-row">
            <span className="player-name">{joueurNom || "Joueur observé"}</span>
            <span className="poste-pill">{poste || "Ailier Droit (RW)"}</span>
            <span className={`badge ${catClass}`}>{categorie}</span>
          </div>

          <p className="note" style={{ marginBottom: 8 }}>
            Degrés d'appartenance complémentaires du verdict (Σ = {(f + m + ex).toFixed(2)}) :
          </p>

          <div className="comp-stacked-bar" style={{ height: 9, marginBottom: 7 }}>
            <div className="seg-faible" style={{ width: `${f * 100}%` }} />
            <div className="seg-moyen" style={{ width: `${m * 100}%` }} />
            <div className="seg-eleve" style={{ width: `${ex * 100}%` }} />
          </div>

          <div className="comp-pills">
            <span className="tag-f">Faible : {(f * 100).toFixed(0)}%</span>
            <span className="tag-m">Moyen : {(m * 100).toFixed(0)}%</span>
            <span className="tag-e">Excellent : {(ex * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      <div className="deux-colonnes">
        <div>
          <h3>Points forts identifiés</h3>
          {points_forts.length === 0 ? (
            <p className="note">Aucun point fort nettement dominant</p>
          ) : (
            <div className="pill-list">
              {points_forts.map((p) => (
                <span key={p} className="stat-pill fort">
                  ▲ {p}
                </span>
              ))}
            </div>
          )}
        </div>
        <div>
          <h3>Axes d'amélioration</h3>
          {points_faibles.length === 0 ? (
            <p className="note">Aucun point faible critique</p>
          ) : (
            <div className="pill-list">
              {points_faibles.map((p) => (
                <span key={p} className="stat-pill faible">
                  ▼ {p}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
