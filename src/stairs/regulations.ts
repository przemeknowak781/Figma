// Warunki Techniczne (Rozporządzenie Ministra Infrastruktury z 12.04.2002
// w sprawie warunków technicznych, jakim powinny odpowiadać budynki i ich
// usytuowanie – tekst jednolity). Zakodowane limity dla schodów stałych.
//
// Kluczowe przepisy:
//  § 68 – minimalne szerokości biegów i spoczników oraz maks. wysokość stopnia,
//  § 69 – maks. liczba stopni w biegu oraz wzór Blondela 2h + s = 0,60–0,65 m,
//  § 298 – minimalna wysokość balustrady.

import type {
  BuildingTypeId,
  Derived,
  Issue,
  StairParams,
} from './types';

export interface BuildingRule {
  id: BuildingTypeId;
  label: string;
  /** Min. szerokość użytkowa biegu [m] – § 68. */
  minFlightWidth: number;
  /** Min. szerokość spocznika [m] – § 68. */
  minLandingWidth: number;
  /** Maks. wysokość stopnia h [m] – § 68. */
  maxRiser: number;
  /** Maks. liczba stopni w jednym biegu – § 69. */
  maxStepsPerFlight: number;
  /** Min. wysokość balustrady [m] – § 298. */
  railingHeight: number;
}

export const BUILDING_RULES: Record<BuildingTypeId, BuildingRule> = {
  jednorodzinny: {
    id: 'jednorodzinny',
    label: 'Budynek jednorodzinny / wnętrze mieszkania',
    minFlightWidth: 0.8,
    minLandingWidth: 0.8,
    maxRiser: 0.19,
    maxStepsPerFlight: 17,
    railingHeight: 0.9,
  },
  wielorodzinny: {
    id: 'wielorodzinny',
    label: 'Budynek mieszkalny wielorodzinny',
    minFlightWidth: 1.2,
    minLandingWidth: 1.2,
    maxRiser: 0.175,
    maxStepsPerFlight: 17,
    railingHeight: 1.1,
  },
  uzytecznosc_publiczna: {
    id: 'uzytecznosc_publiczna',
    label: 'Budynek użyteczności publicznej / zamieszkania zbiorowego',
    minFlightWidth: 1.2,
    minLandingWidth: 1.5,
    maxRiser: 0.175,
    maxStepsPerFlight: 17,
    railingHeight: 1.1,
  },
  opieka_zdrowotna: {
    id: 'opieka_zdrowotna',
    label: 'Budynek opieki zdrowotnej',
    minFlightWidth: 1.4,
    minLandingWidth: 1.5,
    maxRiser: 0.15,
    maxStepsPerFlight: 14,
    railingHeight: 1.1,
  },
  garaz_pomocnicze: {
    id: 'garaz_pomocnicze',
    label: 'Garaż / pomieszczenie pomocnicze / techniczne',
    minFlightWidth: 0.8,
    minLandingWidth: 0.8,
    maxRiser: 0.2,
    maxStepsPerFlight: 17,
    railingHeight: 1.1,
  },
};

// Wzór Blondela – zalecany zakres wygody i wartość optymalna.
export const BLONDEL_MIN = 0.6;
export const BLONDEL_MAX = 0.65;
export const BLONDEL_OPTIMAL = 0.63;
// Zalecana minimalna szerokość stopnia (poza wzorem Blondela).
export const MIN_GOING = 0.25;
// Zakres komfortowego kąta nachylenia biegu.
export const MAX_COMFORT_ANGLE = 38;

const round = (v: number, d = 3) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

/** Wylicza wielkości pochodne dla zadanych parametrów. */
export function derive(p: StairParams): Derived {
  const riser = p.floorHeight / p.steps;
  const going = goingFromRiser(riser);
  const blondel = 2 * riser + going;
  const angle = (Math.atan2(riser, going) * 180) / Math.PI;

  let flights = 1;
  if (p.shape === 'l' || p.shape === 'u') flights = 2;
  const stepsPerFlight = Math.ceil(p.steps / flights);
  // Rzut poziomy najdłuższego biegu (liczba przejść = stopnie w biegu − 1).
  const run = Math.max(stepsPerFlight - 1, 0) * going;

  return {
    riser: round(riser),
    going: round(going),
    blondel: round(blondel),
    angle: round(angle, 1),
    run: round(run),
    flights,
    stepsPerFlight,
  };
}

/**
 * Szerokość stopnia wyznaczona ze wzoru Blondela dla optymalnej wygody
 * (2h + s = 0,63 m). Zwracana wartość jest zaokrąglana do 5 mm.
 */
