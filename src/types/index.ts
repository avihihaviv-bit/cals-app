// ---------------------------------------------------------------------------
// Core domain types for Nutrition AI
// ---------------------------------------------------------------------------

export type Sex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary' // כמעט לא פעיל
  | 'light' // פעילות קלה
  | 'moderate' // פעילות בינונית
  | 'high' // פעילות גבוהה
  | 'very_high'; // פעילות גבוהה מאוד

export type TrainingType =
  | 'gym'
  | 'football'
  | 'running'
  | 'swimming'
  | 'cycling'
  | 'walking'
  | 'other';

export type Goal =
  | 'maintain'
  | 'lose'
  | 'gain'
  | 'recomposition'
  | 'performance';

export type GoalPace = 'moderate' | 'fast';

export type DataQuality = 'verified' | 'estimated' | 'ai_estimate';

export type DietaryRestriction = 'vegetarian' | 'vegan' | 'gluten_free' | 'dairy_free' | 'kosher';

export interface UserProfile {
  id: string;
  name?: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  trainingDaysPerWeek: number;
  trainingTypes: TrainingType[];
  goal: Goal;
  goalPace?: GoalPace;
  isMinor: boolean;
  /** Manual protein override in grams/day — replaces the computed target when set. */
  customProteinTargetG?: number;
  /** Food ids the user has said they like — used to bias AI recipe/meal-plan suggestions, never to restrict search. */
  likedFoodIds?: string[];
  /** Food ids the user has said they dislike — the AI Coach avoids these in recipes and meal plans. */
  dislikedFoodIds?: string[];
  dietaryRestrictions?: DietaryRestriction[];
  /** Free-text allergy notes entered by the user — surfaced to the AI Coach as context, never auto-detected. */
  allergyNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MacroTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface NutritionFacts {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
  saturatedFatG?: number;
}

/** Units a food serving can be expressed in. */
export type ServingUnit = 'g' | 'ml' | 'serving' | 'piece';

export interface ServingOption {
  label: string; // e.g. "1 serving", "1 piece", "100g"
  unit: ServingUnit;
  grams: number; // gram-equivalent weight of this serving option
}

/** A food item as it exists in a nutrition database (per 100g/ml baseline). */
/**
 * A measure of how close a food is to its whole/unprocessed form — NOT a
 * health or "good/bad" judgment. Score 1-100, see utils/naturalness.ts for
 * the tier bands. `reasons` are short, factual bullets explaining the score
 * (e.g. "Single-ingredient food", "Added sweeteners").
 */
export interface NaturalnessInfo {
  score: number;
  reasons: string[];
}

export interface FoodItem {
  id: string;
  name: string;
  nameHe?: string;
  category?: string;
  imageEmoji?: string;
  imageUrl?: string;
  /** Nutrition per 100 g (or 100 ml for liquids) — the canonical baseline. */
  per100g: NutritionFacts;
  servingOptions: ServingOption[];
  defaultServing: ServingOption;
  dataQuality: DataQuality;
  source: string; // e.g. "USDA FoodData Central", "AI Vision Estimate"
  naturalness: NaturalnessInfo;
  /** Household-measure class (see data/portions.ts) so "2 tbsp" converts to grams; set on AI-learned foods. */
  measureClass?: import('@/data/portions').MeasureClass;
}

export interface RestaurantDish {
  id: string;
  name: string;
  restaurantId: string;
  imageEmoji?: string;
  imageUrl?: string;
  price?: number;
  currency?: string;
  per100g: NutritionFacts;
  servingOptions: ServingOption[];
  defaultServing: ServingOption;
  dataQuality: DataQuality;
  nutritionReliable: boolean;
  naturalness: NaturalnessInfo;
  nameHe?: string;
  aliases?: string[];
  /** Menu section, in Hebrew (המבורגרים, שתייה…). */
  menuCategory?: string;
  /** Hebrew description / ingredients. */
  description?: string;
  reliability?: DishReliability;
  /** Hebrew explanation of where the numbers come from. */
  basis?: string;
  sourceUrl?: string;
  /** Nutrition for one serving as listed (incl. saturated fat when known). */
  perServing?: NutritionFacts;
  /** Whether the serving weight is a known figure or an estimate used only for scaling. */
  weightKnown?: boolean;
  /** Hebrew serving description, e.g. "מנה רגילה". */
  servingDescription?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string[];
  imageEmoji?: string;
  imageUrl?: string;
  rating?: number;
  priceLevel?: 1 | 2 | 3;
  dishIds: string[];
  /** Hebrew display name. */
  nameHe?: string;
  /** Extra search terms (other spellings, Hebrew/English variants). */
  aliases?: string[];
  /** Hebrew category label, e.g. "המבורגרים". */
  categoryHe?: string;
  website?: string;
  /** Hebrew note about branches/locations. */
  branchesNote?: string;
  /** Tailwind gradient classes for the restaurant tile. */
  brandColor?: string;
  origin?: 'builtin' | 'ai' | 'demo';
  /** AI research: when it was researched, which web pages it was based on, and whether a live web search actually ran. */
  researchedAt?: string;
  sources?: { title: string; url: string }[];
  grounded?: boolean;
}

/** How trustworthy a restaurant dish's numbers are. */
export type DishReliability = 'official' | 'estimated' | 'low';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

/** A logged food entry inside the diary. */
export interface DiaryEntry {
  id: string;
  date: string; // YYYY-MM-DD (local)
  mealType: MealType;
  foodId: string;
  foodName: string;
  foodImageEmoji?: string;
  quantityGrams: number;
  servingLabel: string; // display label of chosen serving, e.g. "150g" or "1 slice"
  nutrition: NutritionFacts; // computed for the logged quantity
  dataQuality: DataQuality;
  source: 'search' | 'scan' | 'restaurant' | 'favorite' | 'recent' | 'ai_coach';
  loggedAt: string; // ISO timestamp
  aiConfidence?: 'low' | 'medium' | 'high';
  notes?: string;
  /** Optional: absent on entries logged before this field existed. */
  naturalness?: NaturalnessInfo;
}

export interface WeightLogEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

// ---------------------------------------------------------------------------
// Body measurements & progress photos — private, on-device only.
// ---------------------------------------------------------------------------

export type MeasurementType =
  | 'waist'
  | 'abdomen'
  | 'chest'
  | 'shoulders'
  | 'rightArm'
  | 'leftArm'
  | 'rightThigh'
  | 'leftThigh'
  | 'hips'
  | 'neck'
  | 'calf';

export interface MeasurementEntry {
  id: string;
  type: MeasurementType;
  /** Always stored in centimeters — display converts via the units preference. */
  valueCm: number;
  date: string; // YYYY-MM-DD
  loggedAt: string; // ISO timestamp
}

export type PhotoCategory = 'front' | 'side' | 'back';

export interface ProgressPhoto {
  id: string;
  category: PhotoCategory;
  dataUrl: string;
  date: string; // YYYY-MM-DD
  loggedAt: string; // ISO timestamp
}

/** A plausible alternative identification, offered when the model isn't confident — e.g. "Turkey breast" as an alternative to "Chicken breast". Never presented as more certain than the primary guess. */
export interface FoodAlternative {
  label: string;
  /** Local database id to swap to, when this alternative matches a known food. Absent means "something else" — routes to manual search. */
  foodId?: string;
  /** The AI's per-100g values for this alternative, so choosing it is a one-tap fix even when it isn't in the database. */
  per100g?: NutritionFacts;
  hebrewName?: string;
  emoji?: string;
  /** The user picked this the last time the AI called the food by the same name. */
  fromCorrection?: boolean;
}

/** Something the AI thinks was probably added but can't be seen (cooking oil, dressing) — offered to the user, never added on its own. */
export interface SuggestedDetail {
  type: 'oil' | 'butter' | 'sauce' | 'dressing' | 'sugar' | 'cheese';
  amount: number;
  unit: 'g' | 'tbsp' | 'tsp';
  reason: string;
}

export interface ScannedFoodCandidate {
  id: string;
  foodId: string;
  name: string;
  imageEmoji?: string;
  /** Purely factual: what was actually visible in the photo (shape, color, texture) — never includes assumed quantity or nutrition. */
  seenDescription: string;
  /** Things actually visible in the photo (sauce, oil sheen, cheese, etc.) — distinct from addedDetails, which the user adds manually because they AREN'T visible. */
  visibleExtras?: string[];
  /** Set when this food is naturally counted rather than weighed (e.g. "2 eggs", "3 slices"). */
  unitCount?: number;
  unitLabel?: string;
  /** Grams in one unit (egg, tbsp, slice) when the amount was derived from a count — lets the user change the count instead of grams. */
  unitGrams?: number;
  /** How the amount was worked out, e.g. "1 egg × 60 g (standard)". */
  amountNote?: string;
  estimatedGrams: number;
  /** The min/max range behind estimatedGrams (its midpoint), when the source was a real estimate rather than a fixed serving. */
  estimatedGramsRange?: [number, number];
  /** The per-100g baseline actually used for this candidate's math (from the local database when matched, otherwise the vision model's own estimate) — kept so quantity edits can always be recomputed without re-matching. */
  per100gUsed: NutritionFacts;
  nutrition: NutritionFacts; // for the estimated grams, including any addedDetails below
  /** 0-100 identification confidence. Below IDENTIFICATION_CONFIDENCE_THRESHOLD, the UI must show alternatives instead of asserting the name as fact. */
  identificationConfidence: number;
  /** Legacy coarse band, derived from identificationConfidence — kept for existing UI/copy that expects it. */
  confidence: 'low' | 'medium' | 'high';
  /** Other plausible identifications: shown prominently below the confidence threshold, as a quick "not this?" row otherwise. */
  alternatives?: FoodAlternative[];
  /** True when the nutrition came from our own verified/estimated database; false means it's the vision model's own per-100g guess (dataQuality 'ai_estimate', source 'AI Vision Estimate'). */
  matchedLocalFood: boolean;
  /** Where per100gUsed came from — a real database source when matchedLocalFood, otherwise "AI Vision Estimate". Shown to keep the user honestly informed of data provenance. */
  nutritionSource: string;
  /** Approximate location of this item in the photo, as 0-100 percentages from the top-left, when the model provided one. Used to draw labeled markers over the image. */
  boundingBox?: { xPct: number; yPct: number; wPct: number; hPct: number };
  /** Hidden ingredients (oil, sauce, etc.) the user manually added because the AI can't see them in the photo. */
  addedDetails?: HiddenIngredientEntry[];
  /** Likely-but-invisible additions the AI suggests (e.g. oil it was fried in), each one tap to add. */
  suggestedDetails?: SuggestedDetail[];
  /** The AI's original name for this item — kept so a correction can be remembered for next time. */
  aiName?: string;
  /** The AI's own photo estimate in grams (before the user changed it) — to learn this user's portion habits. */
  aiGrams?: number;
  /** For foods not in the built-in database: the food record to save into "My foods" when this is logged, so it can be found and re-logged later. */
  customFood?: FoodItem;
}

/** A manually-added hidden ingredient (e.g. cooking oil) not visible in the scanned photo. */
export interface HiddenIngredientEntry {
  id: string;
  label: string;
  emoji: string;
  nutrition: NutritionFacts;
}

export interface ScanResult {
  id: string;
  imageDataUrl?: string;
  candidates: ScannedFoodCandidate[];
  createdAt: string;
  /** False when real recognition genuinely could not run (no backend configured, call failed, or the model reported the photo isn't usable) — the UI must never show fabricated candidates in this case, only a clear message plus a manual-search path. */
  recognitionAvailable: boolean;
  /** Whether this result came from analyzing a photo or from text the user typed. Defaults to 'photo'. */
  inputKind?: 'photo' | 'text' | 'label';
  /** Which Gemini model produced this result (shown for transparency). */
  modelUsed?: string;
  /** A hard photo was double-checked by a stronger model; kept = the first answer was surer and stayed. */
  secondOpinion?: { from?: string; by?: string; kept?: boolean };
  /** 'local' = answered instantly from the built-in list; 'cache' = the same input was analyzed before; 'ai' = fresh AI answer. */
  resultSource?: 'ai' | 'cache' | 'local';
  /** Present when recognitionAvailable is false, to explain why (e.g. "photo too blurry to identify anything"). */
  unavailableReason?: string;
  /** Raw technical detail behind unavailableReason (HTTP status / provider message), shown small so failures are diagnosable without server logs. */
  unavailableDetail?: string;
  /** True when the failure is fixable by adding or replacing the Gemini API key in Settings. */
  needsApiKey?: boolean;
}

export interface FoodSearchQuery {
  text: string;
  limit?: number;
}

export interface RestaurantSearchQuery {
  text?: string;
  city?: string;
  cuisine?: string;
}

export type FoodRefType = 'food' | 'dish';

export interface FoodRef {
  refId: string;
  refType: FoodRefType;
}

export interface FavoriteItem extends FoodRef {
  addedAt: string;
}

export interface RecentItem extends FoodRef {
  lastUsedAt: string;
  useCount: number;
}

// ---------------------------------------------------------------------------
// Health / activity integration (Apple Health, Health Connect, etc.)
// ---------------------------------------------------------------------------

/**
 * 'unavailable' = this platform has no way to read health data at all (e.g.
 * a web browser, which has no HealthKit bridge). 'not_connected' = available
 * in principle but the user hasn't granted access yet. 'connected' /
 * 'denied' are the post-permission-prompt outcomes.
 */
export type HealthAuthStatus = 'unavailable' | 'not_connected' | 'connected' | 'denied';

export interface ActivityData {
  date: string; // YYYY-MM-DD
  steps: number;
  activeCalories: number;
  exerciseMinutes: number;
  distanceKm: number;
  flightsClimbed?: number;
}

// ---------------------------------------------------------------------------
// AI Nutrition Coach: recipes and meal plans. Every recipe/plan here is
// assembled deterministically from the local food database (see
// utils/recipeGenerator.ts, utils/mealPlanBuilder.ts) — there is no live LLM
// call, consistent with the rest of the app's "AI" features.
// ---------------------------------------------------------------------------

export type RecipeStyle =
  | 'high_protein'
  | 'healthy'
  | 'quick'
  | 'cheap'
  | 'filling'
  | 'sweet'
  | 'vegetarian'
  | 'balanced';

export type RecipeMealType = MealType | 'dessert';

export interface RecipeIngredient {
  foodId?: string; // absent for a flavor-only add-in (herbs, lemon, spices) that carries no tracked nutrition
  label: string; // e.g. "150g chicken breast" or "A pinch of black pepper"
  grams?: number;
}

export interface Recipe {
  id: string;
  name: string;
  mealType: RecipeMealType;
  nutrition: NutritionFacts;
  ingredients: RecipeIngredient[];
  instructions: string[];
  prepMinutes: number;
  cookMinutes: number;
  whyItFits: string;
  styles: RecipeStyle[];
}

/** A single meal within a generated multi-day plan — reuses the same {foodId, grams} shape as a recommended meal. */
export interface MealPlanSlot {
  id: string;
  mealType: MealType;
  name: string;
  emoji: string;
  items: { foodId: string; grams: number }[];
}

export interface MealPlanDay {
  dayIndex: number;
  date: string; // YYYY-MM-DD
  slots: MealPlanSlot[];
}

export interface SavedMealPlan {
  id: string;
  name: string;
  createdAt: string;
  days: MealPlanDay[];
  /** 'ai' = generated by the AI Meal Plan Builder; 'user' = manually assembled by the user. Never mixed within one plan. */
  origin: 'user' | 'ai';
}
