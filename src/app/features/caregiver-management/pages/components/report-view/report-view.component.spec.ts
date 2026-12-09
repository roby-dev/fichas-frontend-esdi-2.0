import { ACTIVE_HALL_KEY_PREFIX } from '@/core/constants/constants';
import { AuthService } from '@/core/services/auth.service';
import { ServerClockService } from '@/core/services/server-clock.service';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommunityHall } from '@/features/community-halls/interfaces/community.interface';
import { CommunityHallsService } from '@/features/community-halls/services/community-halls.service';
import { AdminCommunityHallState } from '@/features/community-halls/states/admin-community-hall.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CaregiverManagementMode } from '../../../interfaces/caregiver-management-mode.interface';
import { CaregiverReportState } from '../../../states/caregiver-report.state';
import { ReportViewComponent } from './report-view.component';

describe('ReportViewComponent hall selection', () => {
  const north = { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' };
  const hall = (id: string) => ({ id, name: `Local ${id}`, localId: id, committeeRef: 'c-1', committee: {} }) as unknown as CommunityHall;
  const key = `${ACTIVE_HALL_KEY_PREFIX}c-1`;

  let loadHallReport: jasmine.Spy;

  function create(mode: CaregiverManagementMode, halls: CommunityHall[]): ComponentFixture<ReportViewComponent> {
    TestBed.configureTestingModule({
      imports: [ReportViewComponent],
      providers: [
        { provide: ServerClockService, useValue: { year: () => 2026, month: () => 7 } },
        { provide: AuthService, useValue: { isAdmin: () => false } },
        { provide: CommitteesService, useValue: {} },
        { provide: CommunityHallsService, useValue: {} },
        { provide: AdminCommunityHallState, useValue: { communityHalls: signal(halls), loadCommunityHalls: () => of(halls) } },
        {
          provide: CaregiverReportState,
          useValue: {
            hallReport: signal(null),
            committeeReport: signal(null),
            isLoading: signal(false),
            error: signal(null),
            loadHallReport,
            loadCommitteeReport: jasmine.createSpy('loadCommitteeReport'),
          },
        },
      ],
    });
    TestBed.inject(CommitteeState).committee.set(north);
    TestBed.inject(CommunityHallState).communityHalls.set(halls);

    const fixture = TestBed.createComponent(ReportViewComponent);
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
    return fixture;
  }

  function hallSelect(fixture: ComponentFixture<ReportViewComponent>): HTMLSelectElement {
    return fixture.nativeElement.querySelector('select');
  }

  function pick(fixture: ComponentFixture<ReportViewComponent>, hallId: string): void {
    const select = hallSelect(fixture);
    select.value = hallId;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    loadHallReport = jasmine.createSpy('loadHallReport');
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('shows and loads the remembered hall without asking for it again', () => {
    localStorage.setItem(key, 'h-2');

    const fixture = create('user', [hall('h-1'), hall('h-2')]);

    expect(hallSelect(fixture).value).toBe('h-2');
    expect(loadHallReport).toHaveBeenCalledOnceWith('h-2', 2026, 7);
  });

  it('waits for the user to pick a hall when nothing is remembered', () => {
    const fixture = create('user', [hall('h-1'), hall('h-2')]);

    expect(hallSelect(fixture).value).toBe('');
    expect(loadHallReport).not.toHaveBeenCalled();
  });

  it('selects the only hall automatically', () => {
    create('user', [hall('h-1')]);

    expect(loadHallReport).toHaveBeenCalledOnceWith('h-1', 2026, 7);
  });

  it('remembers the hall the user picks and loads its report', () => {
    const fixture = create('user', [hall('h-1'), hall('h-2')]);

    pick(fixture, 'h-2');

    expect(localStorage.getItem(key)).toBe('h-2');
    expect(loadHallReport).toHaveBeenCalledOnceWith('h-2', 2026, 7);
  });

  it('ignores the remembered hall in admin mode and does not remember the admin selection', () => {
    localStorage.setItem(key, 'h-2');

    const fixture = create('admin', [hall('h-1'), hall('h-2')]);

    expect(hallSelect(fixture).value).toBe('');
    expect(loadHallReport).not.toHaveBeenCalled();

    pick(fixture, 'h-1');

    expect(loadHallReport).toHaveBeenCalledOnceWith('h-1', 2026, 7);
    expect(localStorage.getItem(key)).toBe('h-2');
  });
});
