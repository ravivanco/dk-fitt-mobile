import { Redirect, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { resolverRutaInicial } from '@/navigation/ruta-inicial';

// Pantalla raíz: decide a dónde ir (login, formularios, mi plan o home)
// y redirige cuando la navegación ya está lista.
export default function Index() {
  const [ruta, setRuta] = useState<Href | null>(null);

  useEffect(() => {
    let activo = true;
    void resolverRutaInicial().then((destino) => {
      if (activo) setRuta(destino);
    });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (ruta) void SplashScreen.hideAsync();
  }, [ruta]);

  if (!ruta) return null;
  return <Redirect href={ruta} />;
}
