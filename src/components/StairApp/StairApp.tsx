import { useMemo, useState } from 'react';
import { buildStair } from '../../stairs/geometry';
import {
  BUILDING_RULES,
  derive,
  suggestSteps,
  validate,
} from '../../stairs/regulations';
import { exportMesh, type ExportFormat } from '../../stairs/exporters';
import type { BuildingTypeId, StairParams, StairShape } from '../../stairs/types';
import { StairViewer } from '../StairViewer/StairViewer';
import styles from './StairApp.module.css';

const SHAPES: Array<{ id: StairShape; label: string; hint: string }> = [
  { id: 'prosty', label: 'Prosty', hint: 'Jeden bieg' },
  { id: 'l', label: 'Kątowy L', hint: 'Zwrot 90° ze spocznikiem' },
  { id: 'u', label: 'Powrotny U', hint: 'Zwrot 180° ze spocznikiem' },
];

const EXPORTS: Array<{ fmt: ExportFormat; label: string; desc: string }> = [
  { fmt: 'ifc', label: 'IFC', desc: 'BIM – zalecane, metry' },
  { fmt: 'stl', label: 'STL', desc: 'Siatka, mm' },
  { fmt: 'obj', label: 'OBJ', desc: 'Siatka, mm' },
  { fmt: 'dxf', label: 'DXF', desc: '3DFACE, mm' },
];

const DEFAULTS: StairParams = {
  buildingType: 'jednorodzinny',
  shape: 'prosty',
  floorHeight: 2.9,
  steps: 16,
  width: 0.9,
  waist: 0.15,
  nosing: 0.02,
};

function fmt(v: number, d = 3): string {
  return v.toFixed(d).replace('.', ',');
}

