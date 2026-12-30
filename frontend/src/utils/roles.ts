/**
 * RBAC Role Constants — Frontend
 *
 * Single source of truth for role IDs in the frontend.
 * These must stay in sync with backend/middleware/roles.js
 *
 * ID Mapping:
 *   1 = ADMIN
 *   2 = MANAGER
 *   3 = BARBER
 *   4 = RECEPTIONIST
 *   5 = CUSTOMER
 */

export const ROLES = {
    ADMIN: 1,
    BARBER: 2,
    CUSTOMER: 3,
    MANAGER: 4,
    RECEPTIONIST: 5,
    SALON_OWNER: 6,
} as const;

export type RoleId = typeof ROLES[keyof typeof ROLES];

export const ROLE_LABELS: Record<number, string> = {
    [ROLES.ADMIN]:        'Admin',
    [ROLES.BARBER]:       'Barber',
    [ROLES.CUSTOMER]:     'Customer',
    [ROLES.MANAGER]:      'Manager',
    [ROLES.RECEPTIONIST]: 'Receptionist',
    [ROLES.SALON_OWNER]:  'Salon Owner',
};

export const ROLE_DESCRIPTIONS: Record<number, string> = {
    [ROLES.ADMIN]:        'Full system control — manage all resources, users, analytics and settings.',
    [ROLES.BARBER]:       'View assigned services, customers, and appointments. Mark progress.',
    [ROLES.CUSTOMER]:     'Book services, view history, rate completed services, and submit complaints.',
    [ROLES.MANAGER]:      'Manage an assigned branch, employees, and operational reports.',
    [ROLES.RECEPTIONIST]: 'Handle walk-ins, assist bookings, monitor queue, and check-in customers.',
    [ROLES.SALON_OWNER]:  'Add and manage own salons, branches, barbers, services, and customer bookings.',
};

export const ROLE_COLORS: Record<number, string> = {
    [ROLES.ADMIN]:        'red',
    [ROLES.BARBER]:       'blue',
    [ROLES.CUSTOMER]:     'green',
    [ROLES.MANAGER]:      'purple',
    [ROLES.RECEPTIONIST]: 'teal',
    [ROLES.SALON_OWNER]:  'indigo',
};

/** All role IDs that are considered "staff" (not customers). */
export const STAFF_ROLE_IDS: RoleId[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALON_OWNER, ROLES.BARBER, ROLES.RECEPTIONIST];

/** Role IDs with management privileges. */
export const MANAGEMENT_ROLE_IDS: RoleId[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALON_OWNER];

/** System role IDs that cannot be deleted. */
export const SYSTEM_ROLE_IDS: RoleId[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALON_OWNER, ROLES.BARBER, ROLES.RECEPTIONIST, ROLES.CUSTOMER];

const DYNAMIC_PALETTE = ['indigo', 'cyan', 'amber', 'rose', 'emerald', 'sky', 'violet', 'fuchsia', 'orange'];

/**
 * Get the display label for a role ID with optional fallback name.
 */
export const getRoleLabel = (roleId: number | string, fallbackName?: string): string => {
    if (fallbackName && fallbackName.trim()) return fallbackName;
    const id = Number(roleId);
    return ROLE_LABELS[id] ?? (id ? `Role #${id}` : 'Unknown');
};

/**
 * Get the color class for a role ID (for badges).
 * Provides deterministic vibrant colors for custom/dynamic roles.
 */
export const getRoleColor = (roleId: number | string): string => {
    const id = Number(roleId);
    if (ROLE_COLORS[id]) return ROLE_COLORS[id];
    if (!id) return 'slate';
    const idx = Math.abs(id) % DYNAMIC_PALETTE.length;
    return DYNAMIC_PALETTE[idx];
};

/**
 * Resolves the URL prefix slug for any user role (both standard and dynamically added roles).
 * Supports:
 *   - Standard roles: admin, barber, customer, manager, receptionist
 *   - Dynamic database roles (e.g., 'Senior Barber' -> 'senior-barber', 'Cashier' -> 'cashier')
 *   - Numeric custom roles fallback (e.g., role_id 6 -> 'role-6')
 */
export const getRolePrefix = (user: any): string => {
    if (!user) return 'customer';

    // 1. Check known standard role IDs
    const roleId = Number(user.role_id);
    if (roleId === ROLES.ADMIN) return 'admin';
    if (roleId === ROLES.BARBER) return 'barber';
    if (roleId === ROLES.CUSTOMER) return 'customer';
    if (roleId === ROLES.MANAGER) return 'manager';
    if (roleId === ROLES.RECEPTIONIST) return 'receptionist';
    if (roleId === ROLES.SALON_OWNER) return 'salon-owner';

    // 2. Dynamic custom roles: normalize & slugify role_name if available
    const rawRoleName = String(user.role_name || user.role || '').trim().toLowerCase();
    if (rawRoleName) {
        if (rawRoleName === 'admin') return 'admin';
        if (rawRoleName === 'barber') return 'barber';
        if (rawRoleName === 'customer') return 'customer';
        if (rawRoleName === 'manager') return 'manager';
        if (rawRoleName === 'receptionist') return 'receptionist';

        // Convert custom names: "Senior Stylist" -> "senior-stylist", "Branch Manager" -> "branch-manager"
        const slug = rawRoleName.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (slug) return slug;
    }

    // 3. Fallback for custom role with only an ID
    if (roleId && !isNaN(roleId)) {
        return `role-${roleId}`;
    }

    return 'customer';
};
