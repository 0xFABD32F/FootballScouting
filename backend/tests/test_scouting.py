import pytest

from app.fuzzy.analysis import categorie
from app.fuzzy.inference import evaluer, evaluer_scouting
from app.fuzzy.membership import evaluer_ensembles_complementaires, partition_ruspini_defaut
from app.fuzzy.variables import ENTREES, MODELES_ENTREES


def test_complementarite_somme_egale_un():
    ensembles = {
        "faible": (0, 0, 50),
        "moyen": (20, 50, 80),
        "eleve": (40, 100, 100),
    }
    for x in [0, 15, 35, 45, 50, 65, 90, 100]:
        degres = evaluer_ensembles_complementaires(x, ensembles)
        assert sum(degres.values()) == pytest.approx(1.0, abs=1e-4)


def test_trois_degres_simultanes_complementaires():
    ensembles = {
        "faible": (0, 0, 60),
        "moyen": (20, 50, 80),
        "eleve": (40, 100, 100),
    }
    degres = evaluer_ensembles_complementaires(45, ensembles)
    assert degres["faible"] > 0
    assert degres["moyen"] > 0
    assert degres["eleve"] > 0
    assert sum(degres.values()) == pytest.approx(1.0, abs=1e-4)


def test_partition_ruspini_inverser():
    ens = partition_ruspini_defaut(0.10, 0.50, inverser=True)
    deg_rapide = evaluer_ensembles_complementaires(0.10, ens)
    deg_lent = evaluer_ensembles_complementaires(0.50, ens)
    assert deg_rapide["eleve"] == 1.0
    assert deg_lent["faible"] == 1.0


def test_scouting_entree_composee_acceleration():
    vars_list = [{"key": k, **v} for k, v in ENTREES.items()] + [MODELES_ENTREES[0]]
    valeurs = {
        "goals_per_90": 0.5,
        "assists_per_90": 0.3,
        "dribbling_success": 72,
        "key_passes_per_90": 2.5,
        "crossing_accuracy": 60,
        "progressive_carries_per_90": 6,
    }
    comp_valeurs = {
        "acceleration": {
            "vitesse_max": 36.0,
            "temps_reaction": 0.14,
            "distance_deplacement": 30.0,
        }
    }
    res = evaluer_scouting(vars_list, valeurs, comp_valeurs)
    assert 0 <= res["score"] <= 100
    assert len(res["sous_systemes"]) == 1
    sub = res["sous_systemes"][0]
    assert sub["key"] == "acceleration"
    assert sub["valeur_calculee"] > 75
    for deg in res["degres"].values():
        assert sum(deg.values()) == pytest.approx(1.0, abs=1e-4)

    _, deg_cat = categorie(res["score"])
    assert sum(deg_cat.values()) == pytest.approx(1.0, abs=1e-4)


def test_composantes_recursives_multi_niveaux():
    vars_list = [{"key": k, **v} for k, v in ENTREES.items()] + [
        {
            "key": "acceleration",
            "label": "Accélération",
            "min": 0,
            "max": 100,
            "poids": 0.9,
            "ensembles": {"faible": (0, 0, 45), "moyen": (25, 50, 75), "eleve": (55, 100, 100)},
            "composantes": [
                {
                    "key": "explosivite",
                    "label": "Explosivité au départ",
                    "min": 0,
                    "max": 100,
                    "poids": 1.0,
                    "ensembles": {"faible": (0, 0, 45), "moyen": (25, 50, 75), "eleve": (55, 100, 100)},
                    "composantes": [
                        {
                            "key": "temps_reaction",
                            "label": "Temps de réaction",
                            "min": 0.1,
                            "max": 0.5,
                            "poids": 1.0,
                            "inverser": True,
                            "ensembles": {"eleve": (0.1, 0.1, 0.24), "moyen": (0.18, 0.28, 0.38), "faible": (0.32, 0.5, 0.5)},
                            "composantes": [],
                        },
                        {
                            "key": "demarrage_5m",
                            "label": "Vitesse sur 5m",
                            "min": 10,
                            "max": 30,
                            "poids": 1.0,
                            "ensembles": {"faible": (10, 10, 18), "moyen": (15, 20, 25), "eleve": (22, 30, 30)},
                            "composantes": [],
                        },
                    ],
                    "sub_regles": [
                        {"id": "E1", "groupe": "SIF Explosivité", "si": {"temps_reaction": "eleve", "demarrage_5m": "eleve"}, "alors": "eleve", "poids": 1.0},
                        {"id": "E2", "groupe": "SIF Explosivité", "si": {"temps_reaction": "moyen"}, "alors": "moyen", "poids": 1.0},
                        {"id": "E3", "groupe": "SIF Explosivité", "si": {"temps_reaction": "faible"}, "alors": "faible", "poids": 1.0},
                    ],
                },
                {
                    "key": "vitesse_max",
                    "label": "Vitesse maximale",
                    "min": 22,
                    "max": 38,
                    "poids": 1.0,
                    "ensembles": {"faible": (22, 22, 29), "moyen": (27, 31, 35), "eleve": (33, 38, 38)},
                    "composantes": [],
                },
            ],
            "sub_regles": [
                {"id": "A1", "groupe": "SIF Accélération", "si": {"explosivite": "eleve", "vitesse_max": "eleve"}, "alors": "eleve", "poids": 1.0},
                {"id": "A2", "groupe": "SIF Accélération", "si": {"explosivite": "moyen"}, "alors": "moyen", "poids": 1.0},
                {"id": "A3", "groupe": "SIF Accélération", "si": {"vitesse_max": "faible"}, "alors": "faible", "poids": 1.0},
            ],
        }
    ]
    valeurs = {
        "goals_per_90": 0.5,
        "assists_per_90": 0.3,
        "dribbling_success": 72,
        "key_passes_per_90": 2.5,
        "crossing_accuracy": 60,
        "progressive_carries_per_90": 6,
    }
    comp_valeurs = {
        "acceleration": {
            "explosivite": {"temps_reaction": 0.14, "demarrage_5m": 28.0},
            "vitesse_max": 36.0,
        }
    }
    res = evaluer_scouting(vars_list, valeurs, comp_valeurs)
    sub_acc = res["sous_systemes"][0]
    assert sub_acc["key"] == "acceleration"
    assert sub_acc["valeur_calculee"] > 75
    assert len(sub_acc["sous_systemes"]) == 1
    sub_exp = sub_acc["sous_systemes"][0]
    assert sub_exp["key"] == "explosivite"
    assert sub_exp["valeur_calculee"] > 75


def test_evaluer_classique_complementaire():
    res = evaluer({
        "goals_per_90": 0.5,
        "assists_per_90": 0.3,
        "dribbling_success": 72,
        "key_passes_per_90": 2.5,
        "crossing_accuracy": 60,
        "progressive_carries_per_90": 6,
    })
    for deg in res["degres"].values():
        assert sum(deg.values()) == pytest.approx(1.0, abs=1e-4)
