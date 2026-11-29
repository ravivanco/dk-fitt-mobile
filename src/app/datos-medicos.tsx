import React, { useEffect, useState } from 'react';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { FormBackgroundDecor } from '@/components/forms/components/form-background-decor';
import { BottomNav } from '@/components/navigation/bottom-nav';
import { IMCGauge } from '@/components/metrics/IMC';
import { useAuth } from '@/hooks/use-auth';
import { authStore } from '@/store/auth.store';
import { apiClient } from '@/services/api.client';

const normalizeText = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();

// Componente Anillo Circular para Porcentajes
const PercentageRing = ({
  percentage,
  color,
  label,
  unit,
  noData = false,
}: {
  percentage: number;
  color: string;
  label: string;
  unit: string;
  noData?: boolean;
}) => {
  const size = 140;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = noData
    ? circumference
    : circumference - (percentage / 100) * circumference;

  return (
    <>
      <View style={styles.ringSvgWrapper}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Fondo del anillo */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e0e7ff"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Anillo de progreso */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={noData ? '#e0e7ff' : color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
          {/* Porcentaje en el centro */}
          <SvgText
            x={size / 2}
            y={size / 2}
            textAnchor="middle"
            dy="0.3em"
            fontSize="20"
            fontWeight="900"
            fill={noData ? '#c8c3bb' : color}
          >
            {noData ? '–' : `${percentage.toFixed(1)}%`}
          </SvgText>
        </Svg>
      </View>
      <Text style={styles.ringLabelCircular}>{label}</Text>
      <Text style={styles.ringUnitCircular}>{unit}</Text>
    </>
  );
};

// Categorías de alimentos (5 grupos)
const FOOD_CATEGORIES = {
  proteinas: { name: 'Proteínas', emoji: '🍗', color: '#ef4444' },
  carbohidratos: { name: 'Carbohidratos', emoji: '🍞', color: '#92400e' },
  lacteos: { name: 'Lácteos', emoji: '🥛', color: '#f97316' },
  vegetales: { name: 'Vegetales', emoji: '🥦', color: '#22c55e' },
  frutas: { name: 'Frutas', emoji: '🍇', color: '#a855f7' },
};

// Mapeo exacto de IDs a categorías según la API
const ALIMENTO_ID_MAPPING: { [key: number]: string } = {
  // Proteínas
  3: 'proteinas',   // Pescado
  5: 'proteinas',   // Legumbres
  6: 'proteinas',   // Pollo
  11: 'proteinas',  // Atun
  12: 'proteinas',  // Res
  16: 'proteinas',  // Pavo
  18: 'proteinas',  // Huevos
  // Carbohidratos
  2: 'carbohidratos',   // Arroz
  4: 'carbohidratos',   // Quinoa
  8: 'carbohidratos',   // Pasta
  10: 'carbohidratos',  // Batata
  20: 'carbohidratos',  // Papas
  25: 'carbohidratos',  // Pan
  28: 'carbohidratos',  // Avena
  // Lácteos
  15: 'lacteos',   // Queso
  17: 'lacteos',   // Yogur
  30: 'lacteos',   // Cuajada
  31: 'lacteos',   // Crema
  33: 'lacteos',   // Mantequilla
  // Vegetales
  1: 'vegetales',   // Zanahoria
  21: 'vegetales',  // Brocoli
  23: 'vegetales',  // Lechuga
  26: 'vegetales',  // Cebolla
  27: 'vegetales',  // Espinaca
  32: 'vegetales',  // Pimientos
  // Frutas
  7: 'frutas',    // Banana
  9: 'frutas',    // Uvas
  13: 'frutas',   // Fresas
  14: 'frutas',   // Naranja
  19: 'frutas',   // Sandia
  22: 'frutas',   // Manzana
  24: 'frutas',   // Arandanos
};

// Mapeo de alimentos a categorías por nombre (fallback)
const categorizarAlimento = (alimento: any): string => {
  // Si el backend ya envÃ­a una categorÃ­a/grupo, usarla como fuente de verdad
  // para evitar clasificaciones errÃ³neas (ej: "Mora" cayendo en vegetales).
  const rawCategory =
    typeof alimento?.categoria === 'string'
      ? alimento.categoria
      : typeof alimento?.category === 'string'
        ? alimento.category
        : typeof alimento?.grupo === 'string'
          ? alimento.grupo
          : undefined;

  if (rawCategory) {
    const normalized = rawCategory.toLowerCase().trim();
    if (normalized in FOOD_CATEGORIES) return normalized;
    if (normalized.includes('prote')) return 'proteinas';
    if (normalized.includes('carb')) return 'carbohidratos';
    if (normalized.includes('lact')) return 'lacteos';
    if (normalized.includes('veget')) return 'vegetales';
    if (normalized.includes('frut')) return 'frutas';
  }

  const idAlimento = alimento.id_alimento;
  
  // Primero intentar por ID
  if (idAlimento && ALIMENTO_ID_MAPPING[idAlimento]) {
    return ALIMENTO_ID_MAPPING[idAlimento];
  }

  // Fallback por nombre
  const nombre = (alimento.nombre_alimento || alimento.nombre || '').toLowerCase();
  
  const keywordsByCategory = {
    proteinas: ['pollo', 'res', 'carne', 'pescado', 'huevo', 'legumbre', 'atun', 'pavo', 'carne molida'],
    carbohidratos: ['arroz', 'pan', 'pasta', 'papa', 'avena', 'quinoa', 'batata', 'maiz'],
    lacteos: ['leche', 'yogur', 'queso', 'mantequilla', 'crema', 'requeson', 'cuajada'],
    vegetales: ['brocoli', 'zanahoria', 'espinaca', 'cebolla', 'pimiento', 'lechuga', 'tomate', 'pepino'],
    frutas: ['manzana', 'banana', 'naranja', 'uva', 'fresa', 'sandia', 'arandano', 'piña', 'durazno', 'mora', 'mango', 'papaya', 'melon', 'kiwi'],
  };

  for (const [category, keywords] of Object.entries(keywordsByCategory)) {
    if (keywords.some(kw => nombre.includes(kw))) {
      return category;
    }
  }

  return 'vegetales'; // categoría por defecto
};

const calcularIMC = (peso: number, altura: number): string => {
  if (!peso || !altura || altura <= 0) return '–';
  const imc = peso / (altura * altura);
  return imc.toFixed(1);
};

type FoodCatalogItem = {
  id_alimento: number;
  nombre_alimento: string;
  categoria?: string;
  [key: string]: unknown;
};

