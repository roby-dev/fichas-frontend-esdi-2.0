import { MenuItem } from '@/layouts/shared/interfaces/menu-item.interface';

const CAREGIVER_MENU_ROUTE = 'caregiver-management';

/**
 * Oculta la entrada de cuidadoras del menú a quienes no pueden gestionarlas.
 */
export function filterUserMenuItems(items: MenuItem[], canManageCaregivers: boolean): MenuItem[] {
  return items.filter((item) => canManageCaregivers || item.route !== CAREGIVER_MENU_ROUTE);
}
