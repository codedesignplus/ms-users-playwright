import { test, expect } from '../../fixtures';
import { apiPath } from '../../helpers/api-paths';
import { Pagination, UserDto } from '../../types';

test.describe('💨 Smoke Tests - Users Service', () => {

  test('health check: endpoint de users responde con autenticación @smoke', async ({ api }) => {
    const start = Date.now();
    const res = await api.get(apiPath('/api/users'));
    const duration = Date.now() - start;

    expect(res.status()).toBe(200);
    expect(duration).toBeLessThan(5000);

    const pagination: Pagination<UserDto> = await res.json();
    expect(pagination.items).toBeDefined();
    expect(Array.isArray(pagination.items)).toBe(true);

    console.log(`✓ Users respondió en ${duration}ms con ${pagination.totalItems} users`);
  });

  test('health check: endpoint requiere autenticación @smoke', async ({ anonApi }) => {
    const res = await anonApi.get(apiPath('/api/users'));
    expect(res.status()).toBe(401);
    console.log('✓ Autenticación requerida correctamente');
  });

  test('health check: users tienen campos requeridos @smoke', async ({ api }) => {
    const res = await api.get(apiPath('/api/users?skip=0&limit=10'));
    const pagination: Pagination<UserDto> = await res.json();

    expect(pagination.items.length).toBeGreaterThanOrEqual(0);

    for (const user of pagination.items) {
      expect(user.id).toBeTruthy();
      expect(user.firstName).toBeTruthy();
      expect(user.lastName).toBeTruthy();
      expect(user.email).toBeTruthy();
      expect(user.phone).toBeTruthy();
      expect(typeof user.isActive).toBe('boolean');
    }

    console.log(`✓ ${pagination.items.length} users con campos requeridos válidos`);
  });

  test('health check: endpoint 404 retorna correctamente @smoke', async ({ api }) => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const res = await api.get(apiPath(`/api/users/${fakeId}`));
    expect(res.status()).toBe(404);
    console.log('✓ Manejo de 404 correcto');
  });
});
