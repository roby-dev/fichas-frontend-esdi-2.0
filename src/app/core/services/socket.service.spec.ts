import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Socket } from 'ngx-socket-io';
import { environment } from 'src/environments/environment';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../constants/constants';
import { fakeToken } from '../testing/fake-token';
import { WebsocketService } from './socket.service';

type AuthCallback = (payload: { token: string }) => void;
type AuthResolver = (callback: AuthCallback) => void;

describe('WebsocketService', () => {
  const refreshUrl = `${environment.apiUrl}/api/v1/auth/refresh`;
  const past = Math.floor(Date.now() / 1000) - 60;
  let service: WebsocketService;
  let http: HttpTestingController;
  let ioSocket: { connected: boolean; auth: unknown; io: { opts: Record<string, unknown> } };
  let fakeSocket: { ioSocket: typeof ioSocket; connect: jasmine.Spy; disconnect: jasmine.Spy };

  const handshakeToken = (): string[] => {
    const tokens: string[] = [];
    (ioSocket.auth as AuthResolver)(({ token }) => tokens.push(token));
    return tokens;
  };

  beforeEach(() => {
    localStorage.clear();
    ioSocket = { connected: false, auth: null, io: { opts: {} } };
    fakeSocket = {
      ioSocket,
      connect: jasmine.createSpy('connect'),
      disconnect: jasmine.createSpy('disconnect'),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Socket, useValue: fakeSocket },
      ],
    });
    service = TestBed.inject(WebsocketService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('opens the connection with reconnection enabled', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken());

    service.connect();

    expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
    expect(ioSocket.io.opts['reconnection']).toBeTrue();
    expect(ioSocket.io.opts['reconnectionAttempts']).toBe(10);
  });

  it('sends the stored access token on the first handshake', () => {
    const first = fakeToken({ email: 'first@example.com' });
    localStorage.setItem(ACCESS_TOKEN_KEY, first);
    service.connect();

    expect(handshakeToken()).toEqual([first]);
  });

  it('sends the token renewed after connecting on every reconnection', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ email: 'first@example.com' }));
    service.connect();
    handshakeToken();

    const renewed = fakeToken({ email: 'renewed@example.com' });
    localStorage.setItem(ACCESS_TOKEN_KEY, renewed);

    expect(handshakeToken()).toEqual([renewed]);
  });

  it('renews an expired access token before the handshake and sends the new one', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ exp: past }));
    localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh-1');
    service.connect();

    const tokens = handshakeToken();
    const renewed = fakeToken({ email: 'renewed@example.com' });
    http.expectOne(refreshUrl).flush({ accessToken: renewed, refreshToken: 'refresh-2' });

    expect(tokens).toEqual([renewed]);
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(renewed);
  });

  it('sends an empty token when it is expired and cannot be renewed', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ exp: past }));
    service.connect();

    expect(handshakeToken()).toEqual(['']);
  });

  it('sends an empty token when the renewal fails', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ exp: past }));
    localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh-1');
    service.connect();

    const tokens = handshakeToken();
    http.expectOne(refreshUrl).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(tokens).toEqual(['']);
  });

  it('closes an open connection before connecting again', () => {
    ioSocket.connected = true;
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken());

    service.connect();

    expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
    expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
  });

  it('disconnects only when connected', () => {
    service.disconnect();
    expect(fakeSocket.disconnect).not.toHaveBeenCalled();

    ioSocket.connected = true;
    service.disconnect();
    expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
  });
});
