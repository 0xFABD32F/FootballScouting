// Critères de scouting pour la position d'ailier droit (RW), modèles composés et règles de base.
import { genererReglesComposantes } from "./fuzzyMath.js";

export const VARIABLES_DEFAUT = [
  {
    key: "goals_per_90",
    label: "Buts / 90",
    court: "Buts",
    unit: "/90",
    min: 0,
    max: 1,
    poids: 1.0,
    ensembles: {
      faible: [0, 0, 0.3],
      moyen: [0.1, 0.4, 0.7],
      eleve: [0.4, 1, 1],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "assists_per_90",
    label: "Passes décisives / 90",
    court: "Passes déc.",
    unit: "/90",
    min: 0,
    max: 1,
    poids: 1.0,
    ensembles: {
      faible: [0, 0, 0.15],
      moyen: [0.05, 0.2, 0.4],
      eleve: [0.25, 1, 1],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "dribbling_success",
    label: "Dribbles réussis (%)",
    court: "Dribbles",
    unit: "%",
    min: 0,
    max: 100,
    poids: 1.0,
    ensembles: {
      faible: [0, 0, 50],
      moyen: [35, 55, 75],
      eleve: [60, 100, 100],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "key_passes_per_90",
    label: "Passes clés / 90",
    court: "Passes clés",
    unit: "/90",
    min: 0,
    max: 5,
    poids: 1.0,
    ensembles: {
      faible: [0, 0, 1.2],
      moyen: [0.5, 1.8, 3],
      eleve: [2, 5, 5],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "crossing_accuracy",
    label: "Précision des centres (%)",
    court: "Centres",
    unit: "%",
    min: 0,
    max: 100,
    poids: 1.0,
    ensembles: {
      faible: [0, 0, 35],
      moyen: [20, 45, 70],
      eleve: [55, 100, 100],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "progressive_carries_per_90",
    label: "Courses progressives / 90",
    court: "Courses prog.",
    unit: "/90",
    min: 0,
    max: 10,
    poids: 1.0,
    ensembles: {
      faible: [0, 0, 3],
      moyen: [1.5, 4.5, 7],
      eleve: [5, 10, 10],
    },
    composantes: [],
    sub_regles: [],
  },
];

const ACCEL_COMPS = [
  {
    key: "vitesse_max",
    label: "Vitesse maximale",
    unit: "km/h",
    min: 22,
    max: 38,
    poids: 1.0,
    inverser: false,
    ensembles: {
      faible: [22, 22, 29],
      moyen: [27, 31, 35],
      eleve: [33, 38, 38],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "temps_reaction",
    label: "Temps de réaction",
    unit: "s",
    min: 0.1,
    max: 0.5,
    poids: 1.0,
    inverser: true,
    ensembles: {
      eleve: [0.1, 0.1, 0.24],
      moyen: [0.18, 0.28, 0.38],
      faible: [0.32, 0.5, 0.5],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "distance_deplacement",
    label: "Distance de déplacement",
    unit: "m",
    min: 5,
    max: 35,
    poids: 1.0,
    inverser: false,
    ensembles: {
      faible: [5, 5, 15],
      moyen: [12, 20, 28],
      eleve: [24, 35, 35],
    },
    composantes: [],
    sub_regles: [],
  },
];

const ENDURANCE_COMPS = [
  {
    key: "distance_totale",
    label: "Distance parcourue / 90",
    unit: "km",
    min: 7,
    max: 13,
    poids: 1.0,
    inverser: false,
    ensembles: {
      faible: [7, 7, 9.5],
      moyen: [8.8, 10.3, 11.8],
      eleve: [11.0, 13, 13],
    },
    composantes: [],
    sub_regles: [],
  },
  {
    key: "sprints_haute_intensite",
    label: "Sprints haute intensité / 90",
    unit: "sprints",
    min: 5,
    max: 45,
    poids: 1.0,
    inverser: false,
    ensembles: {
      faible: [5, 5, 18],
      moyen: [14, 24, 34],
      eleve: [28, 45, 45],
    },
    composantes: [],
    sub_regles: [],
  },
];

// Modèles prêts à ajouter (incluant des entrées composées avec leurs règles de sous-SIF)
export const MODELES_SCOUTING = [
  {
    key: "acceleration",
    label: "Accélération",
    court: "Accél.",
    unit: "/100",
    min: 0,
    max: 100,
    poids: 0.85,
    ensembles: {
      faible: [0, 0, 45],
      moyen: [25, 50, 75],
      eleve: [55, 100, 100],
    },
    composantes: ACCEL_COMPS,
    sub_regles: genererReglesComposantes(ACCEL_COMPS, "SIF Accélération"),
  },
  {
    key: "endurance_match",
    label: "Endurance & Volume",
    court: "Endurance",
    unit: "/100",
    min: 0,
    max: 100,
    poids: 0.8,
    ensembles: {
      faible: [0, 0, 45],
      moyen: [25, 55, 80],
      eleve: [60, 100, 100],
    },
    composantes: ENDURANCE_COMPS,
    sub_regles: genererReglesComposantes(ENDURANCE_COMPS, "SIF Endurance"),
  },
  {
    key: "pressing_defensif",
    label: "Pressing défensif / 90",
    court: "Pressing",
    unit: "/90",
    min: 0,
    max: 30,
    poids: 0.75,
    ensembles: {
      faible: [0, 0, 12],
      moyen: [8, 15, 22],
      eleve: [18, 30, 30],
    },
    composantes: [],
    sub_regles: [],
  },
];

export const REGLES_DEFAUT = [
  { id: "R1", groupe: "Efficacité offensive", si: { goals_per_90: "eleve", assists_per_90: "eleve" }, alors: "excellent", poids: 1.0 },
  { id: "R2", groupe: "Efficacité offensive", si: { goals_per_90: "eleve", assists_per_90: "moyen" }, alors: "excellent", poids: 1.0 },
  { id: "R3", groupe: "Efficacité offensive", si: { goals_per_90: "moyen", assists_per_90: "eleve" }, alors: "excellent", poids: 1.0 },
  { id: "R4", groupe: "Efficacité offensive", si: { goals_per_90: "moyen", assists_per_90: "moyen" }, alors: "moyen", poids: 1.0 },
  { id: "R5", groupe: "Efficacité offensive", si: { goals_per_90: "faible", assists_per_90: "faible" }, alors: "faible", poids: 1.0 },

  { id: "R6", groupe: "Dribble et progression", si: { dribbling_success: "eleve", progressive_carries_per_90: "eleve" }, alors: "excellent", poids: 1.0 },
  { id: "R7", groupe: "Dribble et progression", si: { dribbling_success: "moyen", progressive_carries_per_90: "moyen" }, alors: "moyen", poids: 1.0 },
  { id: "R8", groupe: "Dribble et progression", si: { dribbling_success: "faible", progressive_carries_per_90: "faible" }, alors: "faible", poids: 1.0 },
  { id: "R9", groupe: "Dribble et progression", si: { dribbling_success: "eleve", progressive_carries_per_90: "faible" }, alors: "moyen", poids: 1.0 },
  { id: "R10", groupe: "Dribble et progression", si: { dribbling_success: "faible", progressive_carries_per_90: "eleve" }, alors: "moyen", poids: 1.0 },

  { id: "R11", groupe: "Création d'occasions", si: { key_passes_per_90: "eleve", crossing_accuracy: "eleve" }, alors: "excellent", poids: 1.0 },
  { id: "R12", groupe: "Création d'occasions", si: { key_passes_per_90: "moyen", crossing_accuracy: "moyen" }, alors: "moyen", poids: 1.0 },
  { id: "R13", groupe: "Création d'occasions", si: { key_passes_per_90: "faible", crossing_accuracy: "faible" }, alors: "faible", poids: 1.0 },
  { id: "R14", groupe: "Création d'occasions", si: { key_passes_per_90: "eleve", crossing_accuracy: "faible" }, alors: "moyen", poids: 1.0 },
  { id: "R15", groupe: "Création d'occasions", si: { key_passes_per_90: "faible", crossing_accuracy: "eleve" }, alors: "moyen", poids: 1.0 },

  { id: "R16", groupe: "Évaluation globale", si: { goals_per_90: "eleve", key_passes_per_90: "eleve", dribbling_success: "eleve" }, alors: "excellent", poids: 1.0 },
  { id: "R17", groupe: "Évaluation globale", si: { goals_per_90: "faible", assists_per_90: "faible", key_passes_per_90: "faible" }, alors: "faible", poids: 1.0 },
  { id: "R18", groupe: "Évaluation globale", si: { dribbling_success: "eleve", key_passes_per_90: "eleve", progressive_carries_per_90: "eleve" }, alors: "excellent", poids: 1.0 },
  { id: "R19", groupe: "Évaluation globale", si: { goals_per_90: "moyen", dribbling_success: "moyen", key_passes_per_90: "moyen" }, alors: "moyen", poids: 1.0 },
  { id: "R20", groupe: "Évaluation globale", si: { assists_per_90: "faible", crossing_accuracy: "faible", progressive_carries_per_90: "faible" }, alors: "faible", poids: 1.0 },
];

// Ailiers droits fictifs pour tester rapidement
export const EXEMPLES = [
  {
    nom: "Profil équilibré",
    joueurNom: "M. Diallo",
    valeurs: {
      goals_per_90: 0.5,
      assists_per_90: 0.3,
      dribbling_success: 72,
      key_passes_per_90: 2.5,
      crossing_accuracy: 60,
      progressive_carries_per_90: 6,
      pressing_defensif: 16,
    },
    composantes: {
      acceleration: {
        vitesse_max: 32.4,
        temps_reaction: 0.22,
        distance_deplacement: 22,
      },
      endurance_match: {
        distance_totale: 10.6,
        sprints_haute_intensite: 26,
      },
    },
  },
  {
    nom: "Profil faible",
    joueurNom: "K. Martin",
    valeurs: {
      goals_per_90: 0.05,
      assists_per_90: 0.03,
      dribbling_success: 30,
      key_passes_per_90: 0.5,
      crossing_accuracy: 20,
      progressive_carries_per_90: 1,
      pressing_defensif: 6,
    },
    composantes: {
      acceleration: {
        vitesse_max: 25.5,
        temps_reaction: 0.41,
        distance_deplacement: 10,
      },
      endurance_match: {
        distance_totale: 8.2,
        sprints_haute_intensite: 11,
      },
    },
  },
  {
    nom: "Profil élite",
    joueurNom: "L. Yamal (Sim.)",
    valeurs: {
      goals_per_90: 0.8,
      assists_per_90: 0.45,
      dribbling_success: 85,
      key_passes_per_90: 4,
      crossing_accuracy: 75,
      progressive_carries_per_90: 8.5,
      pressing_defensif: 23,
    },
    composantes: {
      acceleration: {
        vitesse_max: 35.8,
        temps_reaction: 0.14,
        distance_deplacement: 29,
      },
      endurance_match: {
        distance_totale: 11.9,
        sprints_haute_intensite: 37,
      },
    },
  },
];
