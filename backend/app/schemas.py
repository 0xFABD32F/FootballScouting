"""Modèles Pydantic : ce que l'API accepte et ce qu'elle renvoie."""
from typing import Any
from pydantic import BaseModel, Field, model_validator


class JoueurStats(BaseModel):
    """Entrée classique : les 6 statistiques. Les bornes = les domaines des variables."""
    goals_per_90: float = Field(ge=0, le=1, allow_inf_nan=False)
    assists_per_90: float = Field(ge=0, le=1, allow_inf_nan=False)
    dribbling_success: float = Field(ge=0, le=100, allow_inf_nan=False)
    key_passes_per_90: float = Field(ge=0, le=5, allow_inf_nan=False)
    crossing_accuracy: float = Field(ge=0, le=100, allow_inf_nan=False)
    progressive_carries_per_90: float = Field(ge=0, le=10, allow_inf_nan=False)


class EnsemblesConfig(BaseModel):
    """Trois fonctions d'appartenance triangulaires (a, b, c) avec a <= b <= c."""
    faible: tuple[float, float, float]
    moyen: tuple[float, float, float]
    eleve: tuple[float, float, float]

    @model_validator(mode="after")
    def verifier_triangles(self):
        for nom, (a, b, c) in [("faible", self.faible), ("moyen", self.moyen), ("eleve", self.eleve)]:
            if not (a <= b <= c):
                raise ValueError(f"Intervalle invalide pour '{nom}' : il faut a <= b <= c, reçu ({a}, {b}, {c}).")
        return self


class RegleConfig(BaseModel):
    id: str
    groupe: str = "Personnalisée"
    si: dict[str, str]
    alors: str = Field(pattern="^(faible|moyen|eleve|excellent)$")
    poids: float = Field(default=1.0, gt=0.0, le=1.0)


class ComposanteConfig(BaseModel):
    """Sous-critère (potentiellement lui-même composé) alimentant un sous-SIF."""
    key: str = Field(min_length=1)
    label: str = Field(min_length=1)
    unit: str = ""
    min: float
    max: float
    poids: float = Field(default=1.0, gt=0.0, le=1.0)
    inverser: bool = False
    ensembles: EnsemblesConfig
    composantes: list["ComposanteConfig"] = Field(default_factory=list)
    sub_regles: list[RegleConfig] | None = None

    @model_validator(mode="after")
    def verifier_domaine(self):
        if self.max <= self.min:
            raise ValueError(f"Domaine invalide pour la composante '{self.label}' : min doit être < max.")
        for nom, (a, b, c) in [
            ("faible", self.ensembles.faible),
            ("moyen", self.ensembles.moyen),
            ("eleve", self.ensembles.eleve),
        ]:
            if a < self.min - 1e-9 or c > self.max + 1e-9:
                raise ValueError(
                    f"L'ensemble '{nom}' de '{self.label}' doit être inclus dans [{self.min}, {self.max}]."
                )
        return self


ComposanteConfig.model_rebuild()


class EntreeConfig(BaseModel):
    """Définition d'une entrée (simple ou récursivement composée) de l'ailier droit."""
    key: str = Field(min_length=1)
    label: str = Field(min_length=1)
    court: str = ""
    unit: str = ""
    min: float
    max: float
    poids: float = Field(default=1.0, gt=0.0, le=1.0)
    ensembles: EnsemblesConfig
    composantes: list[ComposanteConfig] = Field(default_factory=list)
    sub_regles: list[RegleConfig] | None = None

    @model_validator(mode="after")
    def verifier_entree(self):
        if self.max <= self.min:
            raise ValueError(f"Domaine invalide pour '{self.label}' : min doit être < max.")
        for nom, (a, b, c) in [
            ("faible", self.ensembles.faible),
            ("moyen", self.ensembles.moyen),
            ("eleve", self.ensembles.eleve),
        ]:
            if a < self.min - 1e-9 or c > self.max + 1e-9:
                raise ValueError(
                    f"L'ensemble '{nom}' de '{self.label}' doit être inclus dans [{self.min}, {self.max}]."
                )
        return self


def _verifier_valeurs_noeud(noeud: EntreeConfig | ComposanteConfig, brute: Any, chemin: str):
    if noeud.composantes:
        if noeud.sub_regles is not None and len(noeud.sub_regles) == 0:
            raise ValueError(
                f"Ajoutez au moins une règle impliquant les composantes de '{noeud.label}'."
            )
        if not isinstance(brute, dict):
            raise ValueError(f"Valeurs des composantes attendues pour '{chemin}'.")
        for enfant in noeud.composantes:
            if enfant.key not in brute:
                raise ValueError(
                    f"Valeur manquante pour la composante '{enfant.label}' de '{noeud.label}'."
                )
            _verifier_valeurs_noeud(enfant, brute[enfant.key], f"{chemin} > {enfant.label}")
    else:
        if isinstance(brute, dict) or brute is None:
            raise ValueError(f"Valeur numérique requise pour '{chemin}'.")
        val = float(brute)
        if val < noeud.min or val > noeud.max:
            raise ValueError(
                f"La valeur de '{chemin}' ({val}) doit être comprise entre {noeud.min} et {noeud.max}."
            )


class ScoutingEvaluationRequest(BaseModel):
    """Requête complète pour évaluer un ailier droit avec critères et sous-SIF configurables."""
    variables: list[EntreeConfig] = Field(min_length=1)
    valeurs: dict[str, float] = Field(default_factory=dict)
    composantes_valeurs: dict[str, dict[str, Any]] = Field(default_factory=dict)
    regles: list[RegleConfig] | None = None
    joueur_nom: str | None = None

    @model_validator(mode="after")
    def verifier_valeurs(self):
        for v in self.variables:
            if v.composantes:
                comp_vals = self.composantes_valeurs.get(v.key)
                if comp_vals is None:
                    raise ValueError(f"Valeurs des composantes manquantes pour '{v.label}'.")
                _verifier_valeurs_noeud(v, comp_vals, v.label)
            else:
                if v.key not in self.valeurs:
                    raise ValueError(f"Valeur manquante pour '{v.label}'.")
                val = self.valeurs[v.key]
                if val < v.min or val > v.max:
                    raise ValueError(
                        f"La valeur de '{v.label}' ({val}) doit être comprise entre {v.min} et {v.max}."
                    )
        return self


class RegleActivee(BaseModel):
    id: str
    groupe: str
    alors: str
    force: float
    poids: float = 1.0
    si: dict[str, str] | None = None


class PointCourbe(BaseModel):
    x: float
    y: float


class SousSystemeResultat(BaseModel):
    key: str
    label: str
    unit: str
    min: float
    max: float
    valeur_calculee: float
    valeurs_composantes: dict[str, float]
    labels_composantes: dict[str, str]
    degres_composantes: dict[str, dict[str, float]]
    regles_activees: list[RegleActivee]
    courbe_agregee: list[PointCourbe]
    sous_systemes: list["SousSystemeResultat"] = Field(default_factory=list)


SousSystemeResultat.model_rebuild()


class ResultatEvaluation(BaseModel):
    """Sortie de POST /evaluate."""
    score: float
    categorie: str
    degres_categorie: dict[str, float]
    points_forts: list[str]
    points_faibles: list[str]
    degres: dict[str, dict[str, float]]
    regles_activees: list[RegleActivee]
    courbe_agregee: list[PointCourbe]


class ResultatScouting(ResultatEvaluation):
    """Sortie complète de POST /evaluate/scouting."""
    valeurs_utilisees: dict[str, float]
    sous_systemes: list[SousSystemeResultat] = Field(default_factory=list)

