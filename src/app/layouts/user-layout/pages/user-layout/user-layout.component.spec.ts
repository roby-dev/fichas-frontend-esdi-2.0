import { AuthService } from '@/core/services/auth.service';
import { ServerClockService } from '@/core/services/server-clock.service';
import { WebsocketService } from '@/core/services/socket.service';
import { ChildrenState } from '@/features/children/states/children.state';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { AdminCommitteeState } from '@/features/committees/states/admin-committee.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { UserState } from '@/features/users/states/user.state';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import UserLayoutComponent from './user-layout.component';

describe('UserLayoutComponent', () => {
  function createLayout(): UserLayoutComponent {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAdmin: () => false, isTechnicalCompanion: () => false } },
        { provide: CommitteesService, useValue: {} },
        { provide: CommunityHallState, useValue: {} },
        { provide: ChildrenState, useValue: {} },
        { provide: WebsocketService, useValue: { disconnect: () => undefined } },
        { provide: ServerClockService, useValue: {} },
        { provide: UserState, useValue: {} },
        { provide: AdminCommitteeState, useValue: {} },
      ],
    });
    TestBed.overrideComponent(UserLayoutComponent, { set: { template: '', imports: [] } });
    return TestBed.createComponent(UserLayoutComponent).componentInstance;
  }

  afterEach(() => TestBed.resetTestingModule());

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
});
