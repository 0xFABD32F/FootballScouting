"""Moteur d'inférence de Mamdani hiérarchique et personnalisable :
fuzzification complémentaire, sous-systèmes flous, activation pondérée, agrégation et centroïde.
"""
import numpy as np

from .membership import evaluer_ensembles_complementaires, triangular
from .defuzzification import centroide
from .variables import ENTREES, SORTIE, fuzzifier
from .rules import REGLES, generer_regles_composantes, generer_regles_entree

# Grille de 1001 points de 0 à 100 sur laquelle on dessine la sortie
GRILLE = np.linspace(SORTIE["min"], SORTIE["max"], 1001)


class AucuneRegleActivee(Exception):
    """Levée quand toutes les règles ont une force de 0."""


def fuzzifier_joueur(stats, variables_dict=None):
    """
    stats = {"goals_per_90": 0.5, ...}
    Retourne les degrés d'appartenance complémentaires (somme = 1.0) de chaque variable.
    """
    cibles = variables_dict if variables_dict is not None else ENTREES
    resultat = {}

    for nom, cfg in cibles.items():
        valeur = stats[nom]
        resultat[nom] = evaluer_ensembles_complementaires(valeur, cfg["ensembles"])

    return resultat


def activer_regles(degres, regles=REGLES, poids_variables=None):
    """Calcule la force de chaque règle : MIN des degrés de ses conditions * poids."""
    resultats = []
    for r in regles:
        si = r["si"]
        if not si or not all(var in degres and ens in degres[var] for var, ens in si.items()):
            continue
        force_min = min(degres[variable][ensemble] for variable, ensemble in si.items())
        poids_regle = float(r.get("poids", 1.0))
        if poids_variables:
            moyenne_poids_var = sum(float(poids_variables.get(v, 1.0)) for v in si) / len(si)
        else:
            moyenne_poids_var = 1.0
        force = float(force_min) * poids_regle * moyenne_poids_var
        resultats.append({
            "id": r["id"],
            "groupe": r["groupe"],
            "si": si,
            "alors": r["alors"],
            "poids": round(poids_regle, 3),
            "force": round(float(min(1.0, max(0.0, force))), 4),
        })
    return resultats


def agreger(activations, sortie=SORTIE, grille=GRILLE):
    """Implication (MIN) puis agrégation (MAX) de toutes les règles activées."""
    agregat = np.zeros_like(grille, dtype=float)
    ensembles = sortie["ensembles"]
    for act in activations:
        if act["force"] > 0:
            cible = act["alors"]
            if cible not in ensembles and cible == "eleve" and "excellent" in ensembles:
                cible = "excellent"
            courbe = triangular(grille, *ensembles[cible])
            agregat = np.maximum(agregat, np.minimum(act["force"], courbe))
    return agregat


def inferer(stats):
    """Pipeline complet jusqu'à l'agrégation (variables par défaut)."""
    degres = fuzzifier_joueur(stats)
    activations = activer_regles(degres)

    if not any(a["force"] > 0 for a in activations):
        raise AucuneRegleActivee("Aucune règle ne s'active pour ce profil de joueur.")

    return {
        "degres": degres,
        "activations": activations,
        "agregat": agreger(activations),
    }


def evaluer(stats):
    """Pipeline complet : statistiques -> score sur 100 (compatibilité directe)."""
    res = inferer(stats)
    res["score"] = centroide(GRILLE, res["agregat"])
    return res


def _sortie_sur_domaine(min_val: float, max_val: float):
    """Construit les 3 ensembles de sortie sur un domaine arbitraire [min_val, max_val]."""
    etendue = float(max_val - min_val)
    epaulement_haut = (min_val + 0.60 * etendue, max_val, max_val)
    return {
        "min": float(min_val),
        "max": float(max_val),
        "ensembles": {
            "faible": (min_val, min_val, min_val + 0.40 * etendue),
            "moyen": (min_val + 0.20 * etendue, min_val + 0.50 * etendue, min_val + 0.80 * etendue),
            "excellent": epaulement_haut,
            "eleve": epaulement_haut,
        },
    }


