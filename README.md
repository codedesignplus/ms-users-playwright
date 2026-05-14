# ms-users-playwright

E2E, smoke y regression tests para **ms-users** con Playwright.

## 📋 Descripción

Suite de pruebas automatizadas para el microservicio de Users de CodeDesignPlus. Cubre:

- **CRUD Operations**: Creación, lectura, actualización y eliminación de usuarios
- **Tenant Management**: Agregar y remover tenants de usuarios
- **Role Management**: Agregar y remover roles de usuarios
- **Profile Updates**: Actualización de contacto, trabajo, perfil y foto
- **Provisioning E2E**: Integración asíncrona con ms-licenses via eventos de dominio
- **Validaciones**: Email único, campos requeridos, relaciones tenants/roles
- **Smoke Tests**: Verificación rápida de salud del servicio

## 🏗️ Arquitectura

### Integración con ms-licenses

El microservicio Users se provisiona automáticamente cuando se completa una compra en Licenses:

```
┌─────────────────────────────────────────────────────────────────┐
│                     Provisioning Flow                           │
└─────────────────────────────────────────────────────────────────┘

   ms-licenses                  RabbitMQ                ms-users
        │                          │                         │
        │  1. Order Paid           │                         │
        │  POST /api/orders/{id}   │                         │
        ├─────────────────────────►│                         │
        │                          │                         │
        │  2. Emit Event           │                         │
        │  OrderPaidAndReady       │                         │
        │  ForProvisioningDE       │                         │
        ├─────────────────────────►│                         │
        │                          │                         │
        │                          │  3. Deliver Event       │
        │                          ├────────────────────────►│
        │                          │                         │
        │                          │  4. CompleteOrderHandler│
        │                          │     processes event     │
        │                          │                         ├──┐
        │                          │                         │  │
        │                          │  5. Add Role            │◄─┘
        │                          │     "Administrador"     │
        │                          │                         ├──┐
        │                          │  6. Add Tenant          │◄─┘
        │                          │                         │
```

### Handler: CompleteOrderHandler

```csharp
[QueueName<UserAggregate>("CompleteOrderHandler")]
public class CompleteOrderHandler : IEventHandler<OrderPaidAndReadyForProvisioningDomainEvent>
{
    public async Task HandleAsync(OrderPaidAndReadyForProvisioningDomainEvent data, CancellationToken token)
    {
        // 1. Agregar rol "Administrador" al usuario
        await mediator.Send(new AddRoleToUserCommand(
            Id: Guid.NewGuid(),
            Role: "Administrador",
            IdUser: data.BuyerId
        ), token);

        // 2. Agregar tenant al usuario
        await mediator.Send(new AddTenantCommand(
            IdUser: data.BuyerId,
            Tenant: Tenant.Create(data.TenantDetail.Id, data.TenantDetail.Name)
        ), token);
    }
}
```

## 🚀 Instalación

```bash
npm install
```

## ⚙️ Configuración

### Variables de entorno

Crear `.env.local` para desarrollo local:

```bash
ENV=local
AUTH_TOKEN=your_jwt_token_here
TOKEN_URL=https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token
```

Crear `.env.staging` para staging:

```bash
ENV=staging
AUTH_TOKEN=your_jwt_token_here
TOKEN_URL=https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token
```

### Ambientes

- **Local**: `http://localhost:5000` (sin prefix `/ms-users`)
- **Staging**: `https://services.kappali.com/ms-users`

Cambiar ambiente con variable `ENV`:

```bash
ENV=staging npx playwright test
ENV=local npx playwright test
```

## 🧪 Ejecutar Tests

### Todos los tests

```bash
npx playwright test
```

### Por proyecto

```bash
# Solo suites
npx playwright test --project=suites

# Solo flows
npx playwright test --project=flows

# Solo smoke tests
npx playwright test --project=smoke
```

### Por archivo específico

```bash
# Suites
npx playwright test src/tests/suites/users.spec.ts
npx playwright test src/tests/suites/users-crud.spec.ts
npx playwright test src/tests/suites/users-advanced.spec.ts

# Flows
npx playwright test src/tests/flows/smoke.flow.ts
npx playwright test src/tests/flows/user-provisioning-e2e.flow.ts
```

### Por tag

```bash
# Solo tests marcados @smoke
npx playwright test --grep @smoke

# Solo tests E2E
npx playwright test --grep @e2e

# Excluir ciertos tests
npx playwright test --grep-invert @slow
```

### Modo debug

```bash
npx playwright test --debug
```

### Con UI interactiva

```bash
npx playwright test --ui
```

## 📊 Reportes

Después de ejecutar tests, ver reporte HTML:

```bash
npx playwright show-report reports/html
```

Reportes disponibles:
- **HTML**: `reports/html/index.html`
- **JUnit**: `reports/junit.xml` (para CI/CD)

## 📝 Estructura de Tests

