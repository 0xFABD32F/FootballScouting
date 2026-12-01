// Fonctions mathématiques floues côté client (miroir exact du backend Python)

export function triangular(x, a, b, c) {
  if (!(a <= b && b <= c)) return 0;
  if (x === b) return 1;
  if (x < a || x > c) return 0;
  if (x < b && b > a) return (x - a) / (b - a);
  if (x > b && c > b) return (c - x) / (c - b);
  return 0;
}

function arrondirSommeUn(degres, decimales = 4) {
  const echelle = 10 ** decimales;
  const cles = Object.keys(degres);
  const bruts = cles.map((c) => Math.max(0, Number(degres[c]) || 0) * echelle);
  const entiers = bruts.map((v) => Math.floor(v));
  const reste = echelle - entiers.reduce((acc, v) => acc + v, 0);

  if (reste > 0) {
    const indices = cles
      .map((_, i) => i)
      .sort((i, j) => bruts[j] - entiers[j] - (bruts[i] - entiers[i]));
    for (let k = 0; k < reste && k < indices.length; k++) {
      entiers[indices[k]] += 1;
    }
  }

  const res = {};
  cles.forEach((c, i) => {
    res[c] = Number((entiers[i] / echelle).toFixed(decimales));
  });
  return res;
}

/**
 * Calcule des degrés d'appartenance complémentaires (somme = 1.0).
 */
export function evaluerEnsemblesComplementaires(x, ensembles) {
  const bruts = {};
  let total = 0;
  for (const [nom, params] of Object.entries(ensembles)) {
    const val = triangular(x, params[0], params[1], params[2]);
    bruts[nom] = val;
    total += val;
  }

  if (total > 0) {
    const normalises = {};
    for (const [nom, val] of Object.entries(bruts)) {
      normalises[nom] = val / total;
    }
    return arrondirSommeUn(normalises);
  }

  // Fallback si la couverture présente un trou
  let plusProche = Object.keys(ensembles)[0];
  let distMin = Infinity;
  for (const [nom, params] of Object.entries(ensembles)) {
    const dist = Math.abs(params[1] - x);
    if (dist < distMin) {
      distMin = dist;
      plusProche = nom;
    }
  }
  const fallback = {};
  for (const nom of Object.keys(ensembles)) {
    fallback[nom] = nom === plusProche ? 1 : 0;
  }
  return fallback;
}

/**
 * Génère les points de courbe complémentaires sur [min, max] pour le graphique Recharts.
 */
export function genererCourbeComplementaire(ensembles, minVal, maxVal, nPoints = 81) {
  if (!(maxVal > minVal)) return [];
  const points = [];
  for (let i = 0; i < nPoints; i++) {
    const x = minVal + ((maxVal - minVal) * i) / (nPoints - 1);
    const deg = evaluerEnsemblesComplementaires(x, ensembles);
    points.push({
      x: Number(x.toFixed(3)),
      faible: deg.faible ?? 0,
      moyen: deg.moyen ?? 0,
      eleve: deg.eleve ?? 0,
    });
  }
  return points;
}

/**
 * Vérifie que chaque ensemble est valide (min <= a <= b <= c <= max) et qu'il n'y a pas de trou.
 */
export function validerEnsembles(ensembles, minVal, maxVal) {
  const erreurs = [];
  if (!(maxVal > minVal)) {
    erreurs.push("Le maximum doit être strictement supérieur au minimum.");
    return { valide: false, couvertureComplete: false, erreurs };
  }

  for (const nom of ["faible", "moyen", "eleve"]) {
    const t = ensembles[nom];
    if (!t || t.length !== 3 || t.some((v) => Number.isNaN(Number(v)))) {
      erreurs.push(`Paramètres invalides pour "${nom}".`);
      continue;
    }
    const [a, b, c] = t;
    if (!(a <= b && b <= c)) {
      erreurs.push(`"${nom}" : il faut a ≤ b ≤ c (${a}, ${b}, ${c}).`);
    }
    if (a < minVal - 1e-6 || c > maxVal + 1e-6) {
      erreurs.push(`"${nom}" doit rester dans le domaine [${minVal}, ${maxVal}].`);
    }
  }

  let couvertureComplete = true;
  if (erreurs.length === 0) {
    for (let i = 0; i <= 100; i++) {
      const x = minVal + ((maxVal - minVal) * i) / 100;
      const somme =
        triangular(x, ...ensembles.faible) +
        triangular(x, ...ensembles.moyen) +
        triangular(x, ...ensembles.eleve);
      if (somme <= 1e-9) {
        couvertureComplete = false;
        break;
      }
    }
  }

  return {
    valide: erreurs.length === 0,
    couvertureComplete,
    erreurs,
  };
}

/**
 * Génère une partition complémentaire standard (Ruspini) sur [minVal, maxVal].
 */
export function partitionRuspini(minVal, maxVal, inverser = false) {
  const milieu = Number(((minVal + maxVal) / 2).toFixed(3));
  if (!inverser) {
    return {
      faible: [minVal, minVal, milieu],
      moyen: [minVal, milieu, maxVal],
      eleve: [milieu, maxVal, maxVal],
    };
  }
  return {
    eleve: [minVal, minVal, milieu],
    moyen: [minVal, milieu, maxVal],
    faible: [milieu, maxVal, maxVal],
  };
}

export function slugifyKey(label) {
  const base = String(label || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || `critere_${Date.now()}`;
}
