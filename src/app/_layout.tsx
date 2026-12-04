import { OnboardingProvider } from '../context/onboarding-context';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthSessionGuard } from '@/components/auth-session-guard';

SplashScreen.preventAutoHideAsync();

// En producción no se escribe nada en logcat: varios logs llevan datos personales o clínicos (T-9).
if (!__DEV__) {
	const silent = () => {};
	console.log = silent;
	console.info = silent;
	console.warn = silent;
	console.error = silent;
	console.debug = silent;
}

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
			{/* La app solo tiene tema claro: iconos oscuros en la barra de estado también con el sistema en modo oscuro. */}
			<StatusBar style="dark" />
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
