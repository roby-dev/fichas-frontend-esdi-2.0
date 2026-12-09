import { caregiverAccessGuard } from '@/core/guards/caregiver-access.guard';
import { committeeGuard } from '@/core/guards/committee.guard';
import { ADMIN_ROUTES } from './admin.routes';
import { LAYOUT_ROUTES } from './layout.routes';
import { USER_ROUTES } from './user.routes';

describe('caregiver management route seams', () => {
  it('adds an admin lazy route for the authenticated management page', () => {
    const route = ADMIN_ROUTES.find((item) => item.path === 'caregiver-management');

    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
  });

  it('adds a user or AT lazy route that keeps the committee guard convention and requires the admin or AT role', () => {
    const route = USER_ROUTES.find((item) => item.path === 'caregiver-management');

    expect(route).toBeDefined();
    expect(route?.loadComponent).toBeDefined();
    expect(route?.canActivate).toEqual([caregiverAccessGuard, committeeGuard]);
  });

  it('adds public self-service before wildcard without authenticated guards or layouts', () => {
    const publicIndex = LAYOUT_ROUTES.findIndex((item) => item.path === 'caregiver-management/self-service');
    const wildcardIndex = LAYOUT_ROUTES.findIndex((item) => item.path === '**');
    const route = LAYOUT_ROUTES[publicIndex];

    expect(publicIndex).toBeGreaterThanOrEqual(0);
    expect(publicIndex).toBeLessThan(wildcardIndex);
    expect(route.loadComponent).toBeDefined();
    expect(route.canActivate).toBeUndefined();
    expect(route.canActivateChild).toBeUndefined();
    expect(route.loadChildren).toBeUndefined();
  });

  it('keeps the previous caregiver-attendance paths resolving through redirects', () => {
    expect(ADMIN_ROUTES.find((item) => item.path === 'caregiver-attendance')?.redirectTo).toBe('caregiver-management');
    expect(USER_ROUTES.find((item) => item.path === 'caregiver-attendance')?.redirectTo).toBe('caregiver-management');
  });

  it('keeps the public self-service link redirecting before the wildcard', () => {
    const legacyIndex = LAYOUT_ROUTES.findIndex((item) => item.path === 'caregiver-attendance/self-service');
    const wildcardIndex = LAYOUT_ROUTES.findIndex((item) => item.path === '**');

    expect(legacyIndex).toBeGreaterThanOrEqual(0);
    expect(legacyIndex).toBeLessThan(wildcardIndex);
    expect(LAYOUT_ROUTES[legacyIndex].redirectTo).toBe('caregiver-management/self-service');
    expect(LAYOUT_ROUTES[legacyIndex].canActivate).toBeUndefined();
  });
});
