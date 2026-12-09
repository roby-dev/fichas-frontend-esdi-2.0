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
import { CaregiverService } from '../../../services/caregiver.service';
import { AdminCaregiverState } from '../../../states/admin-caregiver.state';
import { CaregiverExceptionState } from '../../../states/caregiver-exception.state';
import { CaregiverState } from '../../../states/caregiver.state';
import { ExceptionViewComponent } from './exception-view.component';

describe('ExceptionViewComponent hall selection', () => {
  const north = { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' };
  const hall = (id: string) => ({ id, name: `Local ${id}`, localId: id, committeeRef: 'c-1', committee: {} }) as unknown as CommunityHall;
  const key = `${ACTIVE_HALL_KEY_PREFIX}c-1`;

  let loadHallExceptions: jasmine.Spy;

  function create(mode: CaregiverManagementMode, halls: CommunityHall[]): ComponentFixture<ExceptionViewComponent> {
    const caregivers = { data: signal([]), loadCaregivers: () => of([]) };
    const adminHalls = { communityHalls: signal(halls), loadCommunityHalls: () => of(halls) };
    TestBed.configureTestingModule({
      imports: [ExceptionViewComponent],
      providers: [
        { provide: ServerClockService, useValue: { today: () => '2026-07-01' } },
        { provide: AuthService, useValue: { isAdmin: () => mode === 'admin' } },
        { provide: CommitteesService, useValue: {} },
        { provide: CommunityHallsService, useValue: {} },
        { provide: CaregiverService, useValue: {} },
        { provide: AdminCommunityHallState, useValue: adminHalls },
        { provide: AdminCaregiverState, useValue: caregivers },
        { provide: CaregiverState, useValue: caregivers },
        {
          provide: CaregiverExceptionState,
          useValue: {
            exceptions: signal([]),
            isLoading: signal(false),
            isSaving: signal(false),
            error: signal(null),
            saveError: signal(null),
            loadHallExceptions,
          },
        },
      ],
    });
    TestBed.inject(CommitteeState).committee.set(north);
    TestBed.inject(CommunityHallState).communityHalls.set(halls);

    const fixture = TestBed.createComponent(ExceptionViewComponent);
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
    return fixture;
  }

  function hallSelect(fixture: ComponentFixture<ExceptionViewComponent>): HTMLSelectElement {
    return fixture.nativeElement.querySelector('select');
  }

  function pick(fixture: ComponentFixture<ExceptionViewComponent>, hallId: string): void {
    const select = hallSelect(fixture);
    select.value = hallId;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    loadHallExceptions = jasmine.createSpy('loadHallExceptions');
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('shows and loads the remembered hall without asking for it again', () => {
    localStorage.setItem(key, 'h-2');

    const fixture = create('user', [hall('h-1'), hall('h-2')]);

    expect(hallSelect(fixture).value).toBe('h-2');
    expect(loadHallExceptions).toHaveBeenCalledOnceWith('h-2', '2026-07-01');
  });

  it('waits for the user to pick a hall when nothing is remembered', () => {
    const fixture = create('user', [hall('h-1'), hall('h-2')]);

    expect(hallSelect(fixture).value).toBe('');
    expect(loadHallExceptions).not.toHaveBeenCalled();
  });

  it('selects the only hall automatically', () => {
    const fixture = create('user', [hall('h-1')]);

    expect(hallSelect(fixture).value).toBe('h-1');
    expect(loadHallExceptions).toHaveBeenCalledOnceWith('h-1', '2026-07-01');
  });

  it('remembers the hall the user picks and loads its exceptions', () => {
    const fixture = create('user', [hall('h-1'), hall('h-2')]);

    pick(fixture, 'h-2');

    expect(localStorage.getItem(key)).toBe('h-2');
    expect(loadHallExceptions).toHaveBeenCalledOnceWith('h-2', '2026-07-01');
  });

  it('ignores the remembered hall in admin mode and does not remember the admin selection', () => {
    localStorage.setItem(key, 'h-2');

    const fixture = create('admin', [hall('h-1'), hall('h-2')]);

    expect(hallSelect(fixture).value).toBe('');
    expect(loadHallExceptions).not.toHaveBeenCalled();

    pick(fixture, 'h-1');

    expect(loadHallExceptions).toHaveBeenCalledOnceWith('h-1', '2026-07-01');
    expect(localStorage.getItem(key)).toBe('h-2');
  });
});
