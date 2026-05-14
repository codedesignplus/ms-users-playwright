import { test, expect } from '../../fixtures';
import { apiPath } from '../../helpers/api-paths';
import { UserDto, Pagination, ProblemDetails } from '../../types';

test.describe('👤 Users CRUD', () => {

  test('POST /api/users → 401 sin autenticación', async ({ anonApi }) => {
    const newUser = {
      id: crypto.randomUUID(),
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+573001234567',
      displayName: 'John D.',
      isActive: true
    };

    const res = await anonApi.post(apiPath('/api/users')), { data: newUser });
    expect(res.status()).toBe(401);
  });

  test('POST /api/users → 204 crea user con datos válidos', async ({ api }) => {
    const userId = crypto.randomUUID();
    const timestamp = Date.now();

    const newUser = {
      id: userId,
      firstName: 'Test',
      lastName: 'User',
      email: `test-${timestamp}@example.com`,
      phone: '+573001234567',
      displayName: 'Test U.',
      isActive: true
    };

    const res = await api.post(apiPath('/api/users')), { data: newUser });
    expect(res.status()).toBe(204);

    // Verificar que se puede obtener
    const getRes = await api.get(apiPath(`/api/users/${userId}`));
    expect(getRes.status()).toBe(200);

    const created: UserDto = await getRes.json();
    expect(created.id).toBe(userId);
    expect(created.firstName).toBe(newUser.firstName);
    expect(created.lastName).toBe(newUser.lastName);
    expect(created.email).toBe(newUser.email);
  });

  test('POST /api/users → 400 cuando falta campo requerido (firstName)', async ({ api }) => {
    const newUser = {
      id: crypto.randomUUID(),
      lastName: 'User',
      email: 'test@example.com',
      phone: '+573001234567',
      isActive: true
    };

    const res = await api.post(apiPath('/api/users')), { data: newUser });
    expect(res.status()).toBe(400);
  });

  test('POST /api/users → 400 cuando email es inválido', async ({ api }) => {
    const newUser = {
      id: crypto.randomUUID(),
      firstName: 'Test',
      lastName: 'User',
      email: 'invalid-email',
      phone: '+573001234567',
      isActive: true
    };

    const res = await api.post(apiPath('/api/users')), { data: newUser });
    expect(res.status()).toBe(400);
  });

  test('PUT /api/users/{id} → 401 sin autenticación', async ({ anonApi }) => {
    const fakeId = crypto.randomUUID();
    const updateData = {
      firstName: 'Updated',
      lastName: 'User',
      email: 'updated@example.com',
      phone: '+573009876543',
      displayName: 'Updated U.',
      isActive: true
    };

    const res = await anonApi.put(apiPath(`/api/users/${fakeId}`)), { data: updateData });
    expect(res.status()).toBe(401);
  });

  test('PUT /api/users/{id} → 204 actualiza user existente', async ({ api }) => {
    // Primero crear un user
    const userId = crypto.randomUUID();
    const timestamp = Date.now();

    const newUser = {
      id: userId,
      firstName: 'Original',
      lastName: 'User',
      email: `original-${timestamp}@example.com`,
      phone: '+573001234567',
      displayName: 'Original U.',
      isActive: true
    };

    await api.post(apiPath('/api/users')), { data: newUser });

    // Actualizar
    const updateData = {
      firstName: 'Updated',
      lastName: 'User Modified',
      email: newUser.email,
      phone: '+573009876543',
      displayName: 'Updated U.',
      isActive: true
    };

    const updateRes = await api.put(apiPath(`/api/users/${userId}`)), { data: updateData });
    expect(updateRes.status()).toBe(204);

    // Verificar actualización
    const getRes = await api.get(apiPath(`/api/users/${userId}`));
    const updated: UserDto = await getRes.json();

    expect(updated.firstName).toBe(updateData.firstName);
    expect(updated.lastName).toBe(updateData.lastName);
    expect(updated.phone).toBe(updateData.phone);
    expect(updated.displayName).toBe(updateData.displayName);
  });

  test('PUT /api/users/{id} → 400 Problem Details cuando user no existe', async ({ api }) => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const updateData = {
      firstName: 'Updated',
      lastName: 'User',
      email: 'updated@example.com',
      phone: '+573009876543',
      isActive: true
    };

    const res = await api.put(apiPath(`/api/users/${fakeId}`)), { data: updateData });
    expect(res.status()).toBe(400);

    const problemDetails: ProblemDetails = await res.json();
    expect(problemDetails.status).toBe(400);
    expect(problemDetails.type).toBeDefined();
    expect(problemDetails.title).toBeDefined();
    expect(problemDetails.detail).toBeDefined();
    expect(problemDetails.extensions?.layer).toBe('Application');
    expect(problemDetails.extensions?.error_code).toBeDefined();
  });

  test('DELETE /api/users/{id} → 401 sin autenticación', async ({ anonApi }) => {
    const fakeId = crypto.randomUUID();
    const res = await anonApi.delete(apiPath(`/api/users/${fakeId}`));
    expect(res.status()).toBe(401);
  });

  test('DELETE /api/users/{id} → 204 elimina user existente', async ({ api }) => {
    // Primero crear un user
    const userId = crypto.randomUUID();
    const timestamp = Date.now();

    const newUser = {
      id: userId,
      firstName: 'ToDelete',
      lastName: 'User',
      email: `delete-${timestamp}@example.com`,
      phone: '+573001234567',
      isActive: true
    };

    await api.post(apiPath('/api/users')), { data: newUser });

    // Eliminar
    const deleteRes = await api.delete(apiPath(`/api/users/${userId}`));
    expect(deleteRes.status()).toBe(204);

    // Verificar que fue eliminado (soft delete - debería retornar 404 o isActive=false)
    const getRes = await api.get(apiPath(`/api/users/${userId}`));
    if (getRes.status() === 200) {
      const deleted: UserDto = await getRes.json();
      expect(deleted.isActive).toBe(false);
    } else {
      expect(getRes.status()).toBe(404);
    }
  });

  test('DELETE /api/users/{id} → 400 Problem Details cuando user no existe', async ({ api }) => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const res = await api.delete(apiPath(`/api/users/${fakeId}`));
    expect(res.status()).toBe(400);

    const problemDetails: ProblemDetails = await res.json();
    expect(problemDetails.status).toBe(400);
    expect(problemDetails.type).toBeDefined();
    expect(problemDetails.title).toBeDefined();
    expect(problemDetails.detail).toBeDefined();
    expect(problemDetails.extensions?.layer).toBe('Application');
    expect(problemDetails.extensions?.error_code).toBeDefined();
  });

  test('no permite crear user con email duplicado', async ({ api }) => {
    const timestamp = Date.now();
    const sharedEmail = `shared-${timestamp}@example.com`;

    const user1 = {
      id: crypto.randomUUID(),
      firstName: 'User',
      lastName: 'One',
      email: sharedEmail,
      phone: '+573001234567',
      isActive: true
    };

    // Crear primer user
    const res1 = await api.post(apiPath('/api/users')), { data: user1 });
    expect(res1.status()).toBe(204);

    // Intentar crear segundo user con mismo email
    const user2 = {
      id: crypto.randomUUID(),
      firstName: 'User',
      lastName: 'Two',
      email: sharedEmail,
      phone: '+573009876543',
      isActive: true
    };

    const res2 = await api.post(apiPath('/api/users')), { data: user2 });
    // Debería fallar con 400 o 409 (Conflict)
    expect([400, 409]).toContain(res2.status());
  });

  test('PATCH /api/users/{id}/contact → 204 actualiza información de contacto', async ({ api }) => {
    // Primero obtener un user existente
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip();
      return;
    }

    const user = pagination.data[0];

    const contactData = {
      contact: {
        address: '123 Main St',
        city: 'Bogotá',
        state: 'Cundinamarca',
        country: 'Colombia',
        postalCode: '110111',
        phone: '+573001234567',
        email: ['contact@example.com', 'alt@example.com']
      }
    };

    const res = await api.patch(apiPath(`/api/users/${user.id}/contact`)), { data: contactData });
    expect(res.status()).toBe(204);

    // Verificar actualización
    const getRes = await api.get(apiPath(`/api/users/${user.id}`));
    const updated: UserDto = await getRes.json();

    expect(updated.contact.address).toBe(contactData.contact.address);
    expect(updated.contact.city).toBe(contactData.contact.city);
    expect(updated.contact.country).toBe(contactData.contact.country);
  });

  test('PATCH /api/users/{id}/job → 204 actualiza información laboral', async ({ api }) => {
    // Primero obtener un user existente
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip();
      return;
    }

    const user = pagination.data[0];

    const jobData = {
      job: {
        jobTitle: 'Software Engineer',
        companyName: 'CodeDesignPlus',
        department: 'Engineering',
        employeeId: 'EMP001',
        employeeType: 'Full-time',
        employHireDate: new Date().toISOString(),
        officeLocation: 'Bogotá Office'
      }
    };

    const res = await api.patch(apiPath(`/api/users/${user.id}/job`)), { data: jobData });
    expect(res.status()).toBe(204);

    // Verificar actualización
    const getRes = await api.get(apiPath(`/api/users/${user.id}`));
    const updated: UserDto = await getRes.json();

    expect(updated.job.jobTitle).toBe(jobData.job.jobTitle);
    expect(updated.job.companyName).toBe(jobData.job.companyName);
    expect(updated.job.department).toBe(jobData.job.department);
  });

  test('PUT /api/users/{id}/profile → 204 actualiza perfil de usuario', async ({ api }) => {
    // Primero obtener un user existente
    const listRes = await api.get(apiPath('/api/users?skip=0&limit=1'));
    const pagination: Pagination<UserDto> = await listRes.json();

    if (pagination.data.length === 0) {
      test.skip();
      return;
    }

    const user = pagination.data[0];

    const profileData = {
      firstName: 'Updated',
      lastName: 'Profile',
      displayName: 'Updated P.'
    };

    const res = await api.put(apiPath(`/api/users/${user.id}/profile`)), { data: profileData });
    expect(res.status()).toBe(204);

    // Verificar actualización
    const getRes = await api.get(apiPath(`/api/users/${user.id}`));
    const updated: UserDto = await getRes.json();

    expect(updated.firstName).toBe(profileData.firstName);
    expect(updated.lastName).toBe(profileData.lastName);
    expect(updated.displayName).toBe(profileData.displayName);
  });
});