export function goingFromRiser(riser: number): number {
  const raw = BLONDEL_OPTIMAL - 2 * riser;
  const clamped = Math.max(raw, MIN_GOING);
  return Math.round(clamped * 200) / 200; // krok 5 mm
}

/** Sugeruje liczbę stopni tak, aby wysokość stopnia mieściła się w normie. */
export function suggestSteps(floorHeight: number, rule: BuildingRule): number {
  // Dążymy do stopnia ~0,17 m, ale nie przekraczamy limitu budynku.
  const target = 0.17;
  let n = Math.round(floorHeight / target);
  while (n > 1 && floorHeight / n > rule.maxRiser) n += 1;
  return Math.max(n, 2);
}

/** Zwraca komplet komunikatów zgodności z Warunkami Technicznymi. */
export function validate(p: StairParams, d: Derived): Issue[] {
  const rule = BUILDING_RULES[p.buildingType];
  const issues: Issue[] = [];

  // § 68 – wysokość stopnia.
  if (d.riser > rule.maxRiser + 1e-9) {
    issues.push({
      level: 'error',
      title: 'Wysokość stopnia',
      message: `h = ${fmt(d.riser)} m przekracza dopuszczalne ${fmt(rule.maxRiser)} m. Zwiększ liczbę stopni.`,
      ref: 'WT § 68',
    });
  } else {
    issues.push({
      level: 'ok',
      title: 'Wysokość stopnia',
      message: `h = ${fmt(d.riser)} m ≤ ${fmt(rule.maxRiser)} m.`,
      ref: 'WT § 68',
    });
  }

  // § 68 – szerokość biegu.
  if (p.width < rule.minFlightWidth - 1e-9) {
    issues.push({
      level: 'error',
      title: 'Szerokość biegu',
      message: `${fmt(p.width)} m < wymagane ${fmt(rule.minFlightWidth)} m.`,
      ref: 'WT § 68',
    });
  } else {
    issues.push({
      level: 'ok',
      title: 'Szerokość biegu',
      message: `${fmt(p.width)} m ≥ ${fmt(rule.minFlightWidth)} m.`,
      ref: 'WT § 68',
    });
  }

  // § 69 – liczba stopni w biegu.
  if (d.stepsPerFlight > rule.maxStepsPerFlight) {
    issues.push({
      level: 'error',
      title: 'Liczba stopni w biegu',
      message: `${d.stepsPerFlight} stopni w biegu > dopuszczalne ${rule.maxStepsPerFlight}. Zastosuj spocznik / dodatkowy bieg.`,
      ref: 'WT § 69',
    });
  } else {
    issues.push({
      level: 'ok',
      title: 'Liczba stopni w biegu',
      message: `${d.stepsPerFlight} ≤ ${rule.maxStepsPerFlight} stopni w biegu.`,
      ref: 'WT § 69',
    });
  }

  // § 69 – wzór Blondela.
  if (d.blondel < BLONDEL_MIN - 1e-9 || d.blondel > BLONDEL_MAX + 1e-9) {
    issues.push({
      level: 'error',
      title: 'Wzór Blondela (2h + s)',
      message: `2h + s = ${fmt(d.blondel)} m poza zakresem ${fmt(BLONDEL_MIN)}–${fmt(BLONDEL_MAX)} m.`,
      ref: 'WT § 69',
    });
  } else {
    const warn = Math.abs(d.blondel - BLONDEL_OPTIMAL) > 0.02;
    issues.push({
      level: warn ? 'warning' : 'ok',
      title: 'Wzór Blondela (2h + s)',
      message: `2h + s = ${fmt(d.blondel)} m${warn ? ` (optimum ${fmt(BLONDEL_OPTIMAL)} m)` : ''}.`,
      ref: 'WT § 69',
    });
  }

  // Zalecana min. szerokość stopnia.
  if (d.going < MIN_GOING - 1e-9) {
    issues.push({
      level: 'warning',
      title: 'Szerokość stopnia',
      message: `s = ${fmt(d.going)} m < zalecane ${fmt(MIN_GOING)} m – schody będą strome.`,
    });
  }

  // Kąt nachylenia (komfort).
  if (d.angle > MAX_COMFORT_ANGLE) {
    issues.push({
      level: 'warning',
      title: 'Kąt nachylenia',
      message: `${fmt(d.angle, 1)}° > ${MAX_COMFORT_ANGLE}° – bieg stromy, rozważ więcej stopni.`,
    });
  } else {
    issues.push({
      level: 'ok',
      title: 'Kąt nachylenia',
      message: `${fmt(d.angle, 1)}° – nachylenie w zakresie komfortu.`,
    });
  }

  return issues;
}

function fmt(v: number, d = 3): string {
  return v.toFixed(d).replace('.', ',');
}
