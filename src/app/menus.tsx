import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormBackgroundDecor } from '@/components/forms/components/form-background-decor';
import { BackButton } from '@/components/navigation/back-button';
import { BottomNav } from '@/components/navigation/bottom-nav';
import { fetchDishesPage, type DishListItem } from '@/services/dishes.service';
import { loadDishDetails, type DishDetails } from '@/services/plan.service';

const DISHES_PAGE_SIZE = 5;

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function emojiForDish(dish: DishListItem) {
  const text = normalizeText(`${dish.title} ${dish.category ?? ''}`);

  if (text.includes('atun') || text.includes('pescado') || text.includes('salmon')) return '🐟';
  if (text.includes('pollo') || text.includes('pavo')) return '🍗';
  if (text.includes('res') || text.includes('carne')) return '🥩';
  if (text.includes('huevo') || text.includes('tigrillo')) return '🍳';
  if (text.includes('arroz') || text.includes('quinoa')) return '🍚';
  if (text.includes('avena') || text.includes('yogur')) return '🥣';
  if (text.includes('ensalada') || text.includes('brocoli') || text.includes('espinaca')) return '🥗';
  if (text.includes('batido') || text.includes('jugo')) return '🥤';
  if (text.includes('fresa') || text.includes('sandia') || text.includes('uva') || text.includes('mora')) return '🍓';
  if (text.includes('aguacate')) return '🥑';
  if (text.includes('pasta')) return '🍝';
  if (text.includes('tostada') || text.includes('sandwich') || text.includes('wrap')) return '🥪';
  if (text.includes('platano') || text.includes('maduro')) return '🍌';
  if (text.includes('desayuno')) return '🥐';
  if (text.includes('cena')) return '🍽️';
  return '🍽️';
}

