import { test, expect } from '../../fixtures';
import { apiPath } from '../../helpers/api-paths';
import { UserDto, Pagination, ProblemDetails } from '../../types';

test.describe('👤 Users - Tenants & Roles', () => {

  test('POST /api/users/{id}/tenant → 401 sin autenticación', async ({ anonApi }) => {
    const fakeId = crypto.randomUUID();
    const tenantData = {
      tenant: {
        id: crypto.randomUUID(),
        name: 'Test Tenant'
      }
    };

    const res = await anonApi.post(apiPath(`/api/users/${fakeId}/tenant`)), { data: tenantData });
    expect(res.status()).toBe(401);
  });

  test('POST /api/users/{id}/tenant → 204 agrega tenant a usuario', async ({ api }) => {
    // Obtener un user existente
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip();
      return;
    }

    const user = pagination.data[0];
    const tenantId = crypto.randomUUID();

    const tenantData = {
      tenant: {
        id: tenantId,
        name: `Test Tenant ${Date.now(}`
      }
    };

    const res = await api.post(apiPath(`/api/users/${user.id}/tenant`)), { data: tenantData });
    expect(res.status()).toBe(204);

    // Verificar que el tenant fue agregado
    const getRes = await api.get(apiPath(`/api/users/${user.id}`));
    const updated: UserDto = await getRes.json();

    const addedTenant = updated.tenants.find(t => t.id === tenantId);
    expect(addedTenant).toBeDefined();
    expect(addedTenant?.name).toBe(tenantData.tenant.name);
  });

  test('POST /api/users/{id}/tenant → 400 Problem Details cuando user no existe', async ({ api }) => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const tenantData = {
      tenant: {
        id: crypto.randomUUID(),
        name: 'Test Tenant'
      }
    };

    const res = await api.post(apiPath(`/api/users/${fakeId}/tenant`)), { data: tenantData });
    expect(res.status()).toBe(400);

    const problemDetails: ProblemDetails = await res.json();
    expect(problemDetails.status).toBe(400);
    expect(problemDetails.type).toBeDefined();
    expect(problemDetails.title).toBeDefined();
    expect(problemDetails.detail).toBeDefined();
    expect(problemDetails.extensions?.layer).toBe('Application');
    expect(problemDetails.extensions?.error_code).toBeDefined();
  });

  test('DELETE /api/users/{id}/tenant/{tenantId} → 401 sin autenticación', async ({ anonApi }) => {
    const userId = crypto.randomUUID();
    const tenantId = crypto.randomUUID();

    const res = await anonApi.delete(apiPath(`/api/users/${userId}/tenant/${tenantId}`));
    expect(res.status()).toBe(401);
  });

  test('DELETE /api/users/{id}/tenant/{tenantId} → 204 remueve tenant de usuario', async ({ api }) => {
    // Obtener un user con tenants
    const listRes = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await listRes.json();

    const userWithTenants = pagination.data.find(u => u.tenants.length > 0);

    if (!userWithTenants) {
      console.log('⚠️ No hay users con tenants para probar eliminación');
      test.skip();
      return;
    }

    const tenantToRemove = userWithTenants.tenants[0];

    const res = await api.delete(apiPath(`/api/users/${userWithTenants.id}/tenant/${tenantToRemove.id}`));
    expect(res.status()).toBe(204);

    // Verificar que el tenant fue removido
    const getRes = await api.get(apiPath(`/api/users/${userWithTenants.id}`));
    const updated: UserDto = await getRes.json();

    const removedTenant = updated.tenants.find(t => t.id === tenantToRemove.id);
    expect(removedTenant).toBeUndefined();
  });

  test('POST /api/users/{id}/role → 401 sin autenticación', async ({ anonApi }) => {
    const fakeId = crypto.randomUUID();
    const roleData = {
      role: 'TestRole'
    };

    const res = await anonApi.post(apiPath(`/api/users/${fakeId}/role`)), { data: roleData });
    expect(res.status()).toBe(401);
  });

  test('POST /api/users/{id}/role → 204 agrega rol a usuario', async ({ api }) => {
    // Obtener un user existente
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip();
      return;
    }

    const user = pagination.data[0];
    const newRole = `TestRole_${Date.now(}`;

    const roleData = {
      role: newRole
    };

    const res = await api.post(apiPath(`/api/users/${user.id}/role`)), { data: roleData });
    expect(res.status()).toBe(204);

    // Verificar que el rol fue agregado
    const getRes = await api.get(apiPath(`/api/users/${user.id}`));
    const updated: UserDto = await getRes.json();

    expect(updated.roles).toContain(newRole);
  });

  test('POST /api/users/{id}/role → 400 Problem Details cuando user no existe', async ({ api }) => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const roleData = {
      role: 'TestRole'
    };

    const res = await api.post(apiPath(`/api/users/${fakeId}/role`)), { data: roleData });
    expect(res.status()).toBe(400);

    const problemDetails: ProblemDetails = await res.json();
    expect(problemDetails.status).toBe(400);
    expect(problemDetails.type).toBeDefined();
    expect(problemDetails.title).toBeDefined();
    expect(problemDetails.detail).toBeDefined();
    expect(problemDetails.extensions?.layer).toBe('Application');
    expect(problemDetails.extensions?.error_code).toBeDefined();
  });

  test('DELETE /api/users/{id}/role/{role} → 401 sin autenticación', async ({ anonApi }) => {
    const userId = crypto.randomUUID();
    const role = 'TestRole';

    const res = await anonApi.delete(apiPath(`/api/users/${userId}/role/${role}`));
    expect(res.status()).toBe(401);
  });

  test('DELETE /api/users/{id}/role/{role} → 204 remueve rol de usuario', async ({ api }) => {
    // Obtener un user con roles
    const listRes = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await listRes.json();

    const userWithRoles = pagination.data.find(u => u.roles.length > 0);

    if (!userWithRoles) {
      console.log('⚠️ No hay users con roles para probar eliminación');
      test.skip();
      return;
    }

    const roleToRemove = userWithRoles.roles[0];

    const res = await api.delete(apiPath(`/api/users/${userWithRoles.id}/role/${roleToRemove}`));
    expect(res.status()).toBe(204);

    // Verificar que el rol fue removido
    const getRes = await api.get(apiPath(`/api/users/${userWithRoles.id}`));
    const updated: UserDto = await getRes.json();

    expect(updated.roles).not.toContain(roleToRemove);
  });

  test('usuario puede tener múltiples tenants', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await res.json();

    // Buscar users con múltiples tenants
    const usersWithMultipleTenants = pagination.data.filter(u => u.tenants.length > 1);

    if (usersWithMultipleTenants.length > 0) {
      console.log(`✓ ${usersWithMultipleTenants.length} users con múltiples tenants encontrados`);

      for (const user of usersWithMultipleTenants) {
        // Validar que cada tenant sea único
        const tenantIds = user.tenants.map(t => t.id);
        const uniqueTenantIds = new Set(tenantIds);
        expect(uniqueTenantIds.size).toBe(tenantIds.length);
      }
    }
  });

  test('usuario puede tener múltiples roles', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await res.json();

    // Buscar users con múltiples roles
    const usersWithMultipleRoles = pagination.data.filter(u => u.roles.length > 1);

    if (usersWithMultipleRoles.length > 0) {
      console.log(`✓ ${usersWithMultipleRoles.length} users con múltiples roles encontrados`);

      for (const user of usersWithMultipleRoles) {
        // Validar que cada rol sea único
        const uniqueRoles = new Set(user.roles);
        expect(uniqueRoles.size).toBe(user.roles.length);
      }
    }
  });

  test('PATCH /api/users/{id}/picture → 204 actualiza foto de usuario', async ({ api }) => {
    // Obtener un user existente
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip();
      return;
    }

    const user = pagination.data[0];
    const pictureId = crypto.randomUUID();

    const pictureData = {
      picture: {
        id: pictureId,
        name: 'profile.jpg',
        target: 'https://example.com/profile.jpg'
      }
    };

    const res = await api.patch(apiPath(`/api/users/${user.id}/picture`)), { data: pictureData });
    expect(res.status()).toBe(204);

    // Verificar actualización
    const getRes = await api.get(apiPath(`/api/users/${user.id}`));
    const updated: UserDto = await getRes.json();

    expect(updated.picture).toBeDefined();
    expect(updated.picture?.id).toBe(pictureId);
    expect(updated.picture?.name).toBe(pictureData.picture.name);
    expect(updated.picture?.target).toBe(pictureData.picture.target);
  });
});
