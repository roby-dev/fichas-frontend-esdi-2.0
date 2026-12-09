import { inject, Injectable } from '@angular/core';
import { Socket } from 'ngx-socket-io';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';
import { TokenRefreshService } from './token-refresh.service';

type HandshakeCallback = (payload: { token: string }) => void;

@Injectable({
  providedIn: 'root',
})
export class WebsocketService {
  readonly socket = inject(Socket);
  private readonly auth = inject(AuthService);
  private readonly tokenRefresh = inject(TokenRefreshService);

  /**
   * Abre la conexión resolviendo el token vigente en cada intento de conexión y reconexión.
   */
  connect() {
    if (this.socket.ioSocket.connected) {
      this.socket.disconnect();
    }

    this.socket.ioSocket.auth = (callback: HandshakeCallback) => {
      this.resolveToken().subscribe((token) => callback({ token }));
    };
    this.socket.ioSocket.io.opts.reconnection = true;
    this.socket.ioSocket.io.opts.reconnectionAttempts = 10;
    this.socket.ioSocket.io.opts.reconnectionDelay = 1000;
    this.socket.ioSocket.io.opts.reconnectionDelayMax = 5000;
    this.socket.connect();
  }

  disconnect() {
    if (this.socket.ioSocket.connected) {
      this.socket.disconnect();
    }
  }

  isConnected(): boolean {
    return this.socket.ioSocket.connected;
  }

  private resolveToken(): Observable<string> {
    if (!this.auth.isTokenExpired()) {
      return of(this.auth.getToken() ?? '');
    }
    if (!this.auth.getRefreshToken()) {
      return of('');
    }
    return this.tokenRefresh.refresh().pipe(
      map((tokens) => tokens.accessToken),
      catchError(() => of('')),
    );
  }
}
