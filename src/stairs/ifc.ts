// Eksport do IFC4 (STEP / SPF). Tworzy obiekt IfcStair z geometrią zapisaną
// jako IfcTriangulatedFaceSet, umieszczony w strukturze
// Project → Site → Building → Storey. Jednostki: metry (SI METRE).

import type { Mesh } from './mesh';
import type { StairParams } from './types';

const STAIR_TYPE: Record<StairParams['shape'], string> = {
  prosty: 'STRAIGHT_RUN_STAIR',
  l: 'QUARTER_TURN_STAIR',
  u: 'HALF_TURN_STAIR',
};

/** Liczba w formacie STEP – zawsze z kropką dziesiętną. */
function num(v: number): string {
  if (!isFinite(v)) return '0.';
  let s = v.toFixed(6).replace(/0+$/, '');
  if (s.endsWith('.')) s += '0';
  if (!s.includes('.')) s += '.';
  return s;
}

/**
 * Generuje 22-znakowy IfcGloballyUniqueId (kompresja base64 wg IFC).
 */
function ifcGuid(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  // wariant/wersja UUID (kosmetyczne, ale poprawne)
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  // Strumień 128 bitów dzielony na 2 + 21×6 bitów → 22 znaki.
  const bitStream: number[] = [];
  for (const b of bytes) for (let k = 7; k >= 0; k--) bitStream.push((b >> k) & 1);
  let idx = 0;
  const take = (count: number) => {
    let val = 0;
    for (let i = 0; i < count; i++) val = (val << 1) | bitStream[idx++];
    return val;
  };
  let out = chars[take(2)];
  for (let i = 0; i < 21; i++) out += chars[take(6)];
  return out;
}

export function buildIfc(mesh: Mesh, params: StairParams): string {
  const lines: string[] = [];
  let id = 0;
  const add = (body: string): string => {
    id += 1;
    const tag = `#${id}`;
    lines.push(`${tag}= ${body};`);
    return tag;
  };

  const g = ifcGuid;

  // --- Metadane właściciela ---
  const person = add("IFCPERSON($,'Generator','Schodow',$,$,$,$,$)");
  const org = add("IFCORGANIZATION($,'Generator Schodow WT',$,$,$)");
  const pao = add(`IFCPERSONANDORGANIZATION(${person},${org},$)`);
  const app = add(
    `IFCAPPLICATION(${org},'1.0','Generator Schodow WT','SchodyWT')`,
  );
  const stamp = Math.floor(Date.now() / 1000);
  const owner = add(
    `IFCOWNERHISTORY(${pao},${app},$,.ADDED.,$,${pao},${app},${stamp})`,
  );

  // --- Jednostki (SI, metry) ---
  const uLen = add('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)');
  const uArea = add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)');
  const uVol = add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)');
  const uAng = add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)');
  const units = add(`IFCUNITASSIGNMENT((${uLen},${uArea},${uVol},${uAng}))`);

  // --- Kontekst geometryczny ---
  const origin = add('IFCCARTESIANPOINT((0.,0.,0.))');
  const dirZ = add('IFCDIRECTION((0.,0.,1.))');
  const dirX = add('IFCDIRECTION((1.,0.,0.))');
  const worldCS = add(`IFCAXIS2PLACEMENT3D(${origin},${dirZ},${dirX})`);
  const ctx = add(
    `IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${worldCS},$)`,
  );

  // --- Struktura przestrzenna ---
  const project = add(
    `IFCPROJECT('${g()}',${owner},'Schody WT',$,$,$,$,(${ctx}),${units})`,
  );

  const sitePlace = add(`IFCLOCALPLACEMENT($,${worldCS})`);
  const site = add(
    `IFCSITE('${g()}',${owner},'Teren',$,$,${sitePlace},$,$,.ELEMENT.,$,$,$,$,$)`,
  );
  const bldPlace = add(`IFCLOCALPLACEMENT(${sitePlace},${worldCS})`);
  const building = add(
    `IFCBUILDING('${g()}',${owner},'Budynek',$,$,${bldPlace},$,$,.ELEMENT.,$,$,$)`,
  );
  const storeyPlace = add(`IFCLOCALPLACEMENT(${bldPlace},${worldCS})`);
  const storey = add(
    `IFCBUILDINGSTOREY('${g()}',${owner},'Kondygnacja',$,$,${storeyPlace},$,$,.ELEMENT.,0.)`,
  );

  add(
    `IFCRELAGGREGATES('${g()}',${owner},$,$,${project},(${site}))`,
  );
  add(
    `IFCRELAGGREGATES('${g()}',${owner},$,$,${site},(${building}))`,
  );
  add(
    `IFCRELAGGREGATES('${g()}',${owner},$,$,${building},(${storey}))`,
  );

  // --- Geometria: lista punktów + trójkąty ---
  const coords: string[] = [];
  for (let i = 0; i < mesh.positions.length; i += 3) {
    coords.push(
      `(${num(mesh.positions[i])},${num(mesh.positions[i + 1])},${num(mesh.positions[i + 2])})`,
    );
  }
  const pointList = add(`IFCCARTESIANPOINTLIST3D((${coords.join(',')}))`);

  const faces: string[] = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    // Indeksy IFC są 1-based.
    faces.push(
      `(${mesh.indices[i] + 1},${mesh.indices[i + 1] + 1},${mesh.indices[i + 2] + 1})`,
    );
  }
  const tfs = add(
    `IFCTRIANGULATEDFACESET(${pointList},$,.T.,(${faces.join(',')}),$)`,
  );
  const shapeRep = add(
    `IFCSHAPEREPRESENTATION(${ctx},'Body','Tessellation',(${tfs}))`,
  );
  const prodShape = add(`IFCPRODUCTDEFINITIONSHAPE($,$,(${shapeRep}))`);

  // --- Obiekt schodów ---
  const stairPlace = add(`IFCLOCALPLACEMENT(${storeyPlace},${worldCS})`);
  const stair = add(
    `IFCSTAIR('${g()}',${owner},'Schody',$,$,${stairPlace},${prodShape},$,.${STAIR_TYPE[params.shape]}.)`,
  );
  add(
    `IFCRELCONTAINEDINSPATIALSTRUCTURE('${g()}',${owner},$,$,(${stair}),${storey})`,
  );

  // --- Złożenie pliku STEP ---
  const now = new Date().toISOString();
  const header = [
    'ISO-10303-21;',
    'HEADER;',
    "FILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');",
    `FILE_NAME('schody.ifc','${now}',(''),(''),'Generator Schodow WT','',' ');`,
    "FILE_SCHEMA(('IFC4'));",
    'ENDSEC;',
    'DATA;',
  ];
  return [...header, ...lines, 'ENDSEC;', 'END-ISO-10303-21;', ''].join('\n');
}