const getFoodId = (value: any): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (value && typeof value === 'object') {
    const raw = (value as any).id_alimento ?? (value as any).id ?? (value as any).food_id;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const extractFoodCatalogItems = (input: unknown): FoodCatalogItem[] => {
  const items: FoodCatalogItem[] = [];

  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }

    if (!node || typeof node !== 'object') return;

    const record = node as Record<string, unknown>;
    const id =
      typeof record.id_alimento === 'number'
        ? record.id_alimento
        : typeof record.id === 'number'
          ? record.id
          : typeof record.food_id === 'number'
            ? record.food_id
            : null;

    const nombre =
      typeof record.nombre_alimento === 'string'
        ? record.nombre_alimento
        : typeof record.nombre === 'string'
          ? record.nombre
          : typeof record.name === 'string'
            ? record.name
            : typeof record.food_name === 'string'
              ? record.food_name
              : null;

    const categoria =
      typeof record.categoria === 'string'
        ? record.categoria
        : typeof record.category === 'string'
          ? record.category
          : typeof record.grupo === 'string'
            ? record.grupo
            : null;

    if (id !== null && nombre) {
      items.push({
        ...(record as any),
        id_alimento: id,
        nombre_alimento: nombre,
        ...(categoria ? { categoria } : {}),
      });
    }

    Object.values(record).forEach(visit);
  };

  visit(input);

  const dedup = new Map<number, FoodCatalogItem>();
  items.forEach((item) => {
    if (!dedup.has(item.id_alimento)) dedup.set(item.id_alimento, item);
  });
  return Array.from(dedup.values());
};

