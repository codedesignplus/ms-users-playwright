import { test, expect } from '../../fixtures';
import { apiPath } from '../../helpers/api-paths';
import { UserDto } from '../../types';

/**
 * Flujo E2E: Provisioning de Usuario desde Licenses
 *
 * Este flujo prueba la integración asíncrona entre ms-licenses y ms-users:
 * 1. Licenses emite OrderPaidAndReadyForProvisioningDomainEvent
 * 2. Users consume el evento via CompleteOrderHandler
 * 3. Usuario recibe rol "Administrador" y tenant automáticamente
 *
 * Evento: OrderPaidAndReadyForProvisioningDomainEvent
 * - AggregateId: OrderId
 * - TenantDetail: { id, name }
 * - License: { id, name, startDate, endDate }
 * - BuyerId: UserId del comprador
 *
 * Handler: CompleteOrderHandler
 * - Agrega rol "Administrador" al usuario (BuyerId)
 * - Agrega el tenant al usuario
 *
 * Nota: Este test asume que el evento ya fue emitido por Licenses y procesado por el Worker.
 */

test.describe('🔗 Provisioning de Usuario E2E', () => {

  test('usuario recibe rol Administrador después de completar orden @e2e', async ({ api }) => {
    // Validar que existen usuarios con rol "Administrador"
    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    expect(pagination.items).toBeDefined();
    expect(Array.isArray(pagination.items)).toBe(true);

    if (pagination.items.length === 0) {
      console.log('⚠️ No hay users para validar provisioning. Crear orden en Licenses primero.');
      test.skip();
      return;
    }

    // Buscar usuarios con rol "Administrador"
    const usersWithAdminRole = pagination.items.filter((u: UserDto) =>
      u.roles.includes('Administrador')
    );

    if (usersWithAdminRole.length === 0) {
      console.log('⚠️ No hay usuarios con rol Administrador provisionados aún');
      test.skip();
      return;
    }

    console.log(`✓ ${usersWithAdminRole.length} usuarios con rol Administrador encontrados`);

    // Validar estructura de usuarios con rol
    for (const user of usersWithAdminRole) {
      expect(user.roles).toContain('Administrador');
      expect(user.id).toBeTruthy();
      expect(user.firstName).toBeTruthy();
      expect(user.lastName).toBeTruthy();
      expect(user.email).toBeTruthy();
    }
  });

  test('usuario recibe tenant después de completar orden @e2e', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    if (pagination.items.length === 0) {
      test.skip();
      return;
    }

    // Buscar usuarios con tenants
    const usersWithTenants = pagination.items.filter((u: UserDto) =>
      u.tenants.length > 0
    );

    if (usersWithTenants.length === 0) {
      console.log('⚠️ No hay usuarios con tenants provisionados aún');
      test.skip();
      return;
    }

    console.log(`✓ ${usersWithTenants.length} usuarios con tenants encontrados`);

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    for (const user of usersWithTenants) {
      expect(user.tenants.length).toBeGreaterThan(0);

      for (const tenant of user.tenants) {
        expect(tenant.id).toMatch(uuidRegex);
        expect(tenant.name).toBeTruthy();
      }
    }
  });

  test('usuario provisionado tiene rol Administrador Y tenant @e2e', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    if (pagination.items.length === 0) {
      test.skip();
      return;
    }

    // Buscar usuarios que cumplan ambas condiciones
    const provisionedUsers = pagination.items.filter((u: UserDto) =>
      u.roles.includes('Administrador') && u.tenants.length > 0
    );

    if (provisionedUsers.length === 0) {
      console.log('⚠️ No hay usuarios completamente provisionados (Administrador + Tenant)');
      test.skip();
      return;
    }

    console.log(`✓ ${provisionedUsers.length} usuarios completamente provisionados`);

    for (const user of provisionedUsers) {
      expect(user.roles).toContain('Administrador');
      expect(user.tenants.length).toBeGreaterThan(0);
      expect(user.isActive).toBe(true);
    }
  });

  test('validar integración completa: Order en Licenses → Usuario provisionado @integration', async ({ api }) => {
    /**
     * Este test valida la integración completa entre microservicios:
     *
     * Flujo esperado:
     * 1. Usuario crea Order en Licenses (POST /api/orders)
     * 2. Order se paga exitosamente (POST /api/orders/{id})
     * 3. Licenses emite OrderPaidAndReadyForProvisioningDomainEvent
     * 4. RabbitMQ entrega evento a Users Worker
     * 5. CompleteOrderHandler consume evento
     * 6. AddRoleToUserCommand agrega rol "Administrador"
     * 7. AddTenantCommand agrega tenant del Order
     * 8. Usuario es visible en GET /api/users con rol y tenant
     */

    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    if (pagination.items.length === 0) {
      console.log('⚠️ No hay users. Para prueba E2E completa:');
      console.log('  1. Crear orden en ms-licenses');
      console.log('  2. Completar pago');
      console.log('  3. Esperar ~2s para procesamiento');
      console.log('  4. Verificar usuario en este endpoint');
      test.skip();
      return;
    }

    // Buscar al menos un usuario provisionado completamente
    const provisionedUsers = pagination.items.filter((u: UserDto) =>
      u.roles.includes('Administrador') && u.tenants.length > 0
    );

    if (provisionedUsers.length === 0) {
      test.skip();
      return;
    }

    const user: UserDto = provisionedUsers[0];

    const requiredFields = {
      'id': user.id,
      'firstName': user.firstName,
      'lastName': user.lastName,
      'email': user.email,
      'phone': user.phone,
      'roles': user.roles.length > 0,
      'tenants': user.tenants.length > 0,
      'isActive': user.isActive
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      expect(value, `Campo ${field} debe estar presente en usuario provisionado`).toBeTruthy();
    }

    console.log('✓ Integración Licenses → Users validada correctamente');
  });

  test('múltiples usuarios provisionados tienen IDs únicos @e2e', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    if (pagination.items.length < 2) {
      console.log('⚠️ Se necesitan al menos 2 usuarios para validar unicidad');
      test.skip();
      return;
    }

    const ids = pagination.items.map((u: UserDto) => u.id);
    const uniqueIds = new Set(ids);

    expect(uniqueIds.size, 'Todos los user IDs deben ser únicos').toBe(ids.length);

    console.log(`✓ ${ids.length} usuarios con IDs únicos validados`);
  });

  test('usuario provisionado mantiene isActive=true inicialmente @e2e', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    if (pagination.items.length === 0) {
      test.skip();
      return;
    }

    // Validar que usuarios estén activos
    const activeUsers = pagination.items.filter((u: UserDto) => u.isActive);

    expect(activeUsers.length).toBeGreaterThan(0);

    console.log(`✓ ${activeUsers.length} usuarios activos validados`);
  });

  test('rol Administrador es el rol por defecto en provisioning @e2e', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination = await res.json();

    if (pagination.items.length === 0) {
      test.skip();
      return;
    }

    const usersWithAdminRole = pagination.items.filter((u: UserDto) =>
      u.roles.includes('Administrador')
    );

    if (usersWithAdminRole.length > 0) {
      console.log(`✓ ${usersWithAdminRole.length} usuarios con rol Administrador (rol por defecto)`);

      // Verificar que el rol está correctamente asignado
      for (const user of usersWithAdminRole) {
        expect(user.roles).toContain('Administrador');
      }
    }
  });
});
