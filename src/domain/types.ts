export type Aisle =
  | 'Getränke' | 'Drogerie'
  | 'Obst & Gemüse' | 'Fleisch & Wurst' | 'Fisch' | 'Kühlregal' | 'Tiefkühl'
  | 'Brot & Backwaren' | 'Trockenwaren' | 'Konserven & Gläser' | 'Gewürze, Öle & Saucen' | 'Sonstiges';

export type Unit = 'g' | 'ml' | 'kg' | 'l' | 'EL' | 'TL' | 'Stk' | 'Dose' | 'Bund' | 'Zehe' | 'Prise' | 'Scheibe' | 'Pck' | '';

export interface Ingredient {
  /** Katalog-Schlüssel, sonst normalisierter Name */
  key: string;
  name: string;
  /** null = „nach Geschmack“ */
  amount: number | null;
  unit: Unit;
  /** Menge stand nicht im Original und wurde ergänzt */
  estimated?: boolean;
}

export interface Step {
  /** Platzhalter {zutat} wird durch die skalierte Menge ersetzt, {zutat:0.5} durch einen Anteil. */
  text: string;
  minutes: number;
  /** läuft ohne Aufsicht (Ofen, Köcheln, Ziehen) */
  passive: boolean;
  /** Variante für Thermomix / Monsieur Cuisine */
  tm?: string;
}

export interface Storage { fridgeDays: number; freezable: boolean; tip: string }
export interface Nutrition { kcal: number; protein: number; carbs: number; fat: number; /** Anteil erkannter Zutaten 0..1 */ coverage: number }
export type RecipeStatus = 'seed' | 'auto-imported' | 'needs-review' | 'reviewed';

export interface Recipe {
  id: string;
  title: string;
  categoryId: string;
  servings: number;
  minutes: number;
  ingredients: Ingredient[];
  steps: Step[];
  storage: Storage;
  uploadedBy: string;
  source: { type: 'seed' | 'image' | 'link' | 'manual'; ref: string };
  status: RecipeStatus;
  reviewNotes?: string[];
  duplicateOf?: string;
  createdAt: string;
  /** Nährwerte pro Portion laut Quelle; sonst werden sie aus den Zutaten geschätzt */
  given?: { kcal: number; protein: number; carbs: number; fat: number };
  seasons?: Season[];
  labels?: ('Fisch' | '10 Min.' | 'High Protein' | 'Vegan' | 'Vegetarisch')[];
}

export type Season = 'Frühling' | 'Sommer' | 'Herbst' | 'Winter';
export type Theme = 'pastell' | 'weihnachten' | 'herbst';

export interface Category { id: string; name: string; color: string; order: number; hidden: boolean }
export interface Comment { id: string; recipeId: string; author: string; text: string; createdAt: string }
export interface Rating { recipeId: string; author: string; stars: number }
export interface PlanEntry { id: string; recipeId: string; day: number; cookDay: number; persons: number }
export interface ManualItem { id: string; name: string; aisle: Aisle }
export interface ShoppingExtra { id: string; recipeId: string; persons: number }

export type Role = 'admin' | 'user';
export interface Member { id: string; name: string; role: Role }
export interface Invite { code: string; tokenHash: string; expiresAt: string; revoked: boolean; createdBy: string }
export interface Household { id: string; name: string; members: Member[]; invites: Invite[] }

export interface Settings {
  persons: number;
  diet: 'alle' | 'vegetarisch' | 'vegan';
  warnings: boolean;
  thermomix: boolean;
  theme: Theme;
  language: 'de' | 'en' | 'es';
}
