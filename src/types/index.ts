/**
 * Types & DTOs for ms-users
 */

// ─────────────────────────────────────────────────────────────────────────────
// User DTOs
// ─────────────────────────────────────────────────────────────────────────────

export interface UserDto {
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

export interface TenantDto {
  id: string;
  name: string;
}

export interface ContactInfo {
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  phone?: string;
  email?: string[];
}

export interface JobInfo {
  jobTitle?: string;
  companyName?: string;
  department?: string;
  employeeId?: string;
  employeeType?: string;
  employHireDate?: string;
  officeLocation?: string;
}

export interface UserPicture {
  id: string;
  name: string;
  target: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Paginación
// ─────────────────────────────────────────────────────────────────────────────

export interface Pagination<T> {
  data: T[];
  totalCount: number;
  limit: number;
  skip: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Problem Details (RFC 7807) - Respuestas de error 400
// ─────────────────────────────────────────────────────────────────────────────

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
  extensions?: {
    layer?: string;        // "Application", "Infrastructure", "Domain"
    error_code?: string;   // Código de error específico (ej: "203")
    [key: string]: any;    // Permite otras extensiones
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Comandos (Request DTOs)
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateUserDto {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  displayName?: string;
  isActive: boolean;
}

export interface UpdateUserDto {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  displayName?: string;
  isActive: boolean;
}

export interface AddTenantDto {
  tenant: {
    id: string;
    name: string;
  };
}

export interface AddRoleDto {
  role: string;
}

export interface UpdateContactDto {
  contact: ContactInfo;
}

export interface UpdateJobDto {
  job: JobInfo;
}

export interface UpdateProfileDto {
  firstName: string;
  lastName: string;
  displayName?: string;
}

export interface UpdatePictureDto {
  picture: {
    id: string;
    name: string;
    target: string;
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Eventos de Integración
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Evento emitido por ms-licenses cuando una orden es pagada
 * y está lista para provisioning.
 *
 * UserCompleteOrderHandler consume este evento y:
 * 1. Agrega rol "Administrador" al usuario
 * 2. Agrega el tenant al usuario
 */
export interface OrderPaidAndReadyForProvisioningEvent {
  aggregateId: string; // OrderId
  tenantDetail: {
    id: string;
    name: string;
  };
  license: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
  };
  buyerId: string; // UserId que completó la orden
}
