# Generator Schodów 3D (zgodnych z Warunkami Technicznymi)

Aplikacja webowa (React + TypeScript + Vite + Three.js) do tworzenia modeli 3D
schodów zgodnych z polskimi **Warunkami Technicznymi** (Rozporządzenie Ministra
Infrastruktury z 12.04.2002, Dz.U. 2002 nr 75 poz. 690, z późn. zm.) i eksportu
ich do formatów importowalnych przez **ArchiCAD**.

## Funkcje

- **Parametryzacja** – rodzaj budynku, układ (prosty / kątowy L / powrotny U),
  wysokość kondygnacji, liczba stopni, szerokość biegu, grubość płyty, nadwieszenie.
- **Podgląd 3D** na żywo (obrót / zoom) – żelbetowy bieg płytowy z piłokształtnym
  wierzchem, pochyłym spodem, spocznikami i noskami.
- **Kontrola zgodności z WT** – automatyczne sprawdzenie z odwołaniami do paragrafów:
  - **§ 68** – maks. wysokość stopnia i min. szerokość biegu wg rodzaju budynku,
  - **§ 69** – maks. liczba stopni w biegu oraz wzór Blondela `2h + s = 0,60–0,65 m`,
  - **§ 298** – wysokość balustrady (w danych typów budynków),
  - dodatkowo: kąt nachylenia i zalecana min. szerokość stopnia.
- **Automatyczny dobór** liczby stopni dla zadanej wysokości kondygnacji.
- **Eksport**:
  - **IFC** (IFC4) – obiekt `IfcStair` z geometrią `IfcTriangulatedFaceSet`
    w strukturze Project → Site → Building → Storey; **jednostki: metry**
    (zalecany do ArchiCAD – zachowuje typ obiektu BIM i skalę),
  - **STL**, **OBJ**, **DXF** (3DFACE) – siatka bryłowa w **milimetrach**.

## Import do ArchiCAD

- **IFC**: `Plik → Interoperacyjność → Otwórz / Scal…` → wybór pliku `.ifc`.
- **STL / DXF**: dodatek importu (STL Import-Export / DXF-DWG). Przy imporcie
  siatkowym ustaw jednostkę **milimetry**.

## Rodzaje budynków i limity (§ 68–69)

| Rodzaj budynku | Min. szer. biegu | Maks. wys. stopnia | Maks. stopni w biegu |
|---|---|---|---|
| Jednorodzinny / wnętrze mieszkania | 0,80 m | 0,19 m | 17 |
| Mieszkalny wielorodzinny | 1,20 m | 0,175 m | 17 |
| Użyteczności publicznej / zamieszkania zbiorowego | 1,20 m | 0,175 m | 17 |
| Opieki zdrowotnej | 1,40 m | 0,15 m | 14 |
| Garaż / pomieszczenie pomocnicze | 0,80 m | 0,20 m | 17 |

## Uruchomienie

```bash
npm install
npm run dev      # tryb deweloperski
npm run build    # produkcja (tsc + vite)
npm run preview  # podgląd builda
```

## Struktura kodu

```
src/
  stairs/
    types.ts        # typy parametrów, wielkości pochodne, komunikaty
    regulations.ts  # tabela WT, wzór Blondela, walidacja, dobór stopni
    mesh.ts         # generator siatki (bryły, ekstruzja profilu, triangulacja)
    geometry.ts     # budowa schodów: bieg + układy prosty / L / U
    exporters.ts    # STL / OBJ / DXF
    ifc.ts          # eksport IFC4 (IfcStair + IfcTriangulatedFaceSet)
  components/
    StairApp/       # formularz, metryki, walidacja, eksport
    StairViewer/    # podgląd 3D (Three.js)
```

> Uwaga: generator wspiera projektowanie, ale nie zastępuje weryfikacji przez
> uprawnionego projektanta. Wynik należy sprawdzić względem aktualnych przepisów
> i projektu konstrukcyjnego.
