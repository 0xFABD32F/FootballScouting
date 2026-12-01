"""Base de règles floues IF-THEN et générateurs pour entrées personnalisées / composantes.

Une règle = des conditions reliées par ET (opérateur MIN) -> un ensemble de sortie.
"""
from itertools import product


def regle(id, groupe, si, alors, poids=1.0):
    return {"id": id, "groupe": groupe, "si": si, "alors": alors, "poids": float(poids)}


G1 = "Efficacité offensive"
G2 = "Dribble et progression"
G3 = "Création d'occasions"
G4 = "Évaluation globale"

REGLES = [
    # --- Groupe 1 : buts et passes décisives ---
    regle("R1", G1, {"goals_per_90": "eleve", "assists_per_90": "eleve"}, "excellent"),
    regle("R2", G1, {"goals_per_90": "eleve", "assists_per_90": "moyen"}, "excellent"),
    regle("R3", G1, {"goals_per_90": "moyen", "assists_per_90": "eleve"}, "excellent"),
    regle("R4", G1, {"goals_per_90": "moyen", "assists_per_90": "moyen"}, "moyen"),
    regle("R5", G1, {"goals_per_90": "faible", "assists_per_90": "faible"}, "faible"),

    # --- Groupe 2 : dribbles et courses progressives ---
    regle("R6", G2, {"dribbling_success": "eleve", "progressive_carries_per_90": "eleve"}, "excellent"),
    regle("R7", G2, {"dribbling_success": "moyen", "progressive_carries_per_90": "moyen"}, "moyen"),
    regle("R8", G2, {"dribbling_success": "faible", "progressive_carries_per_90": "faible"}, "faible"),
    regle("R9", G2, {"dribbling_success": "eleve", "progressive_carries_per_90": "faible"}, "moyen"),
    regle("R10", G2, {"dribbling_success": "faible", "progressive_carries_per_90": "eleve"}, "moyen"),

    # --- Groupe 3 : passes clés et centres ---
    regle("R11", G3, {"key_passes_per_90": "eleve", "crossing_accuracy": "eleve"}, "excellent"),
    regle("R12", G3, {"key_passes_per_90": "moyen", "crossing_accuracy": "moyen"}, "moyen"),
    regle("R13", G3, {"key_passes_per_90": "faible", "crossing_accuracy": "faible"}, "faible"),
    regle("R14", G3, {"key_passes_per_90": "eleve", "crossing_accuracy": "faible"}, "moyen"),
    regle("R15", G3, {"key_passes_per_90": "faible", "crossing_accuracy": "eleve"}, "moyen"),

    # --- Groupe 4 : évaluation globale (3 statistiques combinées) ---
    regle("R16", G4, {"goals_per_90": "eleve", "key_passes_per_90": "eleve", "dribbling_success": "eleve"}, "excellent"),
    regle("R17", G4, {"goals_per_90": "faible", "assists_per_90": "faible", "key_passes_per_90": "faible"}, "faible"),
    regle("R18", G4, {"dribbling_success": "eleve", "key_passes_per_90": "eleve", "progressive_carries_per_90": "eleve"}, "excellent"),
    regle("R19", G4, {"goals_per_90": "moyen", "dribbling_success": "moyen", "key_passes_per_90": "moyen"}, "moyen"),
    regle("R20", G4, {"assists_per_90": "faible", "crossing_accuracy": "faible", "progressive_carries_per_90": "faible"}, "faible"),
]


def generer_regles_entree(var_key: str, var_label: str, poids: float = 0.85, prefixe: str = "C"):
    """Génère 3 règles simples pour intégrer une nouvelle entrée scouter au SIF."""
    groupe = f"Critère : {var_label}"
    return [
        regle(f"{prefixe}_{var_key}_1", groupe, {var_key: "faible"}, "faible", poids=poids),
        regle(f"{prefixe}_{var_key}_2", groupe, {var_key: "moyen"}, "moyen", poids=poids),
        regle(f"{prefixe}_{var_key}_3", groupe, {var_key: "eleve"}, "excellent", poids=poids),
    ]


def generer_regles_composantes(composantes: list[dict], groupe: str = "Sous-système"):
    """Génère la base de règles Mamdani pour les composantes d'une entrée composée."""
    n = len(composantes)
    if n == 0:
        return []

    niveaux = [("faible", 0.0), ("moyen", 1.0), ("eleve", 2.0)]
    poids_total = sum(max(0.05, float(c.get("poids", 1.0))) for c in composantes)

    # Couverture complète par produit cartésien jusqu'à 3 composantes (max 27 règles)
    if n <= 3:
        regles_sub = []
        for idx, combo in enumerate(product(niveaux, repeat=n), start=1):
            si = {}
            score_pondere = 0.0
            for c, (niv_nom, niv_val) in zip(composantes, combo):
                si[c["key"]] = niv_nom
                score_pondere += niv_val * max(0.05, float(c.get("poids", 1.0)))
            moyenne = score_pondere / poids_total
            if moyenne < 0.67:
                alors = "faible"
            elif moyenne <= 1.33:
                alors = "moyen"
            else:
                alors = "excellent"
            regles_sub.append(regle(f"S{idx}", groupe, si, alors, poids=1.0))
        return regles_sub

    # Au-delà de 3 composantes : règles unitaires + règles unanimes
    regles_sub = []
    idx = 1
    for c in composantes:
        w = min(1.0, max(0.1, float(c.get("poids", 1.0))))
        for niv_nom, alors in [("faible", "faible"), ("moyen", "moyen"), ("eleve", "excellent")]:
            regles_sub.append(regle(f"S{idx}", groupe, {c["key"]: niv_nom}, alors, poids=w))
            idx += 1
    return regles_sub
