import type { HttpInterceptorFn } from '@angular/common/http';
import { authTokenInterceptor } from './auth-token.interceptor';
import { errorInterceptor } from './error.interceptor';
import { refreshTokenInterceptor } from './refresh-token.interceptor';

/**
 * Cadena de interceptores HTTP; el refresh va al final para que un 401 renovable no llegue al manejo de errores.
 */
export const API_INTERCEPTORS: HttpInterceptorFn[] = [authTokenInterceptor, errorInterceptor, refreshTokenInterceptor];
