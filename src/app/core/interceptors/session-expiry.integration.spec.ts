import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from 'src/environments/environment';
import { ChildrenState } from '@/features/children/states/children.state';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CaregiverState } from '@/features/caregiver-management/states/caregiver.state';
import { SnackbarService } from '@/features/shared/components/snackbar/snackbar.service';
import {
  ACCESS_TOKEN_KEY,
  COMMITTEE_ID_KEY,
  REFRESH_TOKEN_KEY,
} from '../constants/constants';
import { API_INTERCEPTORS } from './api-interceptors';
import { SessionService } from '../services/session.service';

describe('Session expiry with the real interceptor chain, session service and states', () => {
  const api = `${environment.apiUrl}/api/v1`;

  let http: HttpClient;
  let ctrl: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(ACCESS_TOKEN_KEY, 'old-access');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'old-refresh');
    localStorage.setItem(COMMITTEE_ID_KEY, 'committee-1');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors(API_INTERCEPTORS)),
        provideHttpClientTesting(),
        { provide: SnackbarService, useValue: jasmine.createSpyObj<SnackbarService>('SnackbarService', ['error']) },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => localStorage.clear());

  it('clears storage and feature states once and sends the user to login when the refresh fails', () => {
    const clearChildren = spyOn(TestBed.inject(ChildrenState), 'clear');
    const clearCaregivers = spyOn(TestBed.inject(CaregiverState), 'clear');
    const clearCommittee = spyOn(TestBed.inject(CommitteeState), 'clearCommittee').and.callThrough();
    const sessionClear = spyOn(TestBed.inject(SessionService), 'clear').and.callThrough();

    http.get(`${api}/children`).subscribe({ error: () => undefined });
    ctrl.expectOne(`${api}/children`).flush(null, { status: 401, statusText: 'Unauthorized' });
    ctrl.expectOne(`${api}/auth/refresh`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(sessionClear).toHaveBeenCalledTimes(1);
    expect(clearChildren).toHaveBeenCalledTimes(1);
    expect(clearCaregivers).toHaveBeenCalledTimes(1);
    expect(clearCommittee).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(COMMITTEE_ID_KEY)).toBeNull();
    expect(router.navigate).toHaveBeenCalledOnceWith(['/auth/login']);
  });
});
