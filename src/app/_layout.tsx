import { OnboardingProvider } from '../context/onboarding-context';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { AuthSessionGuard } from '@/components/auth-session-guard';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const pathname = usePathname();
	useEffect(() => {
		// Si la app abre directo en otra ruta (enlace profundo), index no se
		// monta y el splash nunca se ocultaría: lo ocultamos aquí.
		if (pathname !== '/') void SplashScreen.hideAsync();
	}, [pathname]);

	// La primera pantalla la decide `app/index.tsx` con <Redirect>, cuando la
	// navegación ya está montada (evita "navigate before mounting" y parpadeos).
	return (
		<OnboardingProvider>
			<AuthSessionGuard>
				<Stack screenOptions={{ headerShown: false }}>
					<Stack.Screen name="index" />
					<Stack.Screen name="auth/login" />
					<Stack.Screen name="auth/register" />
					<Stack.Screen name="home" />
					<Stack.Screen name="mi-plan" />
					<Stack.Screen name="control-calorico" />
					<Stack.Screen name="menus" />
					<Stack.Screen name="ejercicios/index" />
					<Stack.Screen name="ejercicios/[deporte]" />
					<Stack.Screen name="progreso" />
					<Stack.Screen name="perfil" />
					<Stack.Screen name="perfil-editar" />
					<Stack.Screen name="biom-editar" />
					<Stack.Screen name="datos-medicos" />
					<Stack.Screen name="formularios/form01" />
					<Stack.Screen name="formularios/form02" />
					<Stack.Screen name="formularios/form03" />
					<Stack.Screen name="formularios/form04" />
					<Stack.Screen name="formularios/form05" />
					<Stack.Screen name="formularios/form06" />
					<Stack.Screen name="formularios/form07" />
					<Stack.Screen name="onboarding/loading" />
				</Stack>
			</AuthSessionGuard>
		</OnboardingProvider>
	);
}
