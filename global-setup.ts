/**
 * global-setup.ts
 * Se ejecuta ANTES de todos los tests.
 * Obtiene el token de autenticación y lo guarda en .settings-cache.json
 */
import { request } from '@playwright/test';
import * as fs   from 'fs';
import * as path from 'path';
import { join } from 'path';
import { readSettingsCache, isTokenExpired } from './src/helpers/settings-cache';

/**
 * Carga un archivo .env manualmente en process.env.
 * Necesario porque la carga automática de .env se añadió en Playwright 1.45;
 * este proyecto usa ^1.44, así que lo hacemos nosotros.
 * Solo asigna variables que aún no existen en el entorno (respeta variables de CI).
 */
function loadEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}


// Carga .env antes de cualquier llamada a getConfig() o process.env.*
const root = path.resolve(__dirname);
loadEnvFile(path.join(root, '.env'));

async function globalSetup() {
  console.log('🔧 [Global Setup] Iniciando configuración global...');

  // Leer configuración del ambiente
  const tokenUrl = process.env.TOKEN_URL;
  const clientSecret = process.env.CLIENT_SECRET;
  const testUser = process.env.TEST_USER;
  const testPassword = process.env.TEST_PASSWORD;

  // Si no hay configuración de auth, skip
  if (!tokenUrl || !clientSecret || !testUser || !testPassword) {
    console.log('⚠️  [Global Setup] No se configuró autenticación. Ejecutando sin token.');
    return;
  }

  // Verificar si ya tenemos un token válido en cache
  const cache = readSettingsCache();
  if (cache && !isTokenExpired(cache)) {
    console.log('✅ [Global Setup] Token existente aún válido. Reutilizando...');
    return;
  }

  console.log('🔑 [Global Setup] Obteniendo nuevo token de autenticación...');

  // Crear contexto de request
  const ctx = await request.newContext({
    ignoreHTTPSErrors: true,
  });

  try {
    // Obtener token de Azure AD (o tu provider de auth)
    const response = await ctx.post(tokenUrl, {
      form: {
        grant_type: 'password',
        client_id: '20253881-7d19-488c-bd70-4a7cb3ebe29a',
        client_secret: clientSecret,
        username: testUser,
        password: testPassword,
        scope: 'openid profile email',
      },
    });

    if (!response.ok()) {
      throw new Error(`Error obteniendo token: ${response.status()} ${await response.text()}`);
    }

    const data = await response.json();
    const accessToken = data.access_token;
    const expiresIn = data.expires_in || 3600; // segundos

    if (!accessToken) {
      throw new Error('No se recibió access_token en la respuesta');
    }

    // Calcular fecha de expiración
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    // Guardar en cache
    const cachePath = join(process.cwd(), '.settings-cache.json');
    fs.writeFileSync(
      cachePath,
      JSON.stringify({ accessToken, expiresAt }, null, 2),
      'utf-8'
    );

    console.log('✅ [Global Setup] Token obtenido y guardado exitosamente');
    console.log(`   Expira: ${expiresAt}`);
  } catch (error) {
    console.error('❌ [Global Setup] Error obteniendo token:', error);
    throw error;
  } finally {
    await ctx.dispose();
  }
}

export default globalSetup;
