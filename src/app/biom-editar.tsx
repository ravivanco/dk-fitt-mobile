import React, { useEffect, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormBackgroundDecor } from '@/components/forms/components/form-background-decor';
import { KeyboardAwareScrollView } from '@/components/keyboard-aware-scroll-view';
import { BackButton } from '@/components/navigation/back-button';
import { volver } from '@/navigation/volver';
import { apiClient } from '@/services/api.client';
import { saveDailyWeight } from '@/services/calorie.service';
import { authStore } from '@/store/auth.store';
import type { Href } from 'expo-router';

type Evaluacion = {
  fecha_evaluacion?: string;
  altura_cm?: string | number;
  porcentaje_grasa?: string | number;
  masa_muscular_kg?: string | number;
  imc?: string | number;
};

// La bioimpedancia la registra la nutricionista (POST /clinical-evaluations); el paciente solo la ve
// y puede registrar su peso (POST /weight-records).
function mostrar(value: string | number | undefined, unidad: string) {
  const n = Number(value);
  return value !== undefined && value !== null && value !== '' && Number.isFinite(n) ? `${n} ${unidad}`.trim() : '—';
}

export default function BiomEditarScreen() {
  const [peso, setPeso] = useState('');
  const [evaluacion, setEvaluacion] = useState<Evaluacion | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiClient.get('/clinical-evaluations/me/history');
        const lista = res.data?.data;
        if (active && Array.isArray(lista) && lista.length > 0) {
          setEvaluacion(lista[0]);
          return;
        }
      } catch {
        // Sin historial en el API: usamos la evaluación guardada en la sesión.
      }
      const user = await authStore.getUser();
      if (active) setEvaluacion((user?.evaluacion_clinica as Evaluacion | undefined) ?? null);
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    const valor = Number(peso.replace(',', '.'));
    // Mismas reglas que CreateWeightRecordDto del backend.
    if (!Number.isFinite(valor) || valor < 20 || valor > 499) {
      Alert.alert('Peso inválido', 'Ingresa un peso entre 20 y 499 kg.');
      return;
    }

    setLoading(true);
    try {
      await saveDailyWeight(valor);
      Alert.alert('Peso registrado', `Guardamos ${valor.toFixed(2)} kg.`);
      volver('/perfil' as Href);
    } catch (error) {
      Alert.alert('No se pudo guardar', error instanceof Error ? error.message : 'Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.wrapper}>
        <FormBackgroundDecor />

        <KeyboardAwareScrollView style={styles.scrollView}>
          {/* Header */}
          <View style={styles.header}>
            <BackButton fallbackHref={'/perfil' as Href} />
            <Text style={styles.headerTitle}>Bioimpedancia</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.content}>
            <Text style={styles.subtitle}>Registra tu peso y revisa tus medidas corporales.</Text>

            {/* Campo: Peso */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Peso de hoy (kg) *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 75.5"
                placeholderTextColor="#c4bfb6"
                value={peso}
                onChangeText={setPeso}
                keyboardType="decimal-pad"
                maxLength={6}
                editable={!loading}
              />
            </View>

            {/* Bioimpedancia de solo lectura */}
            <View style={styles.infoCard}>
              <MaterialCommunityIcons name="information" size={18} color="#f5a623" />
              <Text style={styles.infoText}>
                La registra tu nutricionista
                {evaluacion?.fecha_evaluacion ? ` (última: ${String(evaluacion.fecha_evaluacion).slice(0, 10)})` : ''}.
              </Text>
            </View>

            <View style={styles.imcCard}>
              <Text style={styles.imcLabel}>IMC</Text>
              <Text style={styles.imcValue}>{mostrar(evaluacion?.imc, '')}</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Altura</Text>
              <Text style={[styles.input, styles.readOnly]}>{mostrar(evaluacion?.altura_cm, 'cm')}</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Masa muscular</Text>
              <Text style={[styles.input, styles.readOnly]}>{mostrar(evaluacion?.masa_muscular_kg, 'kg')}</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Porcentaje de grasa corporal</Text>
              <Text style={[styles.input, styles.readOnly]}>{mostrar(evaluacion?.porcentaje_grasa, '%')}</Text>
            </View>

            {/* Botones de acción */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => volver('/perfil' as Href)}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton, loading && styles.buttonDisabled]}
                onPress={handleSave}
                disabled={loading}
              >
                <MaterialCommunityIcons name="check" size={18} color="#ffffff" />
                <Text style={styles.saveButtonText}>
                  {loading ? 'Guardando...' : 'Guardar peso'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.bottomSpacer} />
          </View>
        </KeyboardAwareScrollView>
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
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#efebe4',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f1115',
  },
  placeholder: {
    width: 32,
  },
  content: {
    paddingHorizontal: 18,
    paddingVertical: 24,
  },
  subtitle: {
    color: '#8e8579',
    fontSize: 15,
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: '#fffbf7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#8e8579',
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f1115',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#efebe4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0f1115',
  },
  imcCard: {
    backgroundColor: '#f8f6f1',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  imcLabel: {
    fontSize: 12,
    color: '#8e8579',
    marginBottom: 8,
  },
  imcValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#f5a623',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
  button: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cancelButton: {
    backgroundColor: '#f1ede6',
  },
  saveButton: {
    backgroundColor: '#f5a623',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f1115',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  readOnly: {
    backgroundColor: '#f8f6f1',
    color: '#5f564d',
  },
  bottomSpacer: {
    height: 40,
  },
});
