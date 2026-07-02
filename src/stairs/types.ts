// Typy współdzielone przez generator schodów.

/** Rodzaj budynku – decyduje o limitach z Warunków Technicznych (§ 68–69, 298). */
export type BuildingTypeId =
  | 'jednorodzinny'
  | 'wielorodzinny'
  | 'uzytecznosc_publiczna'
  | 'opieka_zdrowotna'
  | 'garaz_pomocnicze';

/** Układ schodów. */
export type StairShape = 'prosty' | 'l' | 'u';

/** Parametry wejściowe zadane przez użytkownika (jednostki: metry). */
export interface StairParams {
  buildingType: BuildingTypeId;
  shape: StairShape;
  /** Wysokość kondygnacji – od poziomu dolnego do górnego wykończonego [m]. */
  floorHeight: number;
  /** Liczba stopni (podstopnic) w całych schodach. */
  steps: number;
  /** Szerokość użytkowa biegu [m]. */
  width: number;
  /** Grubość płyty biegu / spocznika (waist) [m]. */
  waist: number;
  /** Nadwieszenie (nosek) stopnia [m]. */
  nosing: number;
}

export type IssueLevel = 'error' | 'warning' | 'ok';

/** Pojedynczy wynik sprawdzenia zgodności z przepisami. */
export interface Issue {
  level: IssueLevel;
  /** Krótka etykieta kontrolowanej wielkości. */
  title: string;
  /** Opis wraz z wartością i wymaganiem. */
  message: string;
  /** Odwołanie do przepisu, np. „WT § 68”. */
  ref?: string;
}

/** Wartości pochodne wyliczone z parametrów. */
export interface Derived {
  /** Wysokość jednego stopnia h [m]. */
  riser: number;
  /** Szerokość stopnia (going) s [m]. */
  going: number;
  /** Wynik wzoru Blondela 2h + s [m]. */
  blondel: number;
  /** Kąt nachylenia biegu [°]. */
  angle: number;
  /** Długość rzutu poziomego biegu prostego [m]. */
  run: number;
  /** Liczba biegów. */
  flights: number;
  /** Liczba stopni w najdłuższym biegu. */
  stepsPerFlight: number;
}
