"""API FastAPI : évaluation football scouting par logique floue hiérarchique (Mamdani)."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .fuzzy.analysis import categorie, points_forts_faibles
from .fuzzy.inference import GRILLE, AucuneRegleActivee, evaluer, evaluer_scouting
from .fuzzy.rules import REGLES
from .fuzzy.variables import ENTREES, MODELES_ENTREES, SORTIE
from .schemas import (
    JoueurStats,
    ResultatEvaluation,
    ResultatScouting,
    ScoutingEvaluationRequest,
)

app = FastAPI(title="ScoutLab Fuzzy Evaluator")

# Autorise le frontend React (Vite : 5173/4173, Create React App : 3000) à appeler l'API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://localhost:3000",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/defaults")
def defaults():
    """Renvoie la configuration par défaut (entrées, modèles composables, sortie et règles)."""
    variables = [{"key": key, **cfg} for key, cfg in ENTREES.items()]
    return {
        "variables": variables,
        "modeles": MODELES_ENTREES,
        "sortie": SORTIE,
        "regles": REGLES,
    }


@app.post("/evaluate", response_model=ResultatEvaluation)
def evaluate(joueur: JoueurStats):
    stats = joueur.model_dump()

    try:
        res = evaluer(stats)
    except AucuneRegleActivee as e:
        raise HTTPException(status_code=422, detail=str(e))

    score = res["score"]
    nom_categorie, degres_cat = categorie(score)
    forts, faibles = points_forts_faibles(res["degres"])

    # 1 point sur 10 de la grille (101 points) : suffisant pour un graphique
    courbe = [
        {"x": float(x), "y": float(y)}
        for x, y in zip(GRILLE[::10], res["agregat"][::10])
    ]

    return {
        "score": round(score, 2),
        "categorie": nom_categorie,
        "degres_categorie": {k: round(v, 3) for k, v in degres_cat.items()},
        "points_forts": forts,
        "points_faibles": faibles,
        "degres": res["degres"],
        "regles_activees": [a for a in res["activations"] if a["force"] > 0],
        "courbe_agregee": courbe,
    }


@app.post("/evaluate/scouting", response_model=ResultatScouting)
def evaluate_scouting(requete: ScoutingEvaluationRequest):
    """Évalue un profil joueur selon les critères, fonctions d'appartenance et composantes du scouter."""
    variables_list = [v.model_dump() for v in requete.variables]
    regles_list = [r.model_dump() for r in requete.regles] if requete.regles is not None else None

    try:
        res = evaluer_scouting(
            variables_list=variables_list,
            valeurs=requete.valeurs,
            composantes_valeurs=requete.composantes_valeurs,
            regles_personnalisees=regles_list,
        )
    except (AucuneRegleActivee, ValueError) as e:
        raise HTTPException(status_code=422, detail=str(e))

    score = res["score"]
    nom_categorie, degres_cat = categorie(score)
    labels = {v["key"]: v["label"] for v in variables_list}
    forts, faibles = points_forts_faibles(res["degres"], labels=labels)

    courbe = [
        {"x": float(x), "y": float(y)}
        for x, y in zip(GRILLE[::10], res["agregat"][::10])
    ]

    return {
        "score": round(score, 2),
        "categorie": nom_categorie,
        "degres_categorie": degres_cat,
        "points_forts": forts,
        "points_faibles": faibles,
        "degres": res["degres"],
        "regles_activees": [a for a in res["activations"] if a["force"] > 0],
        "courbe_agregee": courbe,
        "valeurs_utilisees": res["valeurs_utilisees"],
        "sous_systemes": res["sous_systemes"],
    }
