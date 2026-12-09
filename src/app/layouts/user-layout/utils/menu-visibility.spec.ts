import { MenuItem } from '@/layouts/shared/interfaces/menu-item.interface';
import { filterUserMenuItems } from './menu-visibility';

describe('filterUserMenuItems', () => {
  const items: MenuItem[] = [
    { title: 'Resumen', icon: '', route: 'dashboard' },
    { title: 'Madres cuidadoras', icon: '', route: 'caregiver-management' },
    { title: 'Locales', icon: '', route: 'community-halls' },
  ];

  it('keeps the caregiver entry when the user can manage caregivers', () => {
    expect(filterUserMenuItems(items, true).map((item) => item.route)).toEqual([
      'dashboard',
      'caregiver-management',
      'community-halls',
    ]);
  });

  it('hides only the caregiver entry from users who cannot manage caregivers', () => {
    expect(filterUserMenuItems(items, false).map((item) => item.route)).toEqual([
      'dashboard',
      'community-halls',
    ]);
  });
});
