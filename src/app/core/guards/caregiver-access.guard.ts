import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Permite el acceso a la gestión de cuidadoras solo a administradores y acompañantes técnicos.
 */
export const caregiverAccessGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAdmin() || auth.isTechnicalCompanion()) {
    return true;
  }

  router.navigate(['/user']);
  return false;
};
