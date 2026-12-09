import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../constants/constants';
import { TokenRefreshService } from './token-refresh.service';

describe('TokenRefreshService', () => {
  const refreshUrl = `${environment.apiUrl}/api/v1/auth/refresh`;
  let service: TokenRefreshService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(ACCESS_TOKEN_KEY, 'old-access');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'old-refresh');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TokenRefreshService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('exchanges the stored refresh token and persists the new pair', () => {
    let result: unknown;
    service.refresh().subscribe((tokens) => (result = tokens));

    const req = http.expectOne(refreshUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ refreshToken: 'old-refresh' });
    req.flush({ accessToken: 'new-access', refreshToken: 'new-refresh' });

    expect(result).toEqual({ accessToken: 'new-access', refreshToken: 'new-refresh' });
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('new-access');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('new-refresh');
  });

  it('shares one in-flight request between concurrent callers', () => {
    const results: string[] = [];
    service.refresh().subscribe((tokens) => results.push(tokens.accessToken));
    service.refresh().subscribe((tokens) => results.push(tokens.accessToken));

    http.expectOne(refreshUrl).flush({ accessToken: 'new-access', refreshToken: 'new-refresh' });

    expect(results).toEqual(['new-access', 'new-access']);
  });

  it('starts a new request once the previous one has settled', () => {
    service.refresh().subscribe();
    http.expectOne(refreshUrl).flush({ accessToken: 'a1', refreshToken: 'r1' });

    service.refresh().subscribe();
    const second = http.expectOne(refreshUrl);
    expect(second.request.body).toEqual({ refreshToken: 'r1' });
    second.flush({ accessToken: 'a2', refreshToken: 'r2' });
  });

  it('allows a new attempt after a failed refresh', () => {
    service.refresh().subscribe({ error: () => undefined });
    http.expectOne(refreshUrl).flush(null, { status: 401, statusText: 'Unauthorized' });

    service.refresh().subscribe({ error: () => undefined });
    http.expectOne(refreshUrl).flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  it('fails without calling the backend when there is no refresh token', () => {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    let failed = false;

    service.refresh().subscribe({ error: () => (failed = true) });

    http.expectNone(refreshUrl);
    expect(failed).toBeTrue();
  });
});
