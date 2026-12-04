import React, { useState, useEffect } from 'react';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, Text, TouchableOpacity, View, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormBackgroundDecor } from '@/components/forms/components/form-background-decor';
import { KeyboardAwareScrollView } from '@/components/keyboard-aware-scroll-view';
import { BackButton } from '@/components/navigation/back-button';
import { authStore } from '@/store/auth.store';
import { volver } from '@/navigation/volver';
import type { Href } from 'expo-router';

export default function PerfilEditarScreen() {
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [edad, setEdad] = useState('');

  // Solo lectura: rest-api aún no tiene un endpoint para que el paciente edite nombre, apellido, edad o foto (T-34).
  useEffect(() => {
    void authStore.getUser().then((userData) => {
      setNombres(userData?.nombres || '');
      setApellidos(userData?.apellidos || '');
      const { edad: edadUsuario, fecha_nacimiento } =
        (userData as { edad?: number | string; fecha_nacimiento?: string } | null) ?? {};
      if (edadUsuario != null) {
        setEdad(String(edadUsuario));
      } else if (fecha_nacimiento) {
        // Igual que perfil.tsx: la sesión no siempre trae la edad, sí la fecha de nacimiento.
        const [y, m, d] = fecha_nacimiento.split('T')[0].split('-').map(Number);
        const hoy = new Date();
        const cumplioEsteAno = hoy.getMonth() + 1 > m || (hoy.getMonth() + 1 === m && hoy.getDate() >= d);
        setEdad(String(hoy.getFullYear() - y - (cumplioEsteAno ? 0 : 1)));
      }
    });
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.wrapper}>
        <FormBackgroundDecor />

        <KeyboardAwareScrollView style={styles.scrollView}>
          {/* Header con botón back */}
          <View style={styles.header}>
            <BackButton fallbackHref={'/perfil' as Href} />
            <Text style={styles.headerTitle}>Mis datos personales</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.content}>
            <Text style={styles.subtitle}>Pronto podrás editar tus datos desde aquí.</Text>

            {/* Sección de Foto */}
            <View style={styles.photoSection}>
              <View style={styles.photoContainer}>
                <View style={styles.photoPlaceholder}>
                  <MaterialIcons name="person" size={48} color="#f5a623" />
                </View>
              </View>
              <Text style={styles.photoHint}>Foto de perfil: próximamente</Text>
            </View>

            {/* Campo: Nombres */}
            <View style={styles.inputGroup}>
              <View style={styles.labelWithIcon}>
                <MaterialIcons name="person" size={18} color="#f5a623" />
                <Text style={styles.label}>Nombres</Text>
              </View>
              <TextInput
                style={[styles.input, styles.readOnly]}
                placeholder="—"
                placeholderTextColor="#c4bfb6"
                value={nombres}
                editable={false}
              />
            </View>

            {/* Campo: Apellidos */}
            <View style={styles.inputGroup}>
              <View style={styles.labelWithIcon}>
                <MaterialIcons name="badge" size={18} color="#f5a623" />
                <Text style={styles.label}>Apellidos</Text>
              </View>
              <TextInput
                style={[styles.input, styles.readOnly]}
                placeholder="—"
                placeholderTextColor="#c4bfb6"
                value={apellidos}
                editable={false}
              />
            </View>

            {/* Campo: Edad */}
            <View style={styles.inputGroup}>
              <View style={styles.labelWithIcon}>
                <MaterialIcons name="cake" size={18} color="#f5a623" />
                <Text style={styles.label}>Edad</Text>
              </View>
              <TextInput
                style={[styles.input, styles.readOnly]}
                placeholder="—"
                placeholderTextColor="#c4bfb6"
                value={edad}
                keyboardType="number-pad"
                editable={false}
              />
            </View>

            {/* Botones de acción */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => volver('/perfil' as Href)}
              >
                <MaterialIcons name="close" size={20} color="#0f1115" />
                <Text style={styles.cancelButtonText}>Volver</Text>
              </TouchableOpacity>

              <View
                style={[styles.button, styles.saveButton, styles.buttonDisabled]}
                accessibilityState={{ disabled: true }}
              >
                <MaterialIcons name="schedule" size={20} color="#ffffff" />
                <Text style={styles.saveButtonText}>Próximamente</Text>
              </View>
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
    marginBottom: 24,
  },
  photoSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  photoContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  photoImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#f5a623',
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f8f6f1',
    borderWidth: 2,
    borderColor: '#f5a623',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editPhotoIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5a623',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  photoHint: {
    fontSize: 12,
    color: '#7c7268',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 20,
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f1115',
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
  readOnly: {
    backgroundColor: '#f8f6f1',
    color: '#5f564d',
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
  bottomSpacer: {
    height: 40,
  },
});