```
src/
├── config/
│   └── environments.ts        # Configuración por ambiente
├── fixtures/
│   └── index.ts               # Fixtures de Playwright (api, anonApi, env)
├── helpers/
│   └── settings-cache.ts      # Cache de tokens OAuth2
├── types/
│   └── index.ts               # DTOs TypeScript
└── tests/
    ├── suites/
    │   ├── users.spec.ts              # Tests GET (13 tests)
    │   ├── users-crud.spec.ts         # Tests POST/PUT/DELETE (16 tests)
    │   └── users-advanced.spec.ts     # Tenants & Roles (13 tests)
    └── flows/
        ├── smoke.flow.ts                    # Smoke tests (4 tests)
        └── user-provisioning-e2e.flow.ts    # E2E provisioning (7 tests)
```

**Total: 53 tests**

## 🧩 DTOs Principales

### UserDto

```typescript
interface UserDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  displayName?: string;
  tenants: TenantDto[];
  roles: string[];
  contact: ContactInfo;
  job: JobInfo;
  picture?: UserPicture;
  isActive: boolean;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}
```

### ContactInfo (ValueObject)

```typescript
interface ContactInfo {
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  phone?: string;
  email?: string[];
}
```

### JobInfo (ValueObject)

```typescript
interface JobInfo {
  jobTitle?: string;
  companyName?: string;
  department?: string;
  employeeId?: string;
  employeeType?: string;
  employHireDate?: string;
  officeLocation?: string;
}
```

### UserPicture (ValueObject)

```typescript
interface UserPicture {
  id: string;
  name: string;
  target: string;
}
```

## 🔐 Autenticación

Los tests usan Azure AD OAuth2 Password Grant Flow:

1. **global-setup.ts** obtiene token al inicio
2. Token se guarda en `.settings-cache.json`
3. Fixture `api` incluye token en header `Authorization: Bearer {token}`
4. Fixture `anonApi` NO incluye token (para tests de autenticación)

## 📌 Endpoints Cubiertos

### User CRUD

- `GET /api/users` - Lista paginada (requiere auth)
- `GET /api/users/{id}` - Obtener por ID (requiere auth)
- `POST /api/users` - Crear usuario (requiere auth, retorna 204)
- `PUT /api/users/{id}` - Actualizar usuario (requiere auth, retorna 204)
- `DELETE /api/users/{id}` - Soft delete (requiere auth, retorna 204)

### Tenant Management

- `POST /api/users/{id}/tenant` - Agregar tenant a usuario
- `DELETE /api/users/{id}/tenant/{tenantId}` - Remover tenant

### Role Management

- `POST /api/users/{id}/role` - Agregar rol a usuario
- `DELETE /api/users/{id}/role/{role}` - Remover rol

### Profile Updates

- `PATCH /api/users/{id}/contact` - Actualizar información de contacto
- `PATCH /api/users/{id}/job` - Actualizar información laboral
- `PUT /api/users/{id}/profile` - Actualizar perfil (firstName, lastName, displayName)
- `PATCH /api/users/{id}/picture` - Actualizar foto de perfil

## ✅ Validaciones Implementadas

### Campos Requeridos

- ✅ UUID válido para IDs
- ✅ Email formato válido y único
- ✅ firstName, lastName, phone (requeridos)
- ✅ displayName (opcional)
- ✅ isActive (boolean)

### Relaciones

- ✅ Usuario puede tener múltiples tenants
- ✅ Usuario puede tener múltiples roles
- ✅ Tenants no duplicados por usuario
- ✅ Roles no duplicados por usuario
- ✅ UUID válido para tenant IDs

### ValueObjects

- ✅ ContactInfo: address, city, state, country, postalCode, phone, email[]
- ✅ JobInfo: jobTitle, companyName, department, employeeId, employeeType, employHireDate, officeLocation
- ✅ UserPicture: id (UUID), name, target (URL)

### Provisioning

- ✅ Usuario recibe rol "Administrador" al completar orden
- ✅ Usuario recibe tenant del orden
- ✅ isActive=true inicialmente

### Autenticación

- ✅ Endpoints requieren Bearer token
- ✅ 401 sin autenticación
- ✅ 404 para recursos no encontrados

## 🐛 Troubleshooting

### Token expirado

Si los tests fallan con 401:

```bash
# Eliminar cache de token
rm .settings-cache.json

# Ejecutar de nuevo
npx playwright test
```

### Ambiente incorrecto

Verificar que `ENV` variable esté configurada:

```bash
echo $ENV
# o en Windows
echo %ENV%
```

### Puerto en uso (local)

Si ms-users no responde en `localhost:5000`:

1. Verificar que el servicio esté corriendo
2. Verificar puerto correcto en `environments.ts`

## 🔗 Microservicios Relacionados

- **ms-licenses**: Emite eventos de provisioning (OrderPaidAndReadyForProvisioningDomainEvent)
- **ms-tenants**: Proporciona información de tenants
- **ms-roles**: Gestiona catálogo de roles
- **ms-rbac**: Controla permisos basados en roles

## 📚 Referencias

- [Playwright Docs](https://playwright.dev)
- [CodeDesignPlus.Net.Sdk](https://github.com/codedesignplus/CodeDesignPlus.Net.Sdk)
- [Clean Architecture](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures)
- [CQRS Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs)
- [Event Sourcing](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing)
- [Domain-Driven Design](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/)

## 📄 Licencia

Copyright © 2025 CodeDesignPlus. Todos los derechos reservados.