function DishCard({
  dish,
  expanded,
  details,
  loadingDetails,
  detailsError,
  onToggleExpand,
}: {
  dish: DishListItem;
  expanded: boolean;
  details?: DishDetails;
  loadingDetails?: boolean;
  detailsError?: string | null;
  onToggleExpand: () => void;
}) {
  const ingredients = details?.ingredients ?? [];
  const preparation = details?.preparation ?? [];
  const recipe = details?.recipe ?? dish.description;

  return (
    <View style={styles.dishCard}>
      <View style={styles.dishHeader}>
        {dish.imageUrl ? (
          <Image source={{ uri: dish.imageUrl }} style={styles.dishAvatarImage} resizeMode="cover" />
        ) : (
          <View style={styles.dishAvatar}>
            <Text style={styles.dishEmoji}>{emojiForDish(dish)}</Text>
          </View>
        )}

        <View style={styles.dishInfo}>
          <Text style={styles.dishTitle} numberOfLines={2}>{dish.title}</Text>
          <Text style={styles.dishSubtext} numberOfLines={1}>
            {dish.category || 'Comida'} · Disponible
          </Text>
        </View>

        <View style={styles.dishRight}>
          <Text style={styles.dishKcal}>{dish.calories || '--'}</Text>
          <Text style={styles.dishKcalUnit}>kcal</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.expandToggle} activeOpacity={0.7} onPress={onToggleExpand}>
        <Text style={styles.expandToggleText}>
          {expanded ? 'Ocultar ingredientes y preparacion' : 'Ver ingredientes y preparacion'}
        </Text>
        <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color="#b5aba0" />
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.detailBox}>
          {loadingDetails ? (
            <View style={styles.detailStateRow}>
              <ActivityIndicator size="small" color="#1aa44f" />
              <Text style={styles.detailMutedText}>Cargando receta...</Text>
            </View>
          ) : null}

          {!loadingDetails && detailsError ? (
            <View style={styles.detailStateRow}>
              <MaterialCommunityIcons name="alert-circle-outline" size={16} color="#ef4444" />
              <Text style={styles.detailErrorText}>{detailsError}</Text>
            </View>
          ) : null}

          {!loadingDetails ? (
            <>
              {recipe ? (
                <View style={styles.detailSection}>
                  <View style={styles.detailSectionHeader}>
                    <MaterialCommunityIcons name="file-document-outline" size={15} color="#f5a623" />
                    <Text style={styles.detailSectionTitle}>Descripcion</Text>
                  </View>
                  <Text style={styles.detailText}>{recipe}</Text>
                </View>
              ) : null}

              <View style={styles.detailSection}>
                <View style={styles.detailSectionHeader}>
                  <MaterialCommunityIcons name="basket-outline" size={15} color="#1aa44f" />
                  <Text style={styles.detailSectionTitle}>Ingredientes</Text>
                </View>
                {ingredients.length > 0 ? ingredients.map((ingredient, index) => (
                  <View key={`${dish.id}-ingredient-${index}`} style={styles.ingredientRow}>
                    <MaterialCommunityIcons name="circle-small" size={18} color="#9a9083" />
                    <Text style={styles.ingredientText}>{ingredient}</Text>
                  </View>
                )) : (
                  <Text style={styles.detailPlaceholderText}>No hay ingredientes disponibles todavia.</Text>
                )}
              </View>

              <View style={styles.detailSection}>
                <View style={styles.detailSectionHeader}>
                  <MaterialCommunityIcons name="chef-hat" size={15} color="#f5a623" />
                  <Text style={styles.detailSectionTitle}>Modo de preparacion</Text>
                </View>
                {preparation.length > 0 ? preparation.map((step, index) => (
                  <View key={`${dish.id}-step-${index}`} style={styles.prepRow}>
                    <View style={[styles.prepNumber, index === 0 && styles.prepNumberActive]}>
                      <Text style={styles.prepNumberText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.prepText}>{step}</Text>
                  </View>
                )) : (
                  <Text style={styles.detailPlaceholderText}>No hay pasos de preparacion disponibles todavia.</Text>
                )}
              </View>

              <View style={styles.macroRow}>
                {typeof dish.preparationMinutes === 'number' ? (
                  <View style={styles.macroPill}>
                    <MaterialCommunityIcons name="clock-outline" size={13} color="#7c7268" />
                    <Text style={styles.macroPillText}>{Math.round(dish.preparationMinutes)} min</Text>
                  </View>
                ) : null}
                {typeof dish.proteinGrams === 'number' ? <Text style={styles.macroPillText}>Proteina {Math.round(dish.proteinGrams)}g</Text> : null}
                {typeof dish.carbsGrams === 'number' ? <Text style={styles.macroPillText}>Carbs {Math.round(dish.carbsGrams)}g</Text> : null}
                {typeof dish.fatGrams === 'number' ? <Text style={styles.macroPillText}>Grasas {Math.round(dish.fatGrams)}g</Text> : null}
              </View>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export default function MenusScreen() {
  const [dishes, setDishes] = useState<DishListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPage, setNextPage] = useState(1);
  const [hasMoreDishes, setHasMoreDishes] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedDishIds, setExpandedDishIds] = useState<string[]>([]);
  const [detailsById, setDetailsById] = useState<Record<string, DishDetails>>({});
  const [loadingDetailsById, setLoadingDetailsById] = useState<Record<string, boolean>>({});
  const [detailErrorsById, setDetailErrorsById] = useState<Record<string, string>>({});

  const loadDishes = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const result = await fetchDishesPage({ page: 1, limit: DISHES_PAGE_SIZE });
      setDishes(result.dishes);
      setNextPage(2);
      setHasMoreDishes(result.hasNextPage);
      setExpandedDishIds([]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No pudimos cargar los platos disponibles.';
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadMoreDishes = useCallback(async () => {
    if (loadingMore || loading || !hasMoreDishes) return;
    setLoadingMore(true);

    try {
      const result = await fetchDishesPage({ page: nextPage, limit: DISHES_PAGE_SIZE });
      setDishes((current) => {
        const seen = new Set(current.map((dish) => dish.id));
        const newDishes = result.dishes.filter((dish) => !seen.has(dish.id));
        return [...current, ...newDishes];
      });
      setNextPage((current) => current + 1);
      setHasMoreDishes(result.hasNextPage && result.dishes.length > 0);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No pudimos cargar mas platos.';
      setError(message);
    } finally {
      setLoadingMore(false);
    }
  }, [hasMoreDishes, loading, loadingMore, nextPage]);

  const toggleDish = useCallback(async (dish: DishListItem) => {
    const isExpanded = expandedDishIds.includes(dish.id);
    setExpandedDishIds((current) => (
      isExpanded ? current.filter((id) => id !== dish.id) : [...current, dish.id]
    ));

    if (isExpanded || detailsById[dish.id] || loadingDetailsById[dish.id]) return;

    setLoadingDetailsById((current) => ({ ...current, [dish.id]: true }));
    setDetailErrorsById((current) => {
      const next = { ...current };
      delete next[dish.id];
      return next;
    });

    try {
      const details = await loadDishDetails(dish.id);
      setDetailsById((current) => ({ ...current, [dish.id]: details }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No pudimos cargar ingredientes y preparacion.';
      setDetailErrorsById((current) => ({ ...current, [dish.id]: message }));
    } finally {
      setLoadingDetailsById((current) => ({ ...current, [dish.id]: false }));
    }
  }, [detailsById, expandedDishIds, loadingDetailsById]);

  useEffect(() => {
    void loadDishes();
  }, [loadDishes]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.wrapper}>
        <FormBackgroundDecor />

        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadDishes('refresh')}
              tintColor="#22a656"
              colors={['#22a656']}
            />
          }
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <BackButton />
            <Text style={styles.title}>Menus disponibles</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
          <Text style={styles.counterText}>
            {dishes.length} platos cargados{hasMoreDishes ? ' · puedes cargar mas' : ' · no hay mas platos'}
          </Text>

          {loading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator color="#22a656" />
              <Text style={styles.stateText}>Cargando platos...</Text>
            </View>
          ) : error ? (
            <View style={styles.stateCard}>
              <MaterialCommunityIcons name="alert-circle-outline" size={34} color="#ef4444" />
              <Text style={styles.stateTitle}>No se pudieron cargar los menus</Text>
              <Text style={styles.stateText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} activeOpacity={0.8} onPress={() => void loadDishes()}>
                <Text style={styles.retryButtonText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : dishes.length === 0 ? (
            <View style={styles.stateCard}>
              <MaterialCommunityIcons name="food-off-outline" size={34} color="#8e8579" />
              <Text style={styles.stateTitle}>Sin platos disponibles</Text>
              <Text style={styles.stateText}>La API no devolvio platos para mostrar.</Text>
            </View>
          ) : (
            <View style={styles.dishList}>
              {dishes.map((dish) => (
                <DishCard
                  key={dish.id}
                  dish={dish}
                  expanded={expandedDishIds.includes(dish.id)}
                  details={detailsById[dish.id]}
                  loadingDetails={Boolean(loadingDetailsById[dish.id])}
                  detailsError={detailErrorsById[dish.id]}
                  onToggleExpand={() => void toggleDish(dish)}
                />
              ))}
              {hasMoreDishes ? (
                <TouchableOpacity
                  style={[styles.loadMoreButton, loadingMore && styles.loadMoreButtonDisabled]}
                  activeOpacity={0.8}
                  disabled={loadingMore}
                  onPress={() => void loadMoreDishes()}>
                  {loadingMore ? (
                    <ActivityIndicator size="small" color="#16a34a" />
                  ) : (
                    <MaterialCommunityIcons name="plus-circle-outline" size={22} color="#16a34a" />
                  )}
                  <Text style={styles.loadMoreText}>{loadingMore ? 'Cargando...' : 'Cargar mas platos'}</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.endListBadge}>
                  <MaterialCommunityIcons name="check-circle-outline" size={18} color="#16a34a" />
                  <Text style={styles.endListText}>Ya cargaste todos los platos disponibles</Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        <BottomNav />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8f6f1',
  },
  wrapper: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#f8f6f1',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 112,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0f1115',
    flex: 1,
    textAlign: 'center',
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#ece7df',
    overflow: 'hidden',
    marginBottom: 7,
  },
  progressFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#22a656',
  },
  counterText: {
    color: '#8e8579',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 14,
  },
  stateCard: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#efebe4',
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#101318',
    textAlign: 'center',
  },
  stateText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#8e8579',
    fontWeight: '600',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#f0f8f3',
    borderWidth: 1.5,
    borderColor: '#c3e8ca',
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#101318',
  },
  dishList: {
    gap: 12,
  },
  loadMoreButton: {
    minHeight: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#c3e8ca',
    backgroundColor: '#f0f8f3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  loadMoreButtonDisabled: {
    opacity: 0.7,
  },
  loadMoreText: {
    color: '#16a34a',
    fontSize: 14,
    fontWeight: '900',
  },
  endListBadge: {
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: '#f8fbf8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  endListText: {
    color: '#16a34a',
    fontSize: 12,
    fontWeight: '800',
  },
  dishCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#ebe4da',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
    shadowColor: '#120f08',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 3,
    overflow: 'hidden',
  },
  dishHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 15,
  },
  dishAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fffdf8',
    borderWidth: 1,
    borderColor: '#eadfce',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  dishEmoji: {
    fontSize: 27,
    lineHeight: 31,
  },
  dishAvatarImage: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fffdf8',
    marginRight: 14,
  },
  dishInfo: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  dishTitle: {
    color: '#101318',
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
  },
  dishSubtext: {
    marginTop: 4,
    color: '#9a9083',
    fontSize: 12,
    fontWeight: '700',
  },
  dishRight: {
    minWidth: 52,
    alignItems: 'center',
  },
  dishKcal: {
    color: '#16a34a',
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '900',
  },
  dishKcalUnit: {
    color: '#16a34a',
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '800',
  },
  expandToggle: {
    borderTopWidth: 1,
    borderTopColor: '#efe9df',
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  expandToggleText: {
    color: '#b0a69a',
    fontSize: 12,
    fontWeight: '900',
  },
  detailBox: {
    borderTopWidth: 1,
    borderTopColor: '#f2ece3',
    paddingTop: 14,
    paddingBottom: 16,
    gap: 14,
  },
  detailStateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: '#faf8f4',
    padding: 10,
  },
  detailMutedText: {
    color: '#8e8579',
    fontSize: 12,
    fontWeight: '800',
  },
  detailErrorText: {
    flex: 1,
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '800',
  },
  detailSection: {
    gap: 8,
  },
  detailSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailSectionTitle: {
    color: '#101318',
    fontSize: 13,
    fontWeight: '900',
  },
  detailText: {
    color: '#6f675f',
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  ingredientText: {
    flex: 1,
    color: '#6f675f',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  prepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  prepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#efe9df',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  prepNumberActive: {
    backgroundColor: '#22a656',
  },
  prepNumberText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
  },
  prepText: {
    flex: 1,
    color: '#6f675f',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  detailPlaceholderText: {
    color: '#b0a69a',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  macroRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  macroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  macroPillText: {
    color: '#7c7268',
    backgroundColor: '#faf8f4',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 11,
    fontWeight: '900',
  },
});
