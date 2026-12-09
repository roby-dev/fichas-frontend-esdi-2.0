import { COMMITTEE_ID_KEY } from '@/core/constants/constants';
import { AuthService } from '@/core/services/auth.service';
import { ServerClockService } from '@/core/services/server-clock.service';
import { WebsocketService } from '@/core/services/socket.service';
import { ChildrenState } from '@/features/children/states/children.state';
import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { AdminCommitteeState } from '@/features/committees/states/admin-committee.state';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { UserState } from '@/features/users/states/user.state';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import UserLayoutComponent from './user-layout.component';

describe('UserLayoutComponent', () => {
  const north = { id: 'm-1', committee: { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' } } as unknown as CommitteeMembership;
  const south = { id: 'm-2', committee: { id: 'c-2', name: 'Comité Sur', committeeId: 'CG-2' } } as unknown as CommitteeMembership;

  let navigate: jasmine.Spy;
  let getCommitteeById: jasmine.Spy;
  let loadCommunityHalls: jasmine.Spy;
  let loadChildren: jasmine.Spy;

  interface LayoutOptions {
    admin?: boolean;
    memberships?: CommitteeMembership[];
  }

  function createLayout(options: LayoutOptions = {}): UserLayoutComponent {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isAdmin: () => options.admin ?? false,
            isTechnicalCompanion: () => false,
            getDecodedToken: () => ({ email: 'user@mail.com', roles: ['user'] }),
          },
        },
        { provide: CommitteesService, useValue: { getCommitteeById } },
        { provide: CommunityHallState, useValue: { loadCommunityHalls } },
        { provide: ChildrenState, useValue: { loadChildren } },
        { provide: WebsocketService, useValue: { connect: () => undefined, disconnect: () => undefined, socket: { on: () => undefined } } },
        { provide: ServerClockService, useValue: { sync: () => of(null) } },
        { provide: UserState, useValue: { setUser: () => undefined, loadUsers: () => of([]) } },
        { provide: AdminCommitteeState, useValue: { loadCommitteees: () => of([]) } },
      ],
    });
    TestBed.overrideComponent(UserLayoutComponent, { set: { template: '', imports: [] } });

    const committeeState = TestBed.inject(CommitteeState);
    spyOn(committeeState, 'loadCommittesByUser').and.callFake(() => {
      committeeState.userCommittees.set(options.memberships ?? []);
      return of(options.memberships ?? []);
    });
    spyOn(committeeState, 'loadAllCommittes').and.returnValue(of([]));
    spyOn(TestBed.inject(Router), 'navigate').and.callFake(navigate as never);

    return TestBed.createComponent(UserLayoutComponent).componentInstance;
  }

  beforeEach(() => {
    localStorage.clear();
    navigate = jasmine.createSpy('navigate').and.resolveTo(true);
    getCommitteeById = jasmine.createSpy('getCommitteeById').and.callFake((id: string) =>
      of({ id, name: id === 'c-1' ? north.committee.name : south.committee.name, committeeId: 'CG', user: undefined }),
    );
    loadCommunityHalls = jasmine.createSpy('loadCommunityHalls').and.returnValue(of([]));
    loadChildren = jasmine.createSpy('loadChildren').and.returnValue(of([]));
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('offers the committee switch in the user dropdown', () => {
    const titles = createLayout().headerItems().map((item) => item.title);

    expect(titles).toContain('Cambiar comité');
  });

  it('does not offer "Cambiar local" because it duplicates the Locales sidebar entry', () => {
    const titles = createLayout().headerItems().map((item) => item.title);

    expect(titles).not.toContain('Cambiar local');
  });

  it('keeps the Locales entry in the sidebar', () => {
    const routes = createLayout().menuItems().map((item) => item.route);

    expect(routes).toContain('community-halls');
  });

  describe('initial committee resolution', () => {
    it('sends a user with several committees and none stored to the user selector, never to the admin one', () => {
      createLayout({ memberships: [north, south] }).ngOnInit();

      expect(navigate).toHaveBeenCalledWith(['/user/committee']);
      expect(navigate).not.toHaveBeenCalledWith(['/admin/committee']);
      expect(TestBed.inject(CommitteeState).committee()).toBeNull();
    });

    it('sends a user without committees to the user selector', () => {
      createLayout({ memberships: [] }).ngOnInit();

      expect(navigate).toHaveBeenCalledOnceWith(['/user/committee']);
    });

    it('selects the only committee automatically, loads its data and lands on the dashboard', () => {
      createLayout({ memberships: [north] }).ngOnInit();

      expect(TestBed.inject(CommitteeState).committee()?.id).toBe('c-1');
      expect(localStorage.getItem(COMMITTEE_ID_KEY)).toBe('c-1');
      expect(getCommitteeById).toHaveBeenCalledOnceWith('c-1');
      expect(loadCommunityHalls).toHaveBeenCalledTimes(1);
      expect(loadChildren).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledOnceWith(['/user/dashboard']);
    });

    it('restores the stored committee without auto selecting or navigating', () => {
      localStorage.setItem(COMMITTEE_ID_KEY, 'c-2');

      createLayout({ memberships: [north] }).ngOnInit();

      expect(getCommitteeById).toHaveBeenCalledOnceWith('c-2');
      expect(TestBed.inject(CommitteeState).committee()?.id).toBe('c-2');
      expect(navigate).not.toHaveBeenCalled();
    });

    it('sends a user to the user selector when the stored committee cannot be loaded', () => {
      localStorage.setItem(COMMITTEE_ID_KEY, 'c-9');
      getCommitteeById.and.returnValue(throwError(() => new Error('404')));

      createLayout({ memberships: [north, south] }).ngOnInit();

      expect(navigate).toHaveBeenCalledWith(['/user/committee']);
      expect(navigate).not.toHaveBeenCalledWith(['/admin/committee']);
    });

    it('keeps sending an admin without a stored committee to the admin selector', () => {
      createLayout({ admin: true }).ngOnInit();

      expect(navigate).toHaveBeenCalledWith(['/admin/committee']);
    });
  });
});
