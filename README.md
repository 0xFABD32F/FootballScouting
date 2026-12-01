# ScoutLab Fuzzy — Évaluation Football par Logique Floue Hiérarchique

Application de **scouting football** basée sur un **système d'inférence floue (SIF) de Mamdani** avec défuzzification par centroïde, conçue pour s'adapter aux critères propres à chaque recruteur.

## Fonctionnalités principales

- **Fonctions d'appartenance complémentaires** : pour chaque critère (ou composante), les degrés d'appartenance (`Faible`, `Moyen`, `Élevé`) sont normalisés pour toujours s'additionner à `1.00` (par ex. `Moyen = 0.50`, `Fort = 0.40`, `Faible = 0.10`).
- **Ajustement des fonctions existantes** : modification interactive des intervalles triangulaires `(a, b, c)`, partition automatique (Ruspini), inversion de sens (ex. *plus bas = meilleur*) et prévisualisation en temps réel.
- **Ajout d'entrées personnalisées** : création de nouveaux critères accompagnés de leur domaine, poids d'importance et intervalles d'appartenance.
- **Entrées composées (Sous-SIF hiérarchique)** : possibilité de définir des composantes pour une entrée (ex. *Accélération* calculée via un sous-système flou à partir de *Vitesse maximale*, *Temps de réaction* et *Distance de déplacement*).
- **Règles configurables & Interface Glassmorphique** : thème stade nocturne/tactique avec radar joueur, barres complémentaires à 100 %, courbes agrégées et détail des sous-systèmes.

---

## Démarrage rapide avec Docker (recommandé)

Prérequis : [Docker](https://www.docker.com/) et Docker Compose installés.

À la racine du projet :

```bash
docker compose up --build
```

Services exposés :
- **Interface Web (Frontend React + Vite)** : http://localhost:5173
- **API Backend (FastAPI)** : http://localhost:8000
- **Documentation interactive (Swagger)** : http://localhost:8000/docs

### Commandes Docker utiles

```bash
# Démarrer en arrière-plan
docker compose up -d --build

# Exécuter les tests unitaires backend dans le conteneur
docker compose exec backend pytest

# Voir les logs
docker compose logs -f

# Arrêter les conteneurs
docker compose down
```

---

## Démarrage sans Docker (développement local)

### Backend (FastAPI)

```bash
cd backend
python -m venv venv
# Linux / macOS :
source venv/bin/activate
# Windows :
# venv\Scripts\activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Tests unitaires :
```bash
cd backend
pytest
```

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

---

## Structure du projet

```text
rw-fuzzy/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py              # Endpoints FastAPI (/health, /defaults, /evaluate, /evaluate/scouting)
│   │   ├── schemas.py           # Validation Pydantic des critères, composantes et règles
│   │   └── fuzzy/
│   │       ├── membership.py    # Triangles, normalisation complémentaire (Σ=1), Ruspini
│   │       ├── variables.py     # Critères par défaut et modèles composés (Accélération, Endurance...)
│   │       ├── rules.py         # Règles de base et génération dynamique (entrées / composantes)
│   │       ├── inference.py     # Moteur Mamdani hiérarchique (sous-SIF + SIF global)
│   │       ├── defuzzification.py
│   │       └── analysis.py      # Catégorie complémentaire et points forts / faibles
│   └── tests/
│       ├── test_membership.py
│       └── test_scouting.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── App.jsx              # Interface principale & profils scouter
        ├── fuzzyMath.js         # Calculs complémentaires côté client
        ├── constants.js         # Critères par défaut, modèles et profils exemples
        ├── api.js               # Appels vers l'API FastAPI
        └── components/          # StatsForm, CriteriaStudio, IntervalEditor, SubSystemsPanel, graphiques...
```
