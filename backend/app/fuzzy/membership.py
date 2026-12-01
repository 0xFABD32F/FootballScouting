
import numpy as np


def triangular(x, a, b, c):
    """Degré d'appartenance de x au triangle Tri(a, b, c).

    Accepte un nombre ou un tableau NumPy.
    Gère les épaulements : a == b (côté gauche vertical)
    ou b == c (côté droit vertical).
    """
    if not (a <= b <= c):
        raise ValueError(f"Paramètres invalides : il faut a <= b <= c, reçu ({a}, {b}, {c})")

    x = np.asarray(x, dtype=float)
    mu = np.zeros_like(x)

    # Côté montant : de a (degré 0) vers b (degré 1)
    if b > a:
        montant = (x >= a) & (x < b)
        mu = np.where(montant, (x - a) / (b - a), mu)

    # Côté descendant : de b (degré 1) vers c (degré 0)
    if c > b:
        descendant = (x > b) & (x <= c)
        mu = np.where(descendant, (c - x) / (c - b), mu)

    # Le sommet vaut toujours 1
    mu = np.where(x == b, 1.0, mu)

    return float(mu) if mu.ndim == 0 else mu


def _arrondir_somme_un(degres: dict[str, float], decimales: int = 4) -> dict[str, float]:
    """Arrondit les degrés en garantissant que leur somme reste exactement 1.0."""
    echelle = 10 ** decimales
    cles = list(degres.keys())
    bruts = [max(0.0, float(degres[c])) * echelle for c in cles]
    entiers = [int(np.floor(v)) for v in bruts]
    reste = echelle - sum(entiers)

    if reste > 0:
        indices = sorted(range(len(cles)), key=lambda i: bruts[i] - entiers[i], reverse=True)
        for i in indices[:reste]:
            entiers[i] += 1

    return {cles[i]: round(entiers[i] / echelle, decimales) for i in range(len(cles))}


def evaluer_ensembles_complementaires(x: float, ensembles: dict[str, tuple[float, float, float]]) -> dict[str, float]:
    """Calcule des degrés d'appartenance complémentaires (somme = 1.0).

    1. Évalue chaque fonction triangulaire brute.
    2. Normalise par la somme des degrés pour garantir sum(mu) == 1.0
       (ex. moyen=0.5, fort=0.4, faible=0.1).
    3. En cas de trou de couverture (somme brute == 0), attribue 1.0 à
       l'ensemble dont le sommet b est le plus proche de x.
    """
    x_val = float(x)
    bruts = {nom: float(triangular(x_val, *params)) for nom, params in ensembles.items()}
    total = sum(bruts.values())

    if total > 0:
        normalises = {nom: val / total for nom, val in bruts.items()}
        return _arrondir_somme_un(normalises)

    # Fallback défensif si l'utilisateur a défini des intervalles non contigus
    plus_proche = min(ensembles.items(), key=lambda item: abs(item[1][1] - x_val))[0]
    return {nom: (1.0 if nom == plus_proche else 0.0) for nom in ensembles}


def partition_ruspini_defaut(min_val: float, max_val: float, inverser: bool = False) -> dict[str, tuple[float, float, float]]:
    """Génère une partition triangulaire complémentaire standard sur [min_val, max_val]."""
    if max_val <= min_val:
        raise ValueError(f"Domaine invalide : min ({min_val}) doit être < max ({max_val}).")
    milieu = (min_val + max_val) / 2.0
    if not inverser:
        return {
            "faible": (min_val, min_val, milieu),
            "moyen": (min_val, milieu, max_val),
            "eleve": (milieu, max_val, max_val),
        }
    return {
        "eleve": (min_val, min_val, milieu),
        "moyen": (min_val, milieu, max_val),
        "faible": (milieu, max_val, max_val),
    }


def verifier_couverture(ensembles: dict[str, tuple[float, float, float]], min_val: float, max_val: float, n_points: int = 101) -> bool:
    """Vérifie qu'aucun point du domaine [min_val, max_val] n'a une somme brute nulle."""
    grille = np.linspace(min_val, max_val, n_points)
    somme = np.zeros_like(grille)
    for params in ensembles.values():
        somme += triangular(grille, *params)
    return bool(np.all(somme > 1e-9))
