import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { SnackbarService } from '@/features/shared/components/snackbar/snackbar.service';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../constants/constants';
import { SessionService } from '../services/session.service';
import { API_INTERCEPTORS } from './api-interceptors';

describe('API interceptor chain', () => {
  const api = `${environment.apiUrl}/api/v1`;
  const refreshUrl = `${api}/auth/refresh`;
  const loginUrl = `${api}/auth/login`;
  const unauthorized = { status: 401, statusText: 'Unauthorized' };
  const newTokens = { accessToken: 'new-access', refreshToken: 'new-refresh' };

  let http: HttpClient;
  let ctrl: HttpTestingController;
  let session: jasmine.SpyObj<SessionService>;
  let router: jasmine.SpyObj<Router>;
  let snackbar: jasmine.SpyObj<SnackbarService>;

  const bearer = (req: { request: { headers: { get(name: string): string | null } } }) =>
    req.request.headers.get('Authorization');

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(ACCESS_TOKEN_KEY, 'old-access');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'old-refresh');
    session = jasmine.createSpyObj<SessionService>('SessionService', ['clear']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    snackbar = jasmine.createSpyObj<SnackbarService>('SnackbarService', ['error']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors(API_INTERCEPTORS)),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: session },
        { provide: Router, useValue: router },
        { provide: SnackbarService, useValue: snackbar },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    ctrl.verify();
    localStorage.clear();
  });

  it('refreshes silently on a 401 and retries with the new token', () => {
    let result: unknown;
    http.get(`${api}/children`).subscribe((value) => (result = value));

    const first = ctrl.expectOne(`${api}/children`);
    expect(bearer(first)).toBe('Bearer old-access');
    first.flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(newTokens);
    const retry = ctrl.expectOne(`${api}/children`);
    expect(bearer(retry)).toBe('Bearer new-access');
    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(snackbar.error).not.toHaveBeenCalled();
    expect(session.clear).not.toHaveBeenCalled();
  });

  it('sends a single refresh for concurrent 401s and retries both requests', () => {
    const results: unknown[] = [];
    http.get(`${api}/a`).subscribe((value) => results.push(value));
    http.get(`${api}/b`).subscribe((value) => results.push(value));

    ctrl.expectOne(`${api}/a`).flush(null, unauthorized);
    ctrl.expectOne(`${api}/b`).flush(null, unauthorized);

    const refreshes = ctrl.match(refreshUrl);
    expect(refreshes.length).toBe(1);
    refreshes[0].flush(newTokens);

    const retryA = ctrl.expectOne(`${api}/a`);
    const retryB = ctrl.expectOne(`${api}/b`);
    expect(bearer(retryA)).toBe('Bearer new-access');
    expect(bearer(retryB)).toBe('Bearer new-access');
    retryA.flush('a');
    retryB.flush('b');
    expect(results).toEqual(['a', 'b']);
  });

  it('retries with the stored token, without refreshing again, when a late 401 used a stale token', () => {
    http.get(`${api}/a`).subscribe();
    http.get(`${api}/b`).subscribe();
    const a = ctrl.expectOne(`${api}/a`);
    const b = ctrl.expectOne(`${api}/b`);

    a.flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(newTokens);
    ctrl.expectOne(`${api}/a`).flush('a');

    b.flush(null, unauthorized);

    ctrl.expectNone(refreshUrl);
    const retryB = ctrl.expectOne(`${api}/b`);
    expect(bearer(retryB)).toBe('Bearer new-access');
    retryB.flush('b');
  });

  it('ends the session once when the refresh itself fails', () => {
    let status = 0;
    http.get(`${api}/children`).subscribe({ error: (err) => (status = err.status) });

    ctrl.expectOne(`${api}/children`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(null, unauthorized);

    expect(session.clear).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/auth/login']);
    expect(status).toBe(401);
  });

  it('ends the session when the refresh answers 403', () => {
    let status = 0;
    http.get(`${api}/children`).subscribe({ error: (err) => (status = err.status) });

    ctrl.expectOne(`${api}/children`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(null, { status: 403, statusText: 'Forbidden' });

    expect(session.clear).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/auth/login']);
    expect(status).toBe(401);
  });

  it('keeps the session and surfaces the original error when the refresh answers 500', () => {
    let status = 0;
    http.get(`${api}/children`).subscribe({ error: (err) => (status = err.status) });

    ctrl.expectOne(`${api}/children`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(null, { status: 500, statusText: 'Server Error' });

    expect(session.clear).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(status).toBe(401);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('old-refresh');
  });

  it('keeps the session and surfaces the original error when the refresh has no network', () => {
    let status = 0;
    http.get(`${api}/children`).subscribe({ error: (err) => (status = err.status) });

    ctrl.expectOne(`${api}/children`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).error(new ProgressEvent('error'));

    expect(session.clear).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(status).toBe(401);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('old-refresh');
  });

  it('keeps the session and surfaces both original errors when a shared refresh fails with 500', () => {
    const statuses: number[] = [];
    http.get(`${api}/a`).subscribe({ error: (err) => statuses.push(err.status) });
    http.get(`${api}/b`).subscribe({ error: (err) => statuses.push(err.status) });
    ctrl.expectOne(`${api}/a`).flush(null, unauthorized);
    ctrl.expectOne(`${api}/b`).flush(null, unauthorized);

    const refreshes = ctrl.match(refreshUrl);
    expect(refreshes.length).toBe(1);
    refreshes[0].flush(null, { status: 500, statusText: 'Server Error' });

    expect(statuses).toEqual([401, 401]);
    expect(session.clear).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('refreshes again on the next 401 after a transient refresh failure', () => {
    http.get(`${api}/a`).subscribe({ error: () => undefined });
    ctrl.expectOne(`${api}/a`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(null, { status: 500, statusText: 'Server Error' });

    http.get(`${api}/b`).subscribe();
    ctrl.expectOne(`${api}/b`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(newTokens);
    const retry = ctrl.expectOne(`${api}/b`);
    expect(bearer(retry)).toBe('Bearer new-access');
    retry.flush('b');

    expect(session.clear).not.toHaveBeenCalled();
  });

  it('ends the session without calling the backend when there is no refresh token', () => {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    http.get(`${api}/children`).subscribe({ error: () => undefined });

    ctrl.expectOne(`${api}/children`).flush(null, unauthorized);

    ctrl.expectNone(refreshUrl);
    expect(session.clear).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/auth/login']);
  });

  it('keeps the session and surfaces the error when the retried request fails after a good refresh', () => {
    let status = 0;
    http.get(`${api}/children/1`).subscribe({ error: (err) => (status = err.status) });

    ctrl.expectOne(`${api}/children/1`).flush(null, unauthorized);
    ctrl.expectOne(refreshUrl).flush(newTokens);
    ctrl.expectOne(`${api}/children/1`).flush({ message: 'No encontrado' }, { status: 404, statusText: 'Not Found' });

    expect(status).toBe(404);
    expect(session.clear).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(snackbar.error).toHaveBeenCalledOnceWith('No encontrado');
  });

  it('does not try to refresh a failed login and still shows the error', () => {
    http.post(loginUrl, {}).subscribe({ error: () => undefined });

    ctrl.expectOne(loginUrl).flush({ message: 'Credenciales inválidas' }, unauthorized);

    ctrl.expectNone(refreshUrl);
    expect(session.clear).not.toHaveBeenCalled();
    expect(snackbar.error).toHaveBeenCalledOnceWith('Credenciales inválidas');
  });

  it('shows the error for non-401 failures without refreshing', () => {
    http.get(`${api}/children`).subscribe({ error: () => undefined });

    ctrl.expectOne(`${api}/children`).flush({ message: 'Fallo' }, { status: 500, statusText: 'Server Error' });

    ctrl.expectNone(refreshUrl);
    expect(snackbar.error).toHaveBeenCalledOnceWith('Fallo');
  });

  it('redirects to the change-password page without a snackbar when the password must change', () => {
    http.get(`${api}/children`).subscribe({ error: () => undefined });

    ctrl
      .expectOne(`${api}/children`)
      .flush({ code: 'MUST_CHANGE_PASSWORD' }, { status: 403, statusText: 'Forbidden' });

    expect(router.navigate).toHaveBeenCalledOnceWith(['/auth/change-password']);
    expect(snackbar.error).not.toHaveBeenCalled();
  });

  it('does not add a token to the login request', () => {
    http.post(loginUrl, {}).subscribe();

    const req = ctrl.expectOne(loginUrl);
    expect(bearer(req)).toBeNull();
    req.flush({});
  });

  it('keeps an Authorization header that the caller already set', () => {
    http.get(`${api}/children`, { headers: { Authorization: 'Bearer custom' } }).subscribe();

    const req = ctrl.expectOne(`${api}/children`);
    expect(bearer(req)).toBe('Bearer custom');
    req.flush({});
  });
});
