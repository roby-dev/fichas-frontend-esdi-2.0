import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, of, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SessionService } from '../services/session.service';
import { TokenRefreshService } from '../services/token-refresh.service';

const AUTH_ENDPOINTS = ['/api/v1/auth/login', '/api/v1/auth/refresh'];

/**
 * Renueva el token ante un 401 y reintenta la petición; solo cierra la sesión si falla la renovación.
 */
export const refreshTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const tokenRefresh = inject(TokenRefreshService);
  const session = inject(SessionService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || AUTH_ENDPOINTS.some((endpoint) => req.url.includes(endpoint))) {
        return throwError(() => error);
      }

      const storedToken = auth.getToken();
      const sentWithStoredToken = req.headers.get('Authorization') === `Bearer ${storedToken}`;
      const accessToken$ =
        storedToken && !sentWithStoredToken
          ? of(storedToken)
          : tokenRefresh.refresh().pipe(map((tokens) => tokens.accessToken));

      return accessToken$.pipe(
        catchError(() => {
          session.clear();
          router.navigate(['/auth/login']);
          return throwError(() => error);
        }),
        switchMap((accessToken) => next(req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } }))),
      );
    }),
  );
};
