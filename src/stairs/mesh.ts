// Lekki generator siatki trójkątów. Układ współrzędnych modelu:
//   X – kierunek marszu (rzut poziomy), Y – szerokość biegu, Z – w górę.
// Jednostki: metry. Wszystkie eksportery korzystają z tej samej siatki.

export interface Mesh {
  /** Współrzędne wierzchołków: [x0,y0,z0, x1,y1,z1, ...]. */
  positions: number[];
  /** Trójkąty jako indeksy wierzchołków (0-based). */
  indices: number[];
}

export function emptyMesh(): Mesh {
  return { positions: [], indices: [] };
}

/** Dokłada wierzchołek i zwraca jego indeks. */
function pushVertex(m: Mesh, x: number, y: number, z: number): number {
  const i = m.positions.length / 3;
  m.positions.push(x, y, z);
  return i;
}

/** Dokłada trójkąt (indeksy wierzchołków). */
function pushTri(m: Mesh, a: number, b: number, c: number): void {
  m.indices.push(a, b, c);
}

/** Prostopadłościan o zadanym zakresie w każdej osi. */
export function addBox(
  m: Mesh,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
): void {
  const v = [
    pushVertex(m, x0, y0, z0),
    pushVertex(m, x1, y0, z0),
    pushVertex(m, x1, y1, z0),
    pushVertex(m, x0, y1, z0),
    pushVertex(m, x0, y0, z1),
    pushVertex(m, x1, y0, z1),
    pushVertex(m, x1, y1, z1),
    pushVertex(m, x0, y1, z1),
  ];
  const quad = (a: number, b: number, c: number, d: number) => {
    pushTri(m, v[a], v[b], v[c]);
    pushTri(m, v[a], v[c], v[d]);
  };
  quad(0, 3, 2, 1); // spód (−Z)
  quad(4, 5, 6, 7); // wierzch (+Z)
  quad(0, 1, 5, 4); // −Y
  quad(2, 3, 7, 6); // +Y
  quad(1, 2, 6, 5); // +X
  quad(0, 4, 7, 3); // −X
}

/**
 * Ekstruduje profil 2D (w płaszczyźnie XZ) na zadaną szerokość wzdłuż osi Y.
 * Profil musi być prostym wielokątem podanym przeciwnie do ruchu wskazówek
 * zegara. Tworzy dwie ścianki czołowe (triangulowane) i pobocznicę.
 */
export function extrudeProfile(
  m: Mesh,
  profile: Array<[number, number]>,
  y0: number,
  y1: number,
): void {
  const tris = earClip(profile);
  const front: number[] = [];
  const back: number[] = [];
  for (const [x, z] of profile) {
    front.push(pushVertex(m, x, y0, z));
    back.push(pushVertex(m, x, y1, z));
  }
  // Ścianki czołowe (przeciwne orientacje, aby normalne wskazywały na zewnątrz).
  for (const [a, b, c] of tris) {
    pushTri(m, front[a], front[c], front[b]);
    pushTri(m, back[a], back[b], back[c]);
  }
  // Pobocznica – po jednym czworokącie na krawędź profilu.
  const n = profile.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    pushTri(m, front[i], back[i], back[j]);
    pushTri(m, front[i], back[j], front[j]);
  }
}

/**
 * Triangulacja prostego wielokąta metodą obcinania uszu (ear clipping).
 * Zwraca listę trójkątów jako indeksy do tablicy `poly`.
 */
function earClip(poly: Array<[number, number]>): Array<[number, number, number]> {
  const n = poly.length;
  const tris: Array<[number, number, number]> = [];
  if (n < 3) return tris;

  const idx = poly.map((_, i) => i);
  // Zapewnij orientację CCW.
  if (signedArea(poly) < 0) idx.reverse();

  let guard = 0;
  while (idx.length > 3 && guard++ < n * n) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i - 1 + idx.length) % idx.length];
      const b = idx[i];
      const c = idx[(i + 1) % idx.length];
      const pa = poly[a];
      const pb = poly[b];
      const pc = poly[c];
      if (cross(pa, pb, pc) <= 0) continue; // wierzchołek wklęsły
      // Żaden inny wierzchołek nie leży w trójkącie a-b-c.
      let ok = true;
      for (const k of idx) {
        if (k === a || k === b || k === c) continue;
        if (pointInTri(poly[k], pa, pb, pc)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      tris.push([a, b, c]);
      idx.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break; // zabezpieczenie przed pętlą nieskończoną
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
  return tris;
}

function signedArea(poly: Array<[number, number]>): number {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

function cross(
  a: [number, number],
  b: [number, number],
  c: [number, number],
): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function pointInTri(
  p: [number, number],
  a: [number, number],
  b: [number, number],
  c: [number, number],
): boolean {
  const d1 = cross(a, b, p);
  const d2 = cross(b, c, p);
  const d3 = cross(c, a, p);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/** Przekształcenie wierzchołków: obrót o `rot` rad wokół osi Z + przesunięcie. */
export function transformInto(
  dst: Mesh,
  src: Mesh,
  rot: number,
  tx: number,
  ty: number,
  tz: number,
): void {
  const base = dst.positions.length / 3;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  for (let i = 0; i < src.positions.length; i += 3) {
    const x = src.positions[i];
    const y = src.positions[i + 1];
    const z = src.positions[i + 2];
    dst.positions.push(x * cos - y * sin + tx, x * sin + y * cos + ty, z + tz);
  }
  for (const idx of src.indices) dst.indices.push(base + idx);
}

/** Zakres modelu (bounding box) – przydatny do centrowania podglądu. */
export function bounds(m: Mesh) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = m.positions[i + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}