export function StairApp() {
  const [params, setParams] = useState<StairParams>(DEFAULTS);

  const derived = useMemo(() => derive(params), [params]);
  const issues = useMemo(() => validate(params, derived), [params, derived]);
  const { mesh } = useMemo(() => buildStair(params), [params]);

  const rule = BUILDING_RULES[params.buildingType];
  const hasError = issues.some((i) => i.level === 'error');

  const set = <K extends keyof StairParams>(key: K, value: StairParams[K]) =>
    setParams((p) => ({ ...p, [key]: value }));

  const onBuildingChange = (id: BuildingTypeId) => {
    const r = BUILDING_RULES[id];
    setParams((p) => ({
      ...p,
      buildingType: id,
      // Podnieś szerokość do minimum wymaganego dla nowego typu budynku.
      width: Math.max(p.width, r.minFlightWidth),
    }));
  };

  const autoSteps = () => set('steps', suggestSteps(params.floorHeight, rule));

  const download = (fmt: ExportFormat) => {
    const file = exportMesh(fmt, mesh, params);
    const blob = new Blob([file.content], { type: file.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>Generator Schodów 3D</h1>
        <p className={styles.subtitle}>
          Modele zgodne z Warunkami Technicznymi (Dz.U. 2002 nr 75) — eksport do
          ArchiCAD (IFC / STL / OBJ / DXF)
        </p>
      </header>

      <div className={styles.grid}>
        {/* --- Panel parametrów --- */}
        <section className={styles.panel}>
          <h2 className={styles.h2}>Parametry</h2>

          <label className={styles.field}>
            <span>Rodzaj budynku</span>
            <select
              value={params.buildingType}
              onChange={(e) => onBuildingChange(e.target.value as BuildingTypeId)}
            >
              {Object.values(BUILDING_RULES).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>

          <div className={styles.field}>
            <span>Układ schodów</span>
            <div className={styles.segmented}>
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.hint}
                  className={params.shape === s.id ? styles.segActive : styles.seg}
                  onClick={() => set('shape', s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <NumberField
            label="Wysokość kondygnacji"
            unit="m"
            value={params.floorHeight}
            step={0.05}
            min={0.5}
            max={6}
            onChange={(v) => set('floorHeight', v)}
          />

          <div className={styles.stepsRow}>
            <NumberField
              label="Liczba stopni"
              unit="szt."
              value={params.steps}
              step={1}
              min={2}
              max={60}
              integer
              onChange={(v) => set('steps', Math.round(v))}
            />
            <button type="button" className={styles.auto} onClick={autoSteps}>
              Dobierz automatycznie
            </button>
          </div>

          <NumberField
            label="Szerokość biegu"
            unit="m"
            value={params.width}
            step={0.05}
            min={0.6}
            max={3}
            onChange={(v) => set('width', v)}
          />
          <NumberField
            label="Grubość płyty biegu"
            unit="m"
            value={params.waist}
            step={0.01}
            min={0.05}
            max={0.4}
            onChange={(v) => set('waist', v)}
          />
          <NumberField
            label="Nadwieszenie (nosek)"
            unit="m"
            value={params.nosing}
            step={0.005}
            min={0}
            max={0.06}
            onChange={(v) => set('nosing', v)}
          />
        </section>

        {/* --- Podgląd + wyniki --- */}
        <section className={styles.panel}>
          <h2 className={styles.h2}>Podgląd 3D</h2>
          <div className={styles.viewer}>
            <StairViewer mesh={mesh} />
          </div>

          <div className={styles.metrics}>
            <Metric label="Wys. stopnia h" value={`${fmt(derived.riser)} m`} />
            <Metric label="Szer. stopnia s" value={`${fmt(derived.going)} m`} />
            <Metric label="2h + s" value={`${fmt(derived.blondel)} m`} />
            <Metric label="Nachylenie" value={`${fmt(derived.angle, 1)}°`} />
            <Metric label="Liczba biegów" value={`${derived.flights}`} />
            <Metric label="Stopni w biegu" value={`${derived.stepsPerFlight}`} />
          </div>
        </section>
      </div>

      {/* --- Kontrola zgodności --- */}
      <section className={styles.panel}>
        <h2 className={styles.h2}>
          Zgodność z przepisami{' '}
          <span className={hasError ? styles.badgeErr : styles.badgeOk}>
            {hasError ? 'Wykryto niezgodności' : 'Zgodne z WT'}
          </span>
        </h2>
        <ul className={styles.issues}>
          {issues.map((it, i) => (
            <li key={i} className={styles[`issue_${it.level}`]}>
              <span className={styles.issueDot} />
              <div>
                <strong>{it.title}</strong> — {it.message}
                {it.ref && <em className={styles.ref}>{it.ref}</em>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* --- Eksport --- */}
      <section className={styles.panel}>
        <h2 className={styles.h2}>Eksport do ArchiCAD</h2>
        <div className={styles.exports}>
          {EXPORTS.map((e) => (
            <button
              key={e.fmt}
              type="button"
              className={styles.export}
              onClick={() => download(e.fmt)}
            >
              <strong>{e.label}</strong>
              <span>{e.desc}</span>
            </button>
          ))}
        </div>
        <p className={styles.note}>
          W ArchiCAD: <strong>Plik → Interoperacyjność → Scal / Otwórz</strong>{' '}
          (IFC) lub dodatek importu STL/DXF. IFC tworzy obiekt typu{' '}
          <em>IfcStair</em> w metrach; formaty siatkowe są w milimetrach.
          {hasError && (
            <>
              {' '}
              <strong>Uwaga:</strong> bieżące parametry naruszają Warunki
              Techniczne — model można wyeksportować, ale skoryguj oznaczone
              pozycje.
            </>
          )}
        </p>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.metric}>
      <span className={styles.metricLabel}>{label}</span>
      <span className={styles.metricValue}>{value}</span>
    </div>
  );
}

interface NumberFieldProps {
  label: string;
  unit: string;
  value: number;
  step: number;
  min: number;
  max: number;
  integer?: boolean;
  onChange: (v: number) => void;
}

function NumberField({
  label,
  unit,
  value,
  step,
  min,
  max,
  integer,
  onChange,
}: NumberFieldProps) {
  return (
    <label className={styles.field}>
      <span>
        {label} <em className={styles.unit}>[{unit}]</em>
      </span>
      <div className={styles.numRow}>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={integer ? value : Number(value.toFixed(3))}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (!Number.isNaN(v)) onChange(Math.min(Math.max(v, min), max));
          }}
        />
      </div>
    </label>
  );
}
