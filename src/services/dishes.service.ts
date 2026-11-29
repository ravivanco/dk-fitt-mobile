import { apiClient } from '@/services/api.client';

export type DishListItem = {
  id: string;
  title: string;
  description: string;
  calories: number;
  category?: string;
  imageUrl?: string;
  preparationMinutes?: number;
  proteinGrams?: number;
  carbsGrams?: number;
  fatGrams?: number;
  raw: unknown;
};

type DishListResult = {
  dishes: DishListItem[];
  page: number;
  limit: number;
  hasNextPage: boolean;
};

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function toOptionalNumber(value: unknown): number | undefined {
  const parsed = toNumber(value, NaN);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function mealTimeLabel(value: unknown): string {
  const raw = toText(value, '');
  const labels: Record<string, string> = {
    '1': 'Desayuno',
    '2': 'Media manana',
    '3': 'Almuerzo',
    '4': 'Media tarde',
    '5': 'Cena',
  };
  return labels[raw] ?? raw;
}

function unwrapPayload(input: unknown): any {
  if (!input || typeof input !== 'object') return input;
  const root = input as any;
  if (root.success === true && 'data' in root) return root.data;
  return root.data ?? root;
}

function pickDishArray(payload: any): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.dishes)) return payload.dishes;
  if (Array.isArray(payload.platos)) return payload.platos;
  if (payload.data && typeof payload.data === 'object') return pickDishArray(payload.data);
  return [];
}

function normalizeDish(input: unknown, index: number): DishListItem {
  const dish = input && typeof input === 'object' ? (input as any) : {};
  const id = toText(
    dish.id_plato ?? dish.id ?? dish.id_dish ?? dish.idPlato ?? dish.codigo,
    `dish-${index}`,
  );
  const title = toText(
    dish.nombre_plato ?? dish.nombre ?? dish.title ?? dish.name ?? dish.plato,
    `Plato ${index + 1}`,
  );

  return {
    id,
    title,
    description: toText(
      dish.descripcion_plato ?? dish.descripcion ?? dish.description ?? dish.summary ?? dish.receta,
      '',
    ),
    calories: Math.max(
      0,
      Math.round(toNumber(dish.calorias_totales ?? dish.calorias ?? dish.calories ?? dish.kcal ?? dish.total_calories, 0)),
    ),
    category: mealTimeLabel(
      dish.categoria ?? dish.category ?? dish.tipo_comida ?? dish.tiempo_comida ?? dish.id_tiempo_comida,
    ),
    imageUrl: toText(dish.imagen_url ?? dish.url_imagen ?? dish.imageUrl ?? dish.image_url ?? dish.imagen, ''),
    preparationMinutes: toOptionalNumber(dish.tiempo_preparacion_min ?? dish.preparation_minutes),
    proteinGrams: toOptionalNumber(dish.proteinas_totales ?? dish.proteinas_g ?? dish.protein_g),
    carbsGrams: toOptionalNumber(dish.carbohidratos_totales ?? dish.carbohidratos_g ?? dish.carbs_g),
    fatGrams: toOptionalNumber(dish.grasas_totales ?? dish.grasas_g ?? dish.fat_g),
    raw: input,
  };
}

function readHasNextPage(payload: any, page: number, limit: number, count: number): boolean {
  const meta = payload?.meta ?? payload?.pagination ?? payload?.paginacion ?? {};
  const totalPages = toNumber(meta.totalPages ?? meta.total_pages ?? meta.pages, NaN);
  if (Number.isFinite(totalPages)) return page < totalPages;

  const total = toNumber(meta.total ?? meta.totalItems ?? meta.total_items, NaN);
  if (Number.isFinite(total)) return page * limit < total;

  const hasNext = meta.hasNextPage ?? meta.has_next_page ?? meta.hasNext;
  if (typeof hasNext === 'boolean') return hasNext;

  return count >= limit;
}

export async function fetchDishesPage(params: { page?: number; limit?: number } = {}): Promise<DishListResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const response = await apiClient.get('/dishes', {
    params: { page, limit },
    timeout: 60_000,
  });
  const payload = unwrapPayload(response.data);
  const items = pickDishArray(payload);

  return {
    dishes: items.map(normalizeDish),
    page,
    limit,
    hasNextPage: readHasNextPage(payload, page, limit, items.length),
  };
}
