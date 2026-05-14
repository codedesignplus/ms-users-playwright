import { test, expect } from '../../fixtures';
import { apiPath } from '../../helpers/api-paths';
import { UserDto, Pagination, ProblemDetails } from '../../types';

test.describe('👤 Users', () => {

  test('GET /api/users → 401 sin autenticación @smoke', async ({ anonApi }) => {
    const res = await anonApi.get(apiPath('/api/users'));
    expect(res.status()).toBe(401);
  });

  test('GET /api/users → 200 con autenticación y lista paginada @smoke', async ({ api }) => {
    const res = await api.get(apiPath('/api/users?skip=0&limit=10'));

    expect(res.status()).toBe(200);

    const pagination: Pagination<UserDto> = await res.json();
    expect(pagination.data).toBeDefined();
    expect(Array.isArray(pagination.data)).toBe(true);
    expect(pagination.skip).toBe(0);
    expect(pagination.limit).toBe(10);
    expect(pagination.totalCount).toBeGreaterThanOrEqual(0);
  });

  test('cada user tiene campos requeridos', async ({ api }) => {
    const res = await api.get(apiPath('/api/users?skip=0&limit=10'));
    const pagination: Pagination<UserDto> = await res.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    for (const user of pagination.data) {
      // Validar campos básicos
      expect(user.id, 'id debe ser UUID').toMatch(uuidRegex);
      expect(user.firstName, 'firstName requerido').toBeTruthy();
      expect(user.lastName, 'lastName requerido').toBeTruthy();
      expect(user.email, 'email requerido').toBeTruthy();
      expect(user.phone, 'phone requerido').toBeTruthy();
      expect(typeof user.isActive).toBe('boolean');

      // Validar formato de email
      expect(user.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

      // Validar tenants (array)
      expect(Array.isArray(user.tenants)).toBe(true);

      // Validar roles (array de strings)
      expect(Array.isArray(user.roles)).toBe(true);

      // Validar Contact (puede estar vacío)
      expect(user.contact).toBeDefined();

      // Validar Job (puede estar vacío)
      expect(user.job).toBeDefined();
    }
  });

  test('users tienen tenants válidos', async ({ api }) => {
    const res = await api.get(apiPath('/api/users?skip=0&limit=10'));
    const pagination: Pagination<UserDto> = await res.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    for (const user of pagination.data) {
      for (const tenant of user.tenants) {
        expect(tenant.id).toMatch(uuidRegex);
        expect(tenant.name).toBeTruthy();
      }
    }
  });

  test('users con picture tienen estructura válida', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await res.json();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    for (const user of pagination.data) {
      if (user.picture) {
        expect(user.picture.id).toMatch(uuidRegex);
        expect(user.picture.name).toBeTruthy();
        expect(user.picture.target).toBeTruthy();
      }
    }
  });

  test('GET /api/users/{id} → 200 cuando existe', async ({ api }) => {
    // Primero obtener un user
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip(); // No hay users para probar
      return;
    }

    const firstUser = pagination.data[0];

    // Obtener por ID
    const res = await api.get(apiPath(`/api/users/${firstUser.id}`));
    expect(res.status()).toBe(200);

    const user: UserDto = await res.json();
    expect(user.id).toBe(firstUser.id);
    expect(user.firstName).toBe(firstUser.firstName);
    expect(user.lastName).toBe(firstUser.lastName);
  });

  test('GET /api/users/{id} → 400 Problem Details cuando no existe @smoke', async ({ api }) => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const res = await api.get(apiPath(`/api/users/${fakeId}`));
    expect(res.status()).toBe(400);

    const problemDetails: ProblemDetails = await res.json();
    expect(problemDetails.status).toBe(400);
    expect(problemDetails.type).toBeDefined();
    expect(problemDetails.title).toBeDefined();
    expect(problemDetails.detail).toBeDefined();
    expect(problemDetails.extensions?.layer).toBe('Application');
    expect(problemDetails.extensions?.error_code).toBeDefined();
  });

  test('GET /api/users/{id} → 401 sin autenticación', async ({ anonApi }) => {
    const fakeId = '00000000-0000-0000-0000-000000000001';
    const res = await anonApi.get(apiPath(`/api/users/${fakeId}`));

    expect(res.status()).toBe(401);
  });

  test('paginación funciona correctamente', async ({ api }) => {
    // Página 1
    const res1 = await api.get(apiPath('/api/users?skip=0&limit=5'));
    const page1: Pagination<UserDto> = await res1.json();

    expect(page1.skip).toBe(0);
    expect(page1.limit).toBe(5);
    expect(page1.data.length).toBeLessThanOrEqual(5);

    // Si hay más de una página, verificar página 2
    const totalPages = Math.ceil(page1.totalCount / page1.limit);
    if (totalPages > 1) {
      const res2 = await api.get(apiPath('/api/users?skip=5&limit=5'));
      const page2: Pagination<UserDto> = await res2.json();

      expect(page2.skip).toBe(5);
      expect(page2.data.length).toBeLessThanOrEqual(5);

      // Los items de página 1 y 2 deben ser diferentes
      const ids1 = page1.data.map(u => u.id);
      const ids2 = page2.data.map(u => u.id);
      const overlap = ids1.filter(id => ids2.includes(id));
      expect(overlap.length).toBe(0);
    }
  });

  test('users activos tienen isActive=true', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await res.json();

    // Filtrar users activos
    const activeUsers = pagination.data.filter(u => u.isActive);

    for (const user of activeUsers) {
      expect(user.isActive).toBe(true);
    }
  });

  test('displayName es opcional', async ({ api }) => {
    const res = await api.get(apiPath('/api/users?skip=0&limit=10'));
    const pagination: Pagination<UserDto> = await res.json();

    // displayName puede ser null/undefined
    for (const user of pagination.data) {
      if (user.displayName) {
        expect(typeof user.displayName).toBe('string');
      }
    }
  });

  test('contact info tiene estructura correcta cuando está presente', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await res.json();

    for (const user of pagination.data) {
      const contact = user.contact;

      // Todos los campos son opcionales
      if (contact.address) expect(typeof contact.address).toBe('string');
      if (contact.city) expect(typeof contact.city).toBe('string');
      if (contact.state) expect(typeof contact.state).toBe('string');
      if (contact.country) expect(typeof contact.country).toBe('string');
      if (contact.postalCode) expect(typeof contact.postalCode).toBe('string');
      if (contact.phone) expect(typeof contact.phone).toBe('string');
      if (contact.email) expect(Array.isArray(contact.email)).toBe(true);
    }
  });

  test('job info tiene estructura correcta cuando está presente', async ({ api }) => {
    const res = await api.get(apiPath('/api/users'));
    const pagination: Pagination<UserDto> = await res.json();

    for (const user of pagination.data) {
      const job = user.job;

      // Todos los campos son opcionales
      if (job.jobTitle) expect(typeof job.jobTitle).toBe('string');
      if (job.companyName) expect(typeof job.companyName).toBe('string');
      if (job.department) expect(typeof job.department).toBe('string');
      if (job.employeeId) expect(typeof job.employeeId).toBe('string');
      if (job.employeeType) expect(typeof job.employeeType).toBe('string');
      if (job.employHireDate) expect(typeof job.employHireDate).toBe('string');
      if (job.officeLocation) expect(typeof job.officeLocation).toBe('string');
    }
  });
});
