import { AuthService } from '@/core/services/auth.service';
import { SessionService } from '@/core/services/session.service';
import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

/**
 * Exige sesión iniciada; un token vencido sin refresh token cierra la sesión.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const session = inject(SessionService);

  if (!auth.isLoggedIn()) {
    router.navigate(['/auth/login']);
    return false;
  }

  if (auth.isTokenExpired() && !auth.getRefreshToken()) {
    session.clear();
    router.navigate(['/auth/login']);
    return false;
  }

  if (auth.getDecodedToken()?.mustChangePassword) {
    if (state.url !== '/auth/change-password') {
      router.navigate(['/auth/change-password']);
      return false;
    }
  }

  return true;
};