export default function DatosMedicosScreen() {
  const { logout, isLoading } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [userEval, setUserEval] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [preferredFoods, setPreferredFoods] = useState<any[]>([]);
  const [foodCatalog, setFoodCatalog] = useState<FoodCatalogItem[]>([]);
  const [foodCatalogLoading, setFoodCatalogLoading] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<{ [key: string]: boolean }>({
    proteinas: false,
    carbohidratos: false,
    lacteos: false,
    vegetales: false,
    frutas: false,
  });
  const [addFoodModal, setAddFoodModal] = useState<{
    visible: boolean;
    categoryKey: keyof typeof FOOD_CATEGORIES | null;
    name: string;
    saving: boolean;
    error: string | null;
  }>({
    visible: false,
    categoryKey: null,
    name: '',
    saving: false,
    error: null,
  });

  const toggleCategory = (categoryKey: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryKey]: !prev[categoryKey]
    }));
  };

  const ensureFoodCatalogLoaded = async (forceReload = false) => {
    if (foodCatalogLoading) return;
    if (!forceReload && foodCatalog.length > 0) return;

    setFoodCatalogLoading(true);
    try {
      const res = await apiClient.get('/foods?limit=500');
      const data = res.data?.data ?? res.data;
      const items = extractFoodCatalogItems(data);
      setFoodCatalog(items);
      return items;
    } catch (error) {
      console.warn('[datos-medicos] No se pudo cargar el catÃ¡logo de alimentos:', error);
    } finally {
      setFoodCatalogLoading(false);
    }
  };

  const openAddFood = (categoryKey: keyof typeof FOOD_CATEGORIES) => {
    setAddFoodModal({
      visible: true,
      categoryKey,
      name: '',
      saving: false,
      error: null,
    });
    void ensureFoodCatalogLoaded(false);
  };

  const closeAddFood = () => {
    setAddFoodModal((prev) => ({ ...prev, visible: false, saving: false, error: null }));
  };

  const persistPreferredFoods = async (nextFoods: any[]) => {
    const ids = nextFoods
      .map((item: any) => getFoodId(item))
      .filter((id: any): id is number => typeof id === 'number' && Number.isFinite(id));

    const uniqueIds = Array.from(new Set(ids));
    await apiClient.put('/patient-profile/me', { alimentos_preferidos: uniqueIds });
  };

  const handleSelectExistingFood = async (food: FoodCatalogItem) => {
    const normalizedName = normalizeText(food.nombre_alimento);
    const alreadySelected = preferredFoods.some((item: any) => {
      const itemId = getFoodId(item);
      if (itemId && itemId === food.id_alimento) return true;

      const itemName =
        (item?.nombre_alimento ?? item?.nombre ?? '').toString()
        || (itemId ? (foodCatalog.find((c) => c.id_alimento === itemId)?.nombre_alimento ?? '') : '');

      return itemName ? normalizeText(itemName) === normalizedName : false;
    });

    if (alreadySelected) {
      setAddFoodModal((prev) => ({ ...prev, error: 'Ese alimento ya estÃ¡ agregado.' }));
      return;
    }

    setAddFoodModal((prev) => ({ ...prev, saving: true, error: null }));
    const nextFoods = [...preferredFoods, food];
    setPreferredFoods(nextFoods);
    try {
      await persistPreferredFoods(nextFoods);
      closeAddFood();
    } catch (persistErr) {
      console.warn('[datos-medicos] No se pudo persistir alimentos_preferidos al agregar existente:', persistErr);
      setAddFoodModal((prev) => ({ ...prev, saving: false, error: 'No pudimos guardar el alimento. Intenta nuevamente.' }));
    }
  };

  const handleCreateCustomFood = async () => {
    const categoryKey = addFoodModal.categoryKey;
    const name = addFoodModal.name.trim();

    if (!categoryKey) return;
    if (name.length < 2) {
      setAddFoodModal((prev) => ({ ...prev, error: 'Escribe un nombre válido (mínimo 2 letras).' }));
      return;
    }

    setAddFoodModal((prev) => ({ ...prev, saving: true, error: null }));

    try {
      const normalizedInput = normalizeText(name);

      const alreadySelected = preferredFoods.some((item: any) => {
        const itemId = getFoodId(item);
        const itemName =
          (item?.nombre_alimento ?? item?.nombre ?? '').toString()
          || (itemId ? (foodCatalog.find((c) => c.id_alimento === itemId)?.nombre_alimento ?? '') : '');

        return itemName ? normalizeText(itemName) === normalizedInput : false;
      });

      if (alreadySelected) {
        setAddFoodModal((prev) => ({
          ...prev,
          saving: false,
          error: 'Ese alimento ya estÃ¡ agregado.',
        }));
        return;
      }

      // Si ya existe en el catÃ¡logo para la categorÃ­a, lo agregamos (evita error "ya existe").
      const existingInCategory = foodCatalog.find((item) => {
        if (categorizarAlimento(item) !== categoryKey) return false;
        return normalizeText(item.nombre_alimento) === normalizedInput;
      });

      if (existingInCategory) {
        const nextFoods = [...preferredFoods, existingInCategory];
        setPreferredFoods(nextFoods);
        try {
          await persistPreferredFoods(nextFoods);
        } catch (persistErr) {
          console.warn('[datos-medicos] No se pudo persistir alimentos_preferidos al agregar existente:', persistErr);
        }
        closeAddFood();
        return;
      }

      const res = await apiClient.post('/foods/custom', { nombre: name, categoria: categoryKey });
      const payload = res.data?.data ?? res.data;
      const created = payload?.food ?? payload;
      const createdId = created?.id_alimento ?? created?.id ?? null;

      const nextFood = {
        ...(created ?? {}),
        id_alimento: created?.id_alimento ?? createdId,
        nombre_alimento: created?.nombre_alimento ?? created?.nombre ?? name,
        // Preservar la categoría seleccionada si el backend no la devuelve.
        categoria: created?.categoria ?? categoryKey,
      };

      const nextFoods = [...preferredFoods, nextFood];
      setPreferredFoods(nextFoods);

      // Mantener el catÃ¡logo local alineado (si el backend devolviÃ³ un alimento existente por idempotencia).
      if (createdId) {
        setFoodCatalog((prev) => {
          const id = Number(createdId);
          if (!Number.isFinite(id)) return prev;
          if (prev.some((item) => item.id_alimento === id)) return prev;
          return [...prev, nextFood as any];
        });
      }

      // (La actualizaciÃ³n del estado ya se hizo con `nextFoods`)

      // Mejor esfuerzo: persistir también como preferido en el perfil (si el backend acepta update parcial).
      if (createdId) {
        try {
          await persistPreferredFoods(nextFoods);
        } catch (persistErr) {
          console.warn('[datos-medicos] No se pudo persistir alimentos_preferidos con el alimento custom:', persistErr);
        }
      }

      closeAddFood();
    } catch (err) {
      console.warn('[datos-medicos] create custom food failed:', err);

      const status =
        typeof (err as any)?.status === 'number'
          ? (err as any).status
          : typeof (err as any)?.response?.status === 'number'
            ? (err as any).response.status
            : undefined;
      const message = typeof (err as any)?.message === 'string' ? (err as any).message : '';
      const backendMessage =
        typeof (err as any)?.backendData?.error === 'string'
          ? (err as any).backendData.error
          : typeof (err as any)?.backendData?.error?.message === 'string'
            ? (err as any).backendData.error.message
            : '';
      const combined = `${message} ${backendMessage}`.toLowerCase();
      const looksLikeDuplicate =
        status === 409 ||
        combined.includes('ya existe') ||
        combined.includes('already exists') ||
        combined.includes('duplicate');

      if (looksLikeDuplicate && addFoodModal.categoryKey) {
        try {
          const res = await apiClient.get('/foods?limit=500');
          const data = res.data?.data ?? res.data;
          const items = extractFoodCatalogItems(data);
          setFoodCatalog(items);

          const normalizedInput = normalizeText(name);
          const categoryKey = addFoodModal.categoryKey;
          const existing = items.find((item) => {
            if (normalizeText(item.nombre_alimento) !== normalizedInput) return false;
            return categorizarAlimento(item) === categoryKey;
          });

          if (existing) {
            await handleSelectExistingFood(existing);
            return;
          }

          setAddFoodModal((prev) => ({
            ...prev,
            saving: false,
            error: 'Ese alimento ya existe, pero no aparece en la lista de alimentos que devuelve la API.',
          }));
          return;
        } catch (fallbackErr) {
          console.warn('[datos-medicos] duplicate fallback failed:', fallbackErr);
        }
      }
      setAddFoodModal((prev) => ({
        ...prev,
        saving: false,
        error: 'No pudimos guardar el alimento. Si ya existe, selecciÃ³nalo o cambia el nombre.',
      }));
    }
  };

  useEffect(() => {
    let mounted = true;
    const loadUser = async () => {
      try {
        const userData = await authStore.getUser();

        // Obtener datos frescos del perfil desde la API (incluye onboarding)
        let mergedUser = userData;
        try {
          const profileRes = await apiClient.get('/patient-profile/me');
          const profileData = profileRes.data?.data ?? profileRes.data;
          if (profileData && mounted) {
            // La API puede devolver el onboarding anidado o flat.
            // Construimos el objeto onboarding que el componente espera.
            const apiOnboarding = profileData.onboarding ?? {
              nivel_actividad_fisica: profileData.nivel_actividad_fisica,
              objetivo:               profileData.objetivo,
              alergias_intolerancias: profileData.alergias_intolerancias,
              restricciones_alimenticias: profileData.restricciones_alimenticias,
              condiciones:            profileData.condiciones ?? [],
              alimentos_preferidos:   profileData.alimentos_preferidos ?? [],
              deportes:               profileData.deportes ?? [],
            };
            mergedUser = { ...userData, ...profileData, onboarding: apiOnboarding };
          }
        } catch (profileErr) {
          console.warn('[datos-medicos] No se pudo cargar el perfil del paciente:', profileErr);
          // Seguimos con los datos del store
        }

        if (mounted) {
          setUser(mergedUser);
          const nextPreferidos = mergedUser?.onboarding?.alimentos_preferidos;
          setPreferredFoods(Array.isArray(nextPreferidos) ? nextPreferidos : []);
          void ensureFoodCatalogLoaded();
        }

        // Obtener evaluación clínica
        try {
          const evalRes = await apiClient.get('/clinical-evaluations/me/history');
          if (mounted && evalRes.data?.data && Array.isArray(evalRes.data.data) && evalRes.data.data.length > 0) {
            setUserEval(evalRes.data.data[0]);
          } else if (mounted && mergedUser?.evaluacion_clinica) {
            setUserEval(mergedUser.evaluacion_clinica);
          }
        } catch (error) {
          console.error('Error fetching clinical evaluation history:', error);
          if (mounted && mergedUser?.evaluacion_clinica) {
            setUserEval(mergedUser.evaluacion_clinica);
          }
        }
      } catch (error) {
        console.error('Error loading user:', error);
        if (mounted) setErrorMessage('Los datos guardados están corruptos. Sesión reiniciada.');
        try {
          await authStore.clearSession();
        } catch (clearError) {
          console.error('Error clearing session:', clearError);
        }
      } finally {
        if (mounted) setLoadingUser(false);
      }
    };

    loadUser();
    return () => { mounted = false; };
  }, []);

  if (loadingUser) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#5eb3c4" />
        </View>
      </SafeAreaView>
    );
  }

  if (errorMessage) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert-circle" size={48} color="#ef5350" style={styles.errorIcon} />
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => void logout()}>
            <Text style={styles.retryButtonText}>Ir al Login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Sin evaluación clínica = paciente nuevo, la nutricionista no ha ingresado datos
  const hasEval = userEval !== null;

  const onboarding = user?.onboarding || {};
  const nivelActividad = onboarding.nivel_actividad_fisica || '–';
  const objetivo = onboarding.objetivo || '–';
  const alergias = onboarding.alergias_intolerancias || '–';
  const restricciones = onboarding.restricciones_alimenticias || '–';
  const condiciones = onboarding.condiciones || [];
  const alimentosSource = preferredFoods.length > 0 ? preferredFoods : (onboarding.alimentos_preferidos || []);
  const alimentos = (() => {
    if (!Array.isArray(alimentosSource)) return [];

    return alimentosSource
      .map((item: any) => {
        // Si ya es objeto con nombre, lo respetamos.
        if (item && typeof item === 'object') return item;

        // Si es ID (number/string), intentamos resolverlo contra el catÃ¡logo.
        const id = getFoodId(item);
        if (!id) return null;
        const resolved = foodCatalog.find((c) => c.id_alimento === id);
        return resolved ?? { id_alimento: id, nombre_alimento: `#${id}` };
      })
      .filter(Boolean);
  })();
  const deportes = onboarding.deportes || [];

  // Solo usar valores reales de la evaluación clínica — sin fallbacks hardcodeados
  const peso = hasEval && userEval?.peso_kg ? parseFloat(userEval.peso_kg) : 0;
  const altura = hasEval && userEval?.altura_cm ? (parseFloat(userEval.altura_cm) / 100) : 0;
  const alturaVisual = altura;
  const porcentajeGrasa = hasEval && userEval?.porcentaje_grasa ? parseFloat(userEval.porcentaje_grasa) : 0;
  const porcentajeAgua = hasEval && userEval?.agua_corporal_pct ? parseFloat(userEval.agua_corporal_pct) : 0;

  const masaMuscular = hasEval && userEval?.masa_muscular_kg ? parseFloat(userEval.masa_muscular_kg) : 0;
  const grasaVisceral = hasEval && userEval?.grasa_visceral ? parseFloat(userEval.grasa_visceral) : 0;
  const masaOsea = hasEval && userEval?.masa_osea_kg ? parseFloat(userEval.masa_osea_kg) : 0;
  const metabolismoBasal = hasEval && userEval?.tmb_kcal ? Math.round(parseFloat(userEval.tmb_kcal)) : 0;
  const imc = hasEval ? (userEval?.imc || calcularIMC(peso, altura)) : null;

  const muscleMin = 20;
  const muscleMax = 50;
  const muscleProgress = hasEval
    ? Math.min(Math.max(((masaMuscular - muscleMin) / (muscleMax - muscleMin)) * 100, 0), 100)
    : 0;
  const muscleStatus = hasEval
    ? (masaMuscular >= 28 ? 'Bueno' : masaMuscular >= 24 ? 'Moderado' : 'Bajo')
    : 'Sin datos';
  const muscleStatusColor = hasEval
    ? (masaMuscular >= 28 ? '#10b981' : masaMuscular >= 24 ? '#f59e0b' : '#ef4444')
    : '#c8c3bb';
  const visceralFatMax = 20;
  const visceralFatProgress = hasEval ? Math.min((grasaVisceral / visceralFatMax) * 100, 100) : 0;
  const visceralFatStatus = hasEval
    ? (grasaVisceral <= 9 ? 'Buen progreso' : grasaVisceral <= 14 ? 'Moderado' : 'Elevado')
    : 'Sin datos';
  const visceralFatStatusColor = hasEval
    ? (grasaVisceral <= 9 ? '#22c55e' : grasaVisceral <= 14 ? '#f59e0b' : '#ef4444')
    : '#c8c3bb';
  const boneMassMax = 5;
  const boneMassProgress = hasEval ? Math.min((masaOsea / boneMassMax) * 100, 100) : 0;
  const boneMassStatus = hasEval
    ? (masaOsea >= 3 ? 'Huesos fuertes' : masaOsea >= 2.3 ? 'Óptimo' : 'Bajo')
    : 'Sin datos';
  const boneMassStatusColor = hasEval
    ? (masaOsea >= 3 ? '#22c55e' : masaOsea >= 2.3 ? '#7c5a36' : '#ef4444')
    : '#c8c3bb';
  const boneMassMarkerLeft = `${Math.min(Math.max(boneMassProgress - 2, 0), 96)}%`;


  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FormBackgroundDecor />
      <ScrollView
        style={styles.container}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageHeaderLabel}>Datos Médicos</Text>
          <Text style={styles.pageHeaderSubtitle}>Tu información de salud</Text>
        </View>

        {/* Información de Salud */}
        <View style={styles.card}>
          <Text style={styles.subsectionTitle}>Información de Salud</Text>
          
          <View style={styles.healthRow}>
            <View style={styles.healthIcon}>
              <Text style={styles.healthEmoji}>💪</Text>
            </View>
            <View style={styles.healthContent}>
              <Text style={styles.healthLabel}>ACTIVIDAD FÍSICA</Text>
              <Text style={styles.healthValue}>{nivelActividad.charAt(0).toUpperCase() + nivelActividad.slice(1)}</Text>
            </View>
          </View>

          {condiciones.length > 0 && (
            <View style={styles.healthRow}>
              <View style={styles.healthIcon}>
                <Text style={styles.healthEmoji}>🏥</Text>
              </View>
              <View style={styles.healthContent}>
                <Text style={styles.healthLabel}>CONDICIÓN MÉDICA</Text>
                <Text style={styles.healthValue}>{condiciones.map((c: any) => c.nombre).join(', ')}</Text>
              </View>
            </View>
          )}

          <View style={styles.healthRow}>
            <View style={styles.healthIcon}>
              <Text style={styles.healthEmoji}>⚠️</Text>
            </View>
            <View style={styles.healthContent}>
              <Text style={styles.healthLabel}>ALERGIAS</Text>
              <Text style={styles.healthValue}>{alergias || 'Ninguna'}</Text>
            </View>
          </View>

          <View style={styles.healthRow}>
            <View style={styles.healthIcon}>
              <Text style={styles.healthEmoji}>🎯</Text>
            </View>
            <View style={styles.healthContent}>
              <Text style={styles.healthLabel}>OBJETIVO</Text>
              <Text style={styles.healthValue}>{objetivo}</Text>
            </View>
          </View>

          {deportes.length > 0 && (
            <View style={styles.healthRow}>
              <View style={styles.healthIcon}>
                <Text style={styles.healthEmoji}>⚽</Text>
              </View>
              <View style={styles.healthContent}>
                <Text style={styles.healthLabel}>DEPORTES</Text>
                <Text style={styles.healthValue}>
                  {deportes
                    .map((d: any) => {
                      // La API puede devolver objetos {deporte:'natacion'} o strings directos
                      const raw = typeof d === 'string' ? d : (d?.deporte ?? d?.nombre ?? d?.nombre_deporte ?? '');
                      return raw.charAt(0).toUpperCase() + raw.slice(1);
                    })
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Alimentos Preferidos */}
        <View style={styles.card}>
            <Text style={styles.subsectionTitle}>Alimentos Preferidos</Text>
            
            {Object.entries(FOOD_CATEGORIES).map(([categoryKey, categoryInfo]: any) => {
              const alimentosEnCategoria = alimentos.filter((a: any) => categorizarAlimento(a) === categoryKey);
              
              const isExpanded = expandedCategories[categoryKey];
              
              return (
                <View key={categoryKey} style={styles.categoryContainer}>
                  <TouchableOpacity 
                    style={[
                      styles.categoryHeaderButton,
                      isExpanded && styles.categoryHeaderButtonExpanded,
                    ]}
                    onPress={() => toggleCategory(categoryKey)}
                  >
                    <View style={styles.categoryLeftContent}>
                      <Text style={styles.categoryEmoji}>{categoryInfo.emoji}</Text>
                      <Text style={styles.categoryTitle}>{categoryInfo.name}</Text>
                    </View>
                    <View style={styles.categoryRightContent}>
                      <View style={styles.categoryCount}>
                        <Text style={styles.categoryCountText}>{alimentosEnCategoria.length}</Text>
                      </View>
                      <MaterialIcons 
                        name={isExpanded ? 'expand-less' : 'expand-more'} 
                        size={24} 
                        color="#7c7268" 
                      />
                    </View>
                  </TouchableOpacity>
                  
                  {isExpanded && (
                    <View style={styles.chipContainer}>
                      {alimentosEnCategoria.map((alimento: any, idx: number) => (
                        <View key={idx} style={styles.foodChip}>
                          <Text style={styles.chipText}>{alimento.nombre_alimento || alimento.nombre || '–'}</Text>
                        </View>
                      ))}
                      <Pressable
                        style={[styles.addFoodButton, { backgroundColor: categoryInfo.color }]}
                        onPress={() => openAddFood(categoryKey as keyof typeof FOOD_CATEGORIES)}
                      >
                        <MaterialIcons name="add" size={24} color="white" />
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

        {/* Modal: agregar alimento custom */}
        <Modal
          visible={addFoodModal.visible}
          transparent
          animationType="fade"
          onRequestClose={closeAddFood}
        >
          <Pressable style={styles.modalOverlay} onPress={closeAddFood}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>Agregar alimento</Text>
              <Text style={styles.modalSubtitle}>
                Categoría:{' '}
                <Text style={styles.modalSubtitleStrong}>
                  {addFoodModal.categoryKey ? FOOD_CATEGORIES[addFoodModal.categoryKey].name : '—'}
                </Text>
              </Text>

              <TextInput
                placeholder="Ej: Zapote"
                placeholderTextColor="#9ca3af"
                value={addFoodModal.name}
                onChangeText={(text) => setAddFoodModal((prev) => ({ ...prev, name: text, error: null }))}
                style={styles.modalInput}
                autoCapitalize="words"
                autoCorrect={false}
                editable={!addFoodModal.saving}
              />

              {addFoodModal.categoryKey && (
                <View style={styles.modalSuggestions}>
                  <View style={styles.modalSuggestionsHeader}>
                    <Text style={styles.modalSuggestionsTitle}>Disponibles</Text>
                    {foodCatalogLoading ? <ActivityIndicator size="small" color="#6b7280" /> : null}
                  </View>

                  <View style={styles.modalSuggestionsWrap}>
                    {(() => {
                      const categoryKey = addFoodModal.categoryKey;
                      const query = normalizeText(addFoodModal.name);

                      const selectedNames = new Set(
                        preferredFoods.map((item: any) =>
                          normalizeText(
                            (item?.nombre_alimento ?? item?.nombre ?? '').toString()
                            || (() => {
                              const id = getFoodId(item);
                              return id ? (foodCatalog.find((c) => c.id_alimento === id)?.nombre_alimento ?? '') : '';
                            })(),
                          )
                        ),
                      );

                      const selectedIds = new Set(
                        preferredFoods
                          .map((item: any) => getFoodId(item))
                          .filter((id: any): id is number => typeof id === 'number' && Number.isFinite(id)),
                      );

                      const candidates = foodCatalog
                        .filter((item) => categorizarAlimento(item) === categoryKey)
                        .filter((item) => !selectedIds.has(item.id_alimento))
                        .filter((item) => !selectedNames.has(normalizeText(item.nombre_alimento)))
                        .filter((item) => (query.length > 0 ? normalizeText(item.nombre_alimento).includes(query) : true))
                        .slice(0, 18);

                      if (candidates.length === 0) {
                        return (
                          <Text style={styles.modalSuggestionsEmpty}>
                            {query.length > 0
                              ? 'No encontramos coincidencias. Puedes crear uno nuevo.'
                              : 'No hay mÃ¡s alimentos disponibles para agregar.'}
                          </Text>
                        );
                      }

                      return candidates.map((item) => (
                        <Pressable
                          key={`suggest-${item.id_alimento}`}
                          style={styles.modalSuggestionChip}
                          onPress={() => void handleSelectExistingFood(item)}
                          disabled={addFoodModal.saving}
                        >
                          <Text style={styles.modalSuggestionChipText}>{item.nombre_alimento}</Text>
                        </Pressable>
                      ));
                    })()}
                  </View>
                </View>
              )}

              {addFoodModal.error ? <Text style={styles.modalError}>{addFoodModal.error}</Text> : null}

              <View style={styles.modalActions}>
                <Pressable
                  style={[styles.modalBtn, styles.modalBtnGhost]}
                  onPress={closeAddFood}
                  disabled={addFoodModal.saving}
                >
                  <Text style={styles.modalBtnGhostText}>Cancelar</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalBtn, styles.modalBtnPrimary, addFoodModal.saving && { opacity: 0.7 }]}
                  onPress={() => void handleCreateCustomFood()}
                  disabled={addFoodModal.saving}
                >
                  {addFoodModal.saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.modalBtnPrimaryText}>Guardar</Text>
                  )}
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Alimentos a Evitar */}
        <View style={styles.card}>
          <Text style={styles.subsectionTitle}>Alimentos a Evitar</Text>
          <View style={styles.healthRow}>
            <View style={styles.healthIcon}>
              <Text style={styles.healthEmoji}>🚫</Text>
            </View>
            <View style={styles.healthContent}>
              <Text style={styles.healthLabel}>RESTRICCIÓN</Text>
              <Text style={styles.healthValue}>{restricciones || 'Ninguna'}</Text>
            </View>
          </View>
        </View>

        {/* Métricas Biométricas */}
        <View style={styles.card}>
          <Text style={styles.subsectionTitle}>Métricas Biométricas</Text>

          {/* Altura y Peso - Visión General */}
          <View style={styles.bioHeaderRow}>
            <View style={styles.bioDataCard}>
              <View style={styles.bioIconSmall}>
                <Text style={styles.bioIconText}>📏</Text>
              </View>
              <Text style={styles.bioLabel}>ALTURA</Text>
              <Text style={[styles.bioValueLarge, !hasEval && { color: '#c8c3bb' }]}>
                {hasEval ? `${alturaVisual.toFixed(2)}m` : '–'}
              </Text>
            </View>
            <View style={styles.bioDataCard}>
              <View style={styles.bioIconSmall}>
                <Text style={styles.bioIconText}>⚖️</Text>
              </View>
              <Text style={styles.bioLabel}>PESO</Text>
              <Text style={[styles.bioValueLarge, !hasEval && { color: '#c8c3bb' }]}>
                {hasEval ? `${peso.toFixed(1)}kg` : '–'}
              </Text>
            </View>
          </View>

          {/* IMC Gauge */}
          <View style={styles.imcSectionContainer}>
            <View style={styles.imcGaugeWrapper}>
              {hasEval ? (
                <IMCGauge height={altura} weight={peso} gender="Male" age={0} />
              ) : (
                <View style={styles.imcPendingCard}>
                  <MaterialCommunityIcons name="lock-outline" size={30} color="#c8c3bb" />
                  <Text style={styles.imcPendingTitle}>IMC Pendiente</Text>
                  <Text style={styles.imcPendingText}>
                    Tu nutricionista registrará estos datos en tu primera consulta
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Anillos de Porcentajes */}
          <View style={styles.metricsRingsContainer}>
            <View style={styles.ringCardCircular}>
              <Text style={styles.ringTitle}>Grasa Corporal</Text>
              <PercentageRing
                percentage={porcentajeGrasa}
                color="#ef4444"
                label=""
                unit=""
                noData={!hasEval}
              />
            </View>
            <View style={styles.ringCardCircular}>
              <Text style={styles.ringTitle}>Agua Corporal</Text>
              <PercentageRing
                percentage={porcentajeAgua}
                color="#0ea5e9"
                label=""
                unit=""
                noData={!hasEval}
              />
            </View>
          </View>


          {/* Datos Adicionales con Barras Progresivas */}
          {/* Primera Fila: Masa Muscular (ancho completo) */}
          <View style={styles.muscleCardFull}>
            <View style={styles.muscleCardHeader}>
              <View style={styles.muscleCardHeaderLeft}>
                <View style={styles.muscleCardIconWrapper}>
                  <Text style={styles.muscleCardIcon}>💪</Text>
                </View>
                <View style={styles.muscleCardTitleWrapper}>
                  <Text style={styles.muscleCardTitle}>Masa Muscular</Text>
                  <Text style={styles.muscleCardSubtitle}>Peso de músculos</Text>
                </View>
              </View>
              <View style={styles.muscleCardValueInline}>
                <Text style={[styles.muscleCardValue, !hasEval && { color: '#c8c3bb' }]}>
                  {hasEval ? masaMuscular : '–'}
                </Text>
                {hasEval && <Text style={styles.muscleCardUnit}>kg</Text>}
              </View>
            </View>

            <View style={styles.muscleCardRangeContainer}>
              <Text style={styles.muscleCardRangeLabel}>Rango</Text>
              <View style={styles.muscleCardRangeValues}>
                <Text style={styles.muscleCardRangeMin}>20kg</Text>
                <View style={styles.muscleCardRangeBar}>
                  {Array.from({ length: 7 }).map((_, index) => {
                    const segmentStart = (index / 7) * 100;
                    const segmentEnd = ((index + 1) / 7) * 100;
                    const isActive = muscleProgress > segmentStart;
                    const activeWidth = Math.min(Math.max((muscleProgress - segmentStart) / (segmentEnd - segmentStart), 0), 1);

                    return (
                      <View key={index} style={styles.muscleCardSegment}>
                        <View
                          style={[
                            styles.muscleCardSegmentFill,
                            {
                              width: isActive ? `${activeWidth * 100}%` : '0%',
                              backgroundColor: muscleStatusColor,
                            },
                          ]}
                        />
                      </View>
                    );
                  })}
                </View>
                <Text style={styles.muscleCardRangeMax}>50kg</Text>
              </View>
            </View>

            <View style={styles.muscleCardStatus}>
              <Text style={styles.muscleCardStatusLabel}>Estado:</Text>
              <Text style={[styles.muscleCardStatusText, { color: muscleStatusColor }]}>{muscleStatus}</Text>
              <MaterialIcons name="info-outline" size={16} color="#c4b8aa" />
            </View>
          </View>

          {/* Grasa Visceral */}
          <View style={styles.visceralFatCardHorizontal}>
            <View style={styles.visceralFatHeader}>
              <View style={styles.visceralFatHeaderLeft}>
                <View style={styles.visceralFatIconBadge}>
                  <MaterialCommunityIcons name="heart-pulse" size={30} color="#f97316" />
                </View>
                <View style={styles.visceralFatTitleWrap}>
                  <Text style={styles.visceralFatTitle}>Grasa Visceral</Text>
                  <Text style={styles.visceralFatSubtitle}>Grasa alrededor de órganos</Text>
                </View>
              </View>
              <Text style={[styles.visceralFatValueLarge, !hasEval && { color: '#c8c3bb' }]}>
                {hasEval ? grasaVisceral : '–'}
              </Text>
            </View>

            <View style={styles.visceralFatRangeContainer}>
              <Text style={styles.visceralFatRangeLabel}>Rango</Text>
              <View style={styles.visceralFatScaleRow}>
                <Text style={styles.visceralFatScaleMin}>1</Text>
                <View style={styles.visceralFatScaleTrack}>
                  {Array.from({ length: 10 }).map((_, index) => {
                    const segmentValue = index + 1;
                    const segmentColor =
                      segmentValue <= 5 ? '#34c759' : segmentValue <= 8 ? '#fbbf24' : '#ef4444';

                    return (
                      <View key={index} style={[styles.visceralFatScaleSegment, { backgroundColor: segmentColor }]} />
                    );
                  })}
                  <View style={[styles.visceralFatMarker, { left: `${Math.min(Math.max(visceralFatProgress - 2, 0), 96)}%` }]} />
                </View>
                <Text style={styles.visceralFatScaleMax}>{visceralFatMax}</Text>
              </View>
            </View>

            <View style={styles.visceralFatFooter}>
              <Text style={styles.visceralFatFooterLabel}>Estado:</Text>
              <Text style={[styles.visceralFatFooterValue, { color: visceralFatStatusColor }]}>{visceralFatStatus}</Text>
              <MaterialIcons name="info-outline" size={16} color="#c4b8aa" />
            </View>
          </View>

          {/* Masa Ósea */}
          <View style={styles.boneMassCardHorizontal}>
            <View style={styles.boneMassHeader}>
              <View style={styles.boneMassHeaderLeft}>
                <View style={styles.boneMassIconBadge}>
                  <MaterialCommunityIcons name="bone" size={32} color="#7c5a36" />
                </View>
                <View style={styles.boneMassTitleWrap}>
                  <Text style={styles.boneMassTitle}>Masa Ósea</Text>
                  <Text style={styles.boneMassSubtitle}>Densidad y soporte óseo</Text>
                </View>
              </View>
              <View style={styles.boneMassValueInline}>
                <Text style={[styles.boneMassValue, !hasEval && { color: '#c8c3bb' }]}>
                  {hasEval ? masaOsea.toFixed(1) : '–'}
                </Text>
                {hasEval && <Text style={styles.boneMassUnit}>kg</Text>}
              </View>
            </View>

            <View style={styles.boneMassRangeContainer}>
              <Text style={styles.boneMassRangeLabel}>Rango</Text>
              <View style={styles.boneMassScaleArea}>
                <View style={styles.boneMassScaleTrack}>
                  <View style={styles.boneMassScaleSectionLight} />
                  <View style={styles.boneMassScaleSectionMid} />
                  <View style={styles.boneMassScaleSectionStrong} />
                  <View
                    style={[
                      styles.boneMassMarker,
                      { left: (boneMassMarkerLeft as any), borderTopColor: boneMassStatusColor },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.boneMassScaleLabels}>
                <Text style={styles.boneMassScaleText}>Frágil</Text>
                <Text style={styles.boneMassScaleText}>Promedio</Text>
                <Text style={[styles.boneMassScaleText, { color: boneMassStatusColor }]}>{boneMassStatus === 'Huesos fuertes' ? 'Fuerte' : boneMassStatus}</Text>
              </View>
            </View>

            <View style={styles.boneMassFooter}>
              <Text style={styles.boneMassFooterLabel}>Estado:</Text>
              <Text style={[styles.boneMassFooterValue, { color: boneMassStatusColor }]}>{boneMassStatus}</Text>
              <MaterialIcons name="info-outline" size={16} color="#c4b8aa" />
            </View>
          </View>

          {/* Metabolismo Basal */}
          <View style={styles.metabolismCard}>
            <View style={styles.metabolismHeaderLeft}>
              <View style={styles.metabolismIconBadge}>
                <Text style={styles.metabolismEmoji}>🔥</Text>
              </View>
              <View style={styles.metabolismTextWrap}>
                <Text style={styles.metabolismLabel}>Metabolismo Basal</Text>
                <Text style={styles.metabolismDesc}>Calorías en reposo</Text>
              </View>
            </View>
            <View style={styles.metabolismValueWrap}>
              <Text style={[styles.metabolismValue, !hasEval && { color: '#c8c3bb' }]}>
                {hasEval ? metabolismoBasal : '–'}
              </Text>
              {hasEval && <Text style={styles.metabolismUnit}>kcal</Text>}
            </View>

          </View>

          {/* Nota sobre actualización */}
          <View style={styles.bioNotice}>
            <MaterialIcons name="info" size={18} color="#0ea5e9" />
            <Text style={styles.bioNoticeText}>
              Estos datos son actualizados por tu nutricionista durante la consulta
            </Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#ffffff' },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  
  pageHeader: { marginBottom: 26, marginTop: 10 },
  pageHeaderLabel: { fontSize: 30, fontWeight: '900', color: '#0f2742', letterSpacing: -0.7 },
  pageHeaderSubtitle: { fontSize: 15, color: '#8f8376', marginTop: 4, fontWeight: '500' },
  
  section: { marginBottom: 28 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#e7d9c8', padding: 16, marginBottom: 20, shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.16, shadowRadius: 8, elevation: 3 },
  subsectionTitle: { fontSize: 16, fontWeight: '800', color: '#0f2742', marginBottom: 14, letterSpacing: -0.25 },
  
  // Health Info
  healthRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingVertical: 16, paddingHorizontal: 14, backgroundColor: '#f7f3ee', borderRadius: 14, borderWidth: 1, borderColor: '#f1ebe3' },
  healthIcon: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#f3eee8', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  healthEmoji: { fontSize: 22 },
  healthContent: { flex: 1 },
  healthLabel: { fontSize: 11, color: '#b2aaa1', fontWeight: '800', marginBottom: 4, letterSpacing: 0.7, textTransform: 'uppercase' },
  healthValue: { fontSize: 15, color: '#0f2742', fontWeight: '800' },
  
  // Food Categories
  categoryContainer: { marginBottom: 12, borderRadius: 16, backgroundColor: '#fbf8f4', overflow: 'hidden', borderWidth: 1, borderColor: '#eee4d8' },
  categoryHeaderButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, paddingHorizontal: 14, backgroundColor: '#f7f3ee', borderTopLeftRadius: 16, borderTopRightRadius: 16, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  categoryHeaderButtonExpanded: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  categoryLeftContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  categoryEmoji: { fontSize: 20, marginRight: 12 },
  categoryTitle: { fontSize: 15, fontWeight: '800', color: '#111827' },
  categoryRightContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryCount: { minWidth: 26, alignItems: 'center' },
  categoryCountText: { color: '#8e857b', fontSize: 15, fontWeight: '800' },
  chipContainer: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 8, backgroundColor: '#fbf8f4', borderTopWidth: 1, borderTopColor: '#f0e7dc' },
  foodChip: { backgroundColor: '#ffffff', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#eadfce' },
  chipText: { fontSize: 12, color: '#6d6258', fontWeight: '600' },
  addFoodButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },

  // Modal (Add custom food)
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 17, 21, 0.35)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#efe6da', padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#0f2742' },
  modalSubtitle: { fontSize: 13, color: '#7c7268', marginTop: 6, fontWeight: '600' },
  modalSubtitleStrong: { color: '#111827', fontWeight: '900' },
  modalInput: { marginTop: 12, borderWidth: 1, borderColor: '#eadfce', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827', backgroundColor: '#fbf8f4', fontWeight: '700' },
  modalSuggestions: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f0e7dc' },
  modalSuggestionsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalSuggestionsTitle: { fontSize: 12, color: '#6d6258', fontWeight: '900', letterSpacing: 0.4, textTransform: 'uppercase' },
  modalSuggestionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  modalSuggestionChip: { backgroundColor: '#ffffff', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#eadfce' },
  modalSuggestionChipText: { fontSize: 12, color: '#374151', fontWeight: '700' },
  modalSuggestionsEmpty: { color: '#6b7280', fontSize: 12, fontWeight: '600' },
  modalError: { marginTop: 10, color: '#ef4444', fontWeight: '700', fontSize: 12 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 },
  modalBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', minWidth: 100 },
  modalBtnGhost: { backgroundColor: '#f7f3ee', borderWidth: 1, borderColor: '#efe6da' },
  modalBtnGhostText: { color: '#6d6258', fontWeight: '900' },
  modalBtnPrimary: { backgroundColor: '#111827' },
  modalBtnPrimaryText: { color: '#ffffff', fontWeight: '900' },
  
  // Bio Data
  bioHeaderRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  bioDataCard: { flex: 1, backgroundColor: '#ffffff', paddingVertical: 20, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: '#e7d9c8', alignItems: 'center', shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6, elevation: 2 },
  bioIconSmall: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#f7f3ee', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  bioIconText: { fontSize: 18 },
  bioLabel: { fontSize: 11, color: '#b2aaa1', fontWeight: '800', marginBottom: 6, letterSpacing: 0.7, textTransform: 'uppercase' },
  bioValueLarge: { fontSize: 20, fontWeight: '900', color: '#0f2742' },
  
  // IMC Section
  imcSectionContainer: { marginBottom: 24 },
  imcGaugeWrapper: { alignItems: 'center' },
  imcPendingCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: '#f7f3ee',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e7d9c8',
    gap: 10,
    width: '100%',
  },
  imcPendingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#c8c3bb',
    marginTop: 4,
  },
  imcPendingText: {
    fontSize: 12,
    color: '#c8c3bb',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 18,
  },
  
  // Rings Container
  metricsRingsContainer: { flexDirection: 'row', gap: 16, marginBottom: 24, backgroundColor: '#f7f3ee', padding: 16, borderRadius: 18, borderWidth: 1, borderColor: '#e7d9c8', shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6, elevation: 2 },
  ringCardCircular: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f7f3ee', paddingVertical: 24, paddingHorizontal: 14, borderRadius: 14, borderWidth: 0 },
  ringSvgWrapper: { marginBottom: 12 },
  ringTitle: { fontSize: 14, fontWeight: '800', color: '#5f564d', marginBottom: 16, textAlign: 'center', letterSpacing: -0.2 },
  ringLabelCircular: { height: 0, opacity: 0 },
  ringUnitCircular: { height: 0, opacity: 0 },
  
  // Bio Metrics Grid
  bioMetricsGridRow: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  bioMetricProgressCard: { flex: 1, backgroundColor: '#ffffff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e6dfd3', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3, elevation: 2 },
  bioMetricProgressCardFull: { width: '100%', backgroundColor: '#ffffff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e6dfd3', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3, elevation: 2, marginBottom: 20 },
  bioMetricProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  bioMetricLabelWrapper: { flex: 1, marginRight: 10 },
  bioMetricProgressLabel: { fontSize: 12, color: '#7c7268', fontWeight: '700', letterSpacing: 0.3, marginBottom: 2 },
  bioMetricProgressDesc: { fontSize: 11, color: '#a8a29e', fontWeight: '500' },
  bioMetricProgressValue: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  progressBarContainer: { height: 8, backgroundColor: '#d9d0c7', borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  progressBar: { height: '100%', borderRadius: 4 },
  bioMetricProgressSubtext: { fontSize: 11, color: '#10b981', fontWeight: '700', letterSpacing: 0.3 },
  
  // Muscle Card Styles
  muscleCardFull: { width: '100%', backgroundColor: '#f7f3ee', padding: 16, borderRadius: 18, borderWidth: 1, borderColor: '#e7d9c8', shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.14, shadowRadius: 8, elevation: 3, marginBottom: 16 },
  muscleCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16, justifyContent: 'space-between' },
  muscleCardHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
  muscleCardIconWrapper: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#f7f3ee', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  muscleCardIcon: { fontSize: 32 },
  muscleCardTitleWrapper: { flex: 1, marginHorizontal: 2 },
  muscleCardTitle: { fontSize: 15, fontWeight: '800', color: '#0f2742', marginBottom: 2 },
  muscleCardSubtitle: { fontSize: 12, color: '#a79f96', fontWeight: '500' },
  muscleCardValueInline: { flexDirection: 'row', alignItems: 'flex-end', minWidth: 92, justifyContent: 'flex-end' },
  muscleCardValue: { fontSize: 38, lineHeight: 40, fontWeight: '900', color: '#0f2742' },
  muscleCardUnit: { fontSize: 16, fontWeight: '700', color: '#7f7368', marginLeft: 4, marginBottom: 4 },
  muscleCardRangeContainer: { marginBottom: 14 },
  muscleCardRangeLabel: { fontSize: 11, color: '#b2aaa1', fontWeight: '800', letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' },
  muscleCardRangeValues: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  muscleCardRangeBar: { flex: 1, flexDirection: 'row', gap: 4, height: 12 },
  muscleCardSegment: { flex: 1, backgroundColor: '#d9d0c7', borderRadius: 999, overflow: 'hidden' },
  muscleCardSegmentFill: { height: '100%', borderRadius: 999 },
  muscleCardRangeMin: { fontSize: 12, color: '#7f7368', fontWeight: '700', minWidth: 32, textAlign: 'center' },
  muscleCardRangeMax: { fontSize: 12, color: '#7f7368', fontWeight: '700', minWidth: 32, textAlign: 'center' },
  muscleCardStatus: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muscleCardStatusLabel: { fontSize: 15, fontWeight: '700', color: '#7f7368' },
  muscleCardStatusText: { fontSize: 15, color: '#10b981', fontWeight: '800' },
  
  // Metabolism Card
  metabolismCard: { backgroundColor: '#f7f3ee', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: '#e7d9c8', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.14, shadowRadius: 8, elevation: 3 },
  metabolismHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
  metabolismIconBadge: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#fff2ea', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  metabolismEmoji: { fontSize: 28 },
  metabolismTextWrap: { flex: 1 },
  metabolismLabel: { fontSize: 15, fontWeight: '800', color: '#0f2742', marginBottom: 1 },
  metabolismDesc: { fontSize: 12, color: '#a79f96', fontWeight: '500' },
  metabolismValueWrap: { flexDirection: 'row', alignItems: 'flex-end', minWidth: 92, justifyContent: 'flex-end', flexShrink: 1 },
  metabolismValue: { fontSize: 26, lineHeight: 28, fontWeight: '900', color: '#ef4444' },
  metabolismUnit: { fontSize: 13, fontWeight: '700', color: '#ef4444', marginLeft: 2, marginBottom: 2 },
  
  // Bio Notice
  bioNotice: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#eef7ff', paddingVertical: 14, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: '#cfe3fb' },
  bioNoticeText: { fontSize: 12, color: '#4b84b8', fontWeight: '600', flex: 1, lineHeight: 18 },
  
  // Loading & Error
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  errorIcon: { marginBottom: 16 },
  errorText: { fontSize: 16, color: '#1f2937', textAlign: 'center', marginBottom: 20, fontWeight: '600' },
  retryButton: { backgroundColor: '#ef4444', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  retryButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  // Visceral Fat Card Styles
  visceralFatCardHorizontal: { width: '100%', backgroundColor: '#f7f3ee', paddingVertical: 16, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: '#e7d9c8', shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.14, shadowRadius: 8, elevation: 3, marginBottom: 16 },
  visceralFatHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  visceralFatHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
  visceralFatTitleWrap: { flex: 1, marginLeft: 2 },
  visceralFatTitle: { fontSize: 15, fontWeight: '800', color: '#0f2742', marginBottom: 2 },
  visceralFatSubtitle: { fontSize: 12, color: '#a79f96', fontWeight: '500', marginTop: 3 },
  visceralFatIconBadge: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#fff2ea', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  visceralFatValueLarge: { fontSize: 38, lineHeight: 40, fontWeight: '900', color: '#0f2742', minWidth: 58, textAlign: 'right' },
  visceralFatRangeContainer: { marginBottom: 14 },
  visceralFatRangeLabel: { fontSize: 11, color: '#b2aaa1', fontWeight: '800', letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' },
  visceralFatScaleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  visceralFatScaleMin: { fontSize: 12, fontWeight: '700', color: '#7f7368', minWidth: 20, textAlign: 'center' },
  visceralFatScaleTrack: { flex: 1, height: 14, borderRadius: 999, overflow: 'visible', flexDirection: 'row', gap: 3, position: 'relative' },
  visceralFatScaleSegment: { flex: 1, borderRadius: 4, height: '100%' },
  visceralFatMarker: { position: 'absolute', top: -3, width: 4, height: 20, borderRadius: 999, backgroundColor: '#111827' },
  visceralFatScaleMax: { fontSize: 12, fontWeight: '700', color: '#7f7368', minWidth: 32, textAlign: 'center' },
  visceralFatFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 6 },
  visceralFatFooterLabel: { fontSize: 15, fontWeight: '700', color: '#7f7368' },
  visceralFatFooterValue: { fontSize: 15, fontWeight: '800' },
  
  // Bone Mass Card Styles
  boneMassCardHorizontal: { width: '100%', backgroundColor: '#f7f3ee', paddingVertical: 16, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: '#e7d9c8', shadowColor: '#b9a48a', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.14, shadowRadius: 8, elevation: 3, marginBottom: 16 },
  boneMassHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  boneMassHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
  boneMassTitleWrap: { flex: 1, marginLeft: 2 },
  boneMassTitle: { fontSize: 15, fontWeight: '800', color: '#0f2742', marginBottom: 2 },
  boneMassSubtitle: { fontSize: 12, color: '#a79f96', fontWeight: '500', marginTop: 3 },
  boneMassIconBadge: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#f3eee8', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  boneMassValueInline: { flexDirection: 'row', alignItems: 'flex-end', minWidth: 92, justifyContent: 'flex-end' },
  boneMassValue: { fontSize: 38, lineHeight: 40, fontWeight: '900', color: '#0f2742' },
  boneMassUnit: { fontSize: 16, fontWeight: '700', color: '#7f7368', marginLeft: 4, marginBottom: 4 },
  boneMassRangeContainer: { marginBottom: 14 },
  boneMassRangeLabel: { fontSize: 11, color: '#b2aaa1', fontWeight: '800', letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' },
  boneMassScaleArea: { marginTop: 0 },
  boneMassScaleTrack: { height: 14, borderRadius: 999, overflow: 'hidden', position: 'relative', flexDirection: 'row', backgroundColor: '#e9e4dc' },
  boneMassScaleSectionLight: { flex: 1, backgroundColor: '#ebe5da', borderRightWidth: 2, borderRightColor: '#ffffff' },
  boneMassScaleSectionMid: { flex: 1, backgroundColor: '#ded2bf', borderRightWidth: 2, borderRightColor: '#ffffff' },
  boneMassScaleSectionStrong: { flex: 1, backgroundColor: '#b99767' },
  boneMassMarker: { position: 'absolute', top: -8, width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#111827' },
  boneMassScaleLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  boneMassScaleText: { fontSize: 12, fontWeight: '700', color: '#6b5d4b' },
  boneMassFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 6 },
  boneMassFooterLabel: { fontSize: 15, fontWeight: '700', color: '#7f7368' },
  boneMassFooterValue: { fontSize: 15, fontWeight: '800' },
});
