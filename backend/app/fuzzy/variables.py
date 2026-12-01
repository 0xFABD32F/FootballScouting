"""Définition des variables floues : entrées par défaut, sortie et modèles pour le scouting.

Chaque ensemble est un triangle (a, b, c), voir membership.py.
Les degrés d'appartenance calculés par fuzzifier() sont normalisés pour être
complémentaires (leur somme vaut toujours 1.0).
"""
from .membership import evaluer_ensembles_complementaires

ENTREES = {
    "goals_per_90": {
        "label": "Buts / 90",
        "court": "Buts",
        "unit": "/90",
        "min": 0, "max": 1,
        "poids": 1.0,
        "ensembles": {
            "faible": (0, 0, 0.30),
            "moyen": (0.10, 0.40, 0.70),
            "eleve": (0.40, 1, 1),
        },
        "composantes": [],
    },
    "assists_per_90": {
        "label": "Passes décisives / 90",
        "court": "Passes déc.",
        "unit": "/90",
        "min": 0, "max": 1,
        "poids": 1.0,
        "ensembles": {
            "faible": (0, 0, 0.15),
            "moyen": (0.05, 0.20, 0.40),
            "eleve": (0.25, 1, 1),
        },
        "composantes": [],
    },
    "dribbling_success": {
        "label": "Dribbles réussis (%)",
        "court": "Dribbles",
        "unit": "%",
        "min": 0, "max": 100,
        "poids": 1.0,
        "ensembles": {
            "faible": (0, 0, 50),
            "moyen": (35, 55, 75),
            "eleve": (60, 100, 100),
        },
        "composantes": [],
    },
    "key_passes_per_90": {
        "label": "Passes clés / 90",
        "court": "Passes clés",
        "unit": "/90",
        "min": 0, "max": 5,
        "poids": 1.0,
        "ensembles": {
            "faible": (0, 0, 1.2),
            "moyen": (0.5, 1.8, 3),
            "eleve": (2, 5, 5),
        },
        "composantes": [],
    },
    "crossing_accuracy": {
        "label": "Précision des centres (%)",
        "court": "Centres",
        "unit": "%",
        "min": 0, "max": 100,
        "poids": 1.0,
        "ensembles": {
            "faible": (0, 0, 35),
            "moyen": (20, 45, 70),
            "eleve": (55, 100, 100),
        },
        "composantes": [],
    },
    "progressive_carries_per_90": {
        "label": "Courses progressives / 90",
        "court": "Courses prog.",
        "unit": "/90",
        "min": 0, "max": 10,
        "poids": 1.0,
        "ensembles": {
            "faible": (0, 0, 3),
            "moyen": (1.5, 4.5, 7),
            "eleve": (5, 10, 10),
        },
        "composantes": [],
    },
}

# Modèles d'entrées additionnelles (dont des entrées hiérarchiques composées)
MODELES_ENTREES = [
    {
        "key": "acceleration",
        "label": "Accélération",
        "court": "Accél.",
        "unit": "/100",
        "min": 0,
        "max": 100,
        "poids": 0.85,
        "ensembles": {
            "faible": (0, 0, 45),
            "moyen": (25, 50, 75),
            "eleve": (55, 100, 100),
        },
        "composantes": [
            {
                "key": "vitesse_max",
                "label": "Vitesse maximale",
                "unit": "km/h",
                "min": 22,
                "max": 38,
                "poids": 1.0,
                "inverser": False,
                "ensembles": {
                    "faible": (22, 22, 29),
                    "moyen": (27, 31, 35),
                    "eleve": (33, 38, 38),
                },
            },
            {
                "key": "temps_reaction",
                "label": "Temps de réaction",
                "unit": "s",
                "min": 0.10,
                "max": 0.50,
                "poids": 1.0,
                "inverser": True,
                "ensembles": {
                    "eleve": (0.10, 0.10, 0.24),
                    "moyen": (0.18, 0.28, 0.38),
                    "faible": (0.32, 0.50, 0.50),
                },
            },
            {
                "key": "distance_deplacement",
                "label": "Distance de déplacement",
                "unit": "m",
                "min": 5,
                "max": 35,
                "poids": 1.0,
                "inverser": False,
                "ensembles": {
                    "faible": (5, 5, 15),
                    "moyen": (12, 20, 28),
                    "eleve": (24, 35, 35),
                },
            },
        ],
    },
    {
        "key": "pressing_defensif",
        "label": "Pressing défensif / 90",
        "court": "Pressing",
        "unit": "/90",
        "min": 0,
        "max": 30,
        "poids": 0.75,
        "ensembles": {
            "faible": (0, 0, 12),
            "moyen": (8, 15, 22),
            "eleve": (18, 30, 30),
        },
        "composantes": [],
    },
    {
        "key": "endurance_match",
        "label": "Endurance & Volume de jeu",
        "court": "Endurance",
        "unit": "/100",
        "min": 0,
        "max": 100,
        "poids": 0.80,
        "ensembles": {
            "faible": (0, 0, 45),
            "moyen": (25, 55, 80),
            "eleve": (60, 100, 100),
        },
        "composantes": [
            {
                "key": "distance_totale",
                "label": "Distance parcourue / 90",
                "unit": "km",
                "min": 7,
                "max": 13,
                "poids": 1.0,
                "inverser": False,
                "ensembles": {
                    "faible": (7, 7, 9.5),
                    "moyen": (8.8, 10.3, 11.8),
                    "eleve": (11.0, 13, 13),
                },
            },
            {
                "key": "sprints_haute_intensite",
                "label": "Sprints haute intensité / 90",
                "unit": "sprints",
                "min": 5,
                "max": 45,
                "poids": 1.0,
                "inverser": False,
                "ensembles": {
                    "faible": (5, 5, 18),
                    "moyen": (14, 24, 34),
                    "eleve": (28, 45, 45),
                },
            },
        ],
    },
]

SORTIE = {
    "nom": "performance_rw",
    "min": 0, "max": 100,
    "ensembles": {
        "faible": (0, 0, 40),
        "moyen": (20, 50, 80),
        "excellent": (60, 100, 100),
    },
}


def fuzzifier(nom, x, ensembles=None):
    """Renvoie les degrés d'appartenance complémentaires de x (somme = 1.0).

    Exemple : un joueur peut être moyen à 0.5, fort à 0.4 et faible à 0.1.
    """
    cibles = ensembles if ensembles is not None else ENTREES[nom]["ensembles"]
    return evaluer_ensembles_complementaires(x, cibles)