def evaluer_sous_systeme(entree_cfg: dict, comp_valeurs: dict):
    """Évalue récursivement une entrée ou composante via son propre SIF Mamdani."""
    composantes = entree_cfg.get("composantes", [])
    if not composantes:
        raise ValueError(f"L'entrée '{entree_cfg['key']}' n'a aucune composante.")

    valeurs_effectives = {}
    sous_systemes_enfants = []

    for c in composantes:
        ckey = c["key"]
        if ckey not in comp_valeurs:
            raise ValueError(
                f"Valeur manquante pour la composante '{c['label']}' de '{entree_cfg['label']}'."
            )
        if c.get("composantes"):
            sub_res = evaluer_sous_systeme(c, comp_valeurs[ckey])
            valeurs_effectives[ckey] = sub_res["valeur_calculee"]
            sous_systemes_enfants.append(sub_res)
        else:
            valeurs_effectives[ckey] = float(comp_valeurs[ckey])

    comp_dict = {c["key"]: c for c in composantes}
    degres_comp = fuzzifier_joueur(valeurs_effectives, comp_dict)
    poids_comp = {c["key"]: float(c.get("poids", 1.0)) for c in composantes}

    sub_regles = entree_cfg.get("sub_regles")
    if sub_regles is None:
        sub_regles = generer_regles_composantes(composantes, groupe=f"SIF {entree_cfg['label']}")
    elif len(sub_regles) == 0:
        raise AucuneRegleActivee(
            f"Aucune règle définie pour le sous-système '{entree_cfg['label']}'."
        )

    activations = activer_regles(degres_comp, sub_regles, poids_variables=poids_comp)
    if not any(a["force"] > 0 for a in activations):
        raise AucuneRegleActivee(
            f"Aucune règle activée dans le sous-système '{entree_cfg['label']}' (forces à 0)."
        )

    sortie_sub = _sortie_sur_domaine(entree_cfg["min"], entree_cfg["max"])
    grille_sub = np.linspace(sortie_sub["min"], sortie_sub["max"], 401)
    agregat_sub = agreger(activations, sortie=sortie_sub, grille=grille_sub)
    valeur_calculee = centroide(grille_sub, agregat_sub)

    courbe = [
        {"x": round(float(x), 3), "y": round(float(y), 4)}
        for x, y in zip(grille_sub[::4], agregat_sub[::4])
    ]

    return {
        "key": entree_cfg["key"],
        "label": entree_cfg["label"],
        "unit": entree_cfg.get("unit", ""),
        "min": float(entree_cfg["min"]),
        "max": float(entree_cfg["max"]),
        "valeur_calculee": round(float(valeur_calculee), 3),
        "valeurs_composantes": valeurs_effectives,
        "labels_composantes": {c["key"]: c["label"] for c in composantes},
        "degres_composantes": degres_comp,
        "regles_activees": [a for a in activations if a["force"] > 0],
        "courbe_agregee": courbe,
        "sous_systemes": sous_systemes_enfants,
    }


def evaluer_scouting(
    variables_list: list[dict],
    valeurs: dict[str, float],
    composantes_valeurs: dict[str, dict[str, float]] | None = None,
    regles_personnalisees: list[dict] | None = None,
):
    """Pipeline hiérarchique complet pour des critères configurables par le scouter."""
    composantes_valeurs = composantes_valeurs or {}
    variables_dict = {v["key"]: v for v in variables_list}
    valeurs_effectives = {}
    sous_systemes = []

    # 1. Résoudre d'abord les entrées composées via leur sous-système flou dédié
    for v in variables_list:
        key = v["key"]
        composantes = v.get("composantes") or []
        if composantes:
            comp_vals = composantes_valeurs.get(key, {})
            manquantes = [c["key"] for c in composantes if c["key"] not in comp_vals]
            if manquantes:
                raise ValueError(
                    f"Valeurs manquantes pour les composantes de '{v['label']}' : {', '.join(manquantes)}"
                )
            sub_res = evaluer_sous_systeme(v, comp_vals)
            valeurs_effectives[key] = sub_res["valeur_calculee"]
            sous_systemes.append(sub_res)
        else:
            if key not in valeurs:
                raise ValueError(f"Valeur manquante pour le critère '{v['label']}'.")
            valeurs_effectives[key] = float(valeurs[key])

    # 2. Fuzzification complémentaire de toutes les entrées actives
    degres = fuzzifier_joueur(valeurs_effectives, variables_dict)
    poids_vars = {v["key"]: float(v.get("poids", 1.0)) for v in variables_list}

    # 3. Assemblage des règles actives (règles de base/custom + auto-règles pour nouvelles entrées)
    base_regles = list(regles_personnalisees) if regles_personnalisees is not None else list(REGLES)
    regles_applicables = [
        r for r in base_regles
        if r.get("si") and all(var in variables_dict for var in r["si"])
    ]

    vars_couvertes = set()
    for r in regles_applicables:
        vars_couvertes.update(r["si"].keys())

    # Toute nouvelle entrée (hors des 6 de base) ou toute entrée orpheline reçoit ses règles unitaires
    for v in variables_list:
        key = v["key"]
        if key not in ENTREES or key not in vars_couvertes:
            regles_applicables.extend(generer_regles_entree(key, v["label"], poids=0.85))

    activations = activer_regles(degres, regles_applicables, poids_variables=poids_vars)
    if not any(a["force"] > 0 for a in activations):
        raise AucuneRegleActivee("Aucune règle ne s'active pour ce profil de joueur.")

    agregat = agreger(activations, sortie=SORTIE, grille=GRILLE)
    score = centroide(GRILLE, agregat)

    return {
        "valeurs_utilisees": valeurs_effectives,
        "degres": degres,
        "activations": activations,
        "agregat": agregat,
        "score": score,
        "sous_systemes": sous_systemes,
    }
