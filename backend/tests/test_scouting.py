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
