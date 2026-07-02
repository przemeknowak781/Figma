// Budowa siatki 3D schodów na podstawie parametrów i wielkości pochodnych.
// Model żelbetowego biegu płytowego: piłokształtny wierzch + pochyły spód
// o zadanej grubości płyty. Układ: X – marsz, Y – szerokość, Z – w górę [m].

import { derive } from './regulations';
import type { StairParams } from './types';
import {
  addBox,
  bounds,
  emptyMesh,
  extrudeProfile,
  transformInto,
  type Mesh,
} from './mesh';

const GAP = 0.1; // szczelina między biegami w układzie U [m]

/** Buduje pojedynczy bieg w lokalnym układzie (start w 0,0,0). */
function buildFlight(
  nSteps: number,
  g: number,
  h: number,
  width: number,
  waist: number,
  nosing: number,
): Mesh {
  const m = emptyMesh();
  const run = Math.max(nSteps - 1, 0) * g;
  const slope = h / g;
  // Pionowy spadek spodu odpowiadający prostopadłej grubości płyty.
  const vDrop = (waist * Math.hypot(g, h)) / g;

  const profile: Array<[number, number]> = [[0, 0]];
  for (let i = 0; i < nSteps; i++) {
    profile.push([i * g, (i + 1) * h]); // wierzch podstopnicy i
    if (i < nSteps - 1) profile.push([(i + 1) * g, (i + 1) * h]); // stopień i
  }
  // Spód biegu (płyta): od góry w dół po linii równoległej do nachylenia,
  // przycięty do poziomu 0, aby bieg opierał się na dolnej płycie.
  const eBotZ = slope * run - vDrop;
  if (eBotZ > 1e-4) {
    profile.push([run, eBotZ]);
    const x0 = Math.min(Math.max(vDrop / slope, 0), run - 1e-4);
    profile.push([x0, 0]);
  } else {
    profile.push([run, 0]); // płaski spód (płyta grubsza niż wzniesienie)
  }

  extrudeProfile(m, profile, 0, width);

  // Noski (nadwieszenie) jako listwy nad krawędzią każdej podstopnicy.
  if (nosing > 1e-4) {
    const lip = Math.min(0.04, h * 0.5);
    for (let i = 1; i < nSteps; i++) {
      const x = i * g;
      addBox(m, x - nosing, x, 0, width, (i + 1) * h - lip, (i + 1) * h);
    }
  }
  return m;
}

/** Zwraca kompletną siatkę schodów wraz z zakresem (bounding box). */
export function buildStair(p: StairParams): { mesh: Mesh; box: ReturnType<typeof bounds> } {
  const d = derive(p);
  const h = p.floorHeight / p.steps;
  const g = d.going;
  const W = p.width;
  const t = p.waist;

  const out = emptyMesh();

  if (p.shape === 'prosty') {
    const flight = buildFlight(p.steps, g, h, W, t, p.nosing);
    transformInto(out, flight, 0, 0, 0, 0);
  } else {
    const nA = Math.ceil(p.steps / 2);
    const nB = p.steps - nA;
    const runA = Math.max(nA - 1, 0) * g;
    const midZ = nA * h;

    const flightA = buildFlight(nA, g, h, W, t, p.nosing);
    transformInto(out, flightA, 0, 0, 0, 0);

    if (p.shape === 'l') {
      // Spocznik kwadratowy W×W, zwrot o 90° w lewo.
      addBox(out, runA, runA + W, 0, W, midZ - t, midZ);
      const flightB = buildFlight(nB, g, h, W, t, p.nosing);
      transformInto(out, flightB, Math.PI / 2, runA + W, W, midZ);
    } else {
      // Układ U: spocznik na całą szerokość dwóch biegów, zwrot o 180°.
      addBox(out, runA, runA + W, 0, 2 * W + GAP, midZ - t, midZ);
      const flightB = buildFlight(nB, g, h, W, t, p.nosing);
      transformInto(out, flightB, Math.PI, runA, 2 * W + GAP, midZ);
    }
  }

  return { mesh: out, box: bounds(out) };
}
