import { caregiverAccessGuard } from '@/core/guards/caregiver-access.guard';
import { committeeGuard } from '@/core/guards/committee.guard';
import { Routes } from '@angular/router';

export const USER_ROUTES: Routes = [
  {
    path: 'dashboard',
    canActivate: [committeeGuard],
    loadComponent: () => import('@/features/dashboard/pages/dashboard/dashboard.component'),
  },
  {
    path: 'children',
    canActivate: [committeeGuard],
    loadComponent: () => import('@/features/children/pages/children/children.component'),
  },
  {
    path: 'committee',
    loadComponent: () => import('@/features/committees/pages/committee/committee.component'),
  },
  {
    path: 'community-halls',
    canActivate: [committeeGuard],
    loadComponent: () => import('@/features/community-halls/pages/community-halls/community-halls.component'),
  },
  {
    path: 'caregiver-management',
    canActivate: [caregiverAccessGuard, committeeGuard],
    loadComponent: () => import('@/features/caregiver-management/pages/caregiver-management/caregiver-management.component'),
  },
  {
    // Ruta anterior: se mantiene como redirect para no romper enlaces guardados.
    path: 'caregiver-attendance',
    redirectTo: 'caregiver-management',
    pathMatch: 'full',
  },
  {
    path: 'alert-signals',
    canActivate: [committeeGuard],
    loadComponent: () => import('@/features/alert-signals/pages/alert-signals/alert-signals.component'),
  },
  {
    path: 'unauthorized',
    loadComponent: () => import('@/features/unauthorized/pages/unauthorized/unauthorized.component'),
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
];
