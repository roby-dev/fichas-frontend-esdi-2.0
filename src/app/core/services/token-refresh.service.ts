import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from './auth.service';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Renueva los tokens de sesión compartiendo una única petición entre llamadas concurrentes.
 */
@Injectable({ providedIn: 'root' })
export class TokenRefreshService {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly auth = inject(AuthService);
  private readonly refreshUrl = `${environment.apiUrl}/api/v1/auth/refresh`;
  private inFlight$: Observable<TokenPair> | null = null;

  /**
   * Intercambia el refresh token guardado por un nuevo par de tokens y lo persiste.
   */
  refresh(): Observable<TokenPair> {
    if (this.inFlight$) return this.inFlight$;

    const refreshToken = this.auth.getRefreshToken();
    if (!refreshToken) return throwError(() => new Error('No hay refresh token'));

    this.inFlight$ = this.http.post<TokenPair>(this.refreshUrl, { refreshToken }).pipe(
      tap((tokens) => this.auth.setTokens(tokens.accessToken, tokens.refreshToken)),
      finalize(() => (this.inFlight$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.inFlight$;
  }
}
