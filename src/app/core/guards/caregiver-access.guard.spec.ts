import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { caregiverAccessGuard } from './caregiver-access.guard';

describe('caregiverAccessGuard', () => {
  let router: jasmine.SpyObj<Router>;
  let auth: { isAdmin: jasmine.Spy; isTechnicalCompanion: jasmine.Spy };

  const run = () =>
    TestBed.runInInjectionContext(() =>
      caregiverAccessGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    auth = {
      isAdmin: jasmine.createSpy('isAdmin').and.returnValue(false),
      isTechnicalCompanion: jasmine.createSpy('isTechnicalCompanion').and.returnValue(false),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  it('allows an admin', () => {
    auth.isAdmin.and.returnValue(true);

    expect(run()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('allows a technical companion', () => {
    auth.isTechnicalCompanion.and.returnValue(true);

    expect(run()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('blocks a regular user and sends them to the user home', () => {
    expect(run()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/user']);
  });
});
