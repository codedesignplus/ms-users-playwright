/**
 * settings-cache.ts
 * Lee el token de autenticación desde el archivo .settings-cache.json
 */
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

interface SettingsCache {
  accessToken?: string;
  expiresAt?: string;
}

/**
 * Lee el cache de settings desde .settings-cache.json
 */
export function readSettingsCache(): SettingsCache | null {
  const cachePath = join(process.cwd(), '.settings-cache.json');

  if (!existsSync(cachePath)) {
    return null;
  }

  try {
    const content = readFileSync(cachePath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/**
 * Verifica si el token ha expirado
 */
export function isTokenExpired(cache: SettingsCache | null): boolean {
  if (!cache?.expiresAt) {
    return true;
  }

  const expirationDate = new Date(cache.expiresAt);
  const now = new Date();

  // Consideramos expirado si faltan menos de 5 minutos
  const fiveMinutes = 5 * 60 * 1000;
  return (expirationDate.getTime() - now.getTime()) < fiveMinutes;
}
