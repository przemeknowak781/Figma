// Eksport siatki do formatów importowalnych przez ArchiCAD.
//   IFC  – metry, obiekt IfcStair (zalecane, zachowuje jednostki i typ BIM),
//   STL/OBJ/DXF – milimetry (siatka „bryłowa”, ArchiCAD wczyta jako element).

import type { Mesh } from './mesh';
import { buildIfc } from './ifc';
import type { StairParams } from './types';

export type ExportFormat = 'ifc' | 'stl' | 'obj' | 'dxf';

export interface ExportFile {
  filename: string;
  content: string;
  mime: string;
}

const MM = 1000; // metry → milimetry

function tri(mesh: Mesh, i: number) {
  const [a, b, c] = [mesh.indices[i], mesh.indices[i + 1], mesh.indices[i + 2]];
  const p = (k: number): [number, number, number] => [
    mesh.positions[k * 3],
    mesh.positions[k * 3 + 1],
    mesh.positions[k * 3 + 2],
  ];
  return [p(a), p(b), p(c)] as const;
}

function normal(
  v1: readonly [number, number, number],
  v2: readonly [number, number, number],
  v3: readonly [number, number, number],
): [number, number, number] {
  const ux = v2[0] - v1[0];
  const uy = v2[1] - v1[1];
  const uz = v2[2] - v1[2];
  const wx = v3[0] - v1[0];
  const wy = v3[1] - v1[1];
  const wz = v3[2] - v1[2];
  const nx = uy * wz - uz * wy;
  const ny = uz * wx - ux * wz;
  const nz = ux * wy - uy * wx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function exportStl(mesh: Mesh): string {
  const lines = ['solid schody'];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = tri(mesh, i);
    const [nx, ny, nz] = normal(a, b, c);
    lines.push(`  facet normal ${nx} ${ny} ${nz}`);
    lines.push('    outer loop');
    for (const v of [a, b, c]) {
      lines.push(`      vertex ${v[0] * MM} ${v[1] * MM} ${v[2] * MM}`);
    }
    lines.push('    endloop');
    lines.push('  endfacet');
  }
  lines.push('endsolid schody');
  return lines.join('\n');
}

function exportObj(mesh: Mesh): string {
  const lines = ['# Schody – generator zgodny z Warunkami Technicznymi', 'o Schody'];
  for (let i = 0; i < mesh.positions.length; i += 3) {
    lines.push(
      `v ${mesh.positions[i] * MM} ${mesh.positions[i + 1] * MM} ${mesh.positions[i + 2] * MM}`,
    );
  }
  for (let i = 0; i < mesh.indices.length; i += 3) {
    // Indeksy OBJ są 1-based.
    lines.push(
      `f ${mesh.indices[i] + 1} ${mesh.indices[i + 1] + 1} ${mesh.indices[i + 2] + 1}`,
    );
  }
  return lines.join('\n');
}

function exportDxf(mesh: Mesh): string {
  // Minimalny DXF R12 – każdy trójkąt jako encja 3DFACE.
  const out: string[] = ['0', 'SECTION', '2', 'ENTITIES'];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = tri(mesh, i);
    out.push('0', '3DFACE', '8', 'SCHODY');
    const pts = [a, b, c, c]; // czwarty punkt powielony (trójkąt)
    pts.forEach((p, k) => {
      out.push(`${10 + k}`, `${p[0] * MM}`);
      out.push(`${20 + k}`, `${p[1] * MM}`);
      out.push(`${30 + k}`, `${p[2] * MM}`);
    });
  }
  out.push('0', 'ENDSEC', '0', 'EOF');
  return out.join('\n');
}

export function exportMesh(
  format: ExportFormat,
  mesh: Mesh,
  params: StairParams,
): ExportFile {
  switch (format) {
    case 'ifc':
      return {
        filename: 'schody.ifc',
        content: buildIfc(mesh, params),
        mime: 'application/x-step',
      };
    case 'stl':
      return { filename: 'schody.stl', content: exportStl(mesh), mime: 'model/stl' };
    case 'obj':
      return { filename: 'schody.obj', content: exportObj(mesh), mime: 'text/plain' };
    case 'dxf':
      return { filename: 'schody.dxf', content: exportDxf(mesh), mime: 'application/dxf' };
  }
}
