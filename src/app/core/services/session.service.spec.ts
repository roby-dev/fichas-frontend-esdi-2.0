import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminCaregiverState } from '@/features/caregiver-management/states/admin-caregiver.state';
import { CaregiverExceptionState } from '@/features/caregiver-management/states/caregiver-exception.state';
import { CaregiverMarkState } from '@/features/caregiver-management/states/caregiver-mark.state';
import { CaregiverReportState } from '@/features/caregiver-management/states/caregiver-report.state';
import { CaregiverScheduleState } from '@/features/caregiver-management/states/caregiver-schedule.state';
import { CaregiverState } from '@/features/caregiver-management/states/caregiver.state';
import { AdminChildrenState } from '@/features/children/states/admin-children.state';
import { ChildrenState } from '@/features/children/states/children.state';
import { AdminCommitteeState } from '@/features/committees/states/admin-committee.state';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { AdminCommunityHallState } from '@/features/community-halls/states/admin-community-hall.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { UserState } from '@/features/users/states/user.state';
import { ActiveHallState } from '@/features/community-halls/states/active-hall.state';
import {
  ACCESS_TOKEN_KEY,
  ACTIVE_HALL_KEY_PREFIX,
  COMMITTEE_CODE_KEY,
  COMMITTEE_ID_KEY,
  COMMITTEE_NAME_KEY,
  REFRESH_TOKEN_KEY,
} from '../constants/constants';
import { SessionService } from './session.service';

describe('SessionService.clear', () => {
  let session: SessionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(SessionService);
  });

  afterEach(() => localStorage.clear());

  it('removes both tokens and every stored committee key', () => {
    [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, COMMITTEE_ID_KEY, COMMITTEE_NAME_KEY, COMMITTEE_CODE_KEY].forEach((key) =>
      localStorage.setItem(key, 'value'),
    );

    session.clear();

    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(COMMITTEE_ID_KEY)).toBeNull();
    expect(localStorage.getItem(COMMITTEE_NAME_KEY)).toBeNull();
    expect(localStorage.getItem(COMMITTEE_CODE_KEY)).toBeNull();
  });

  it('resets every feature state, admin and caregiver ones included', () => {
    const resettableStates: Type<{ clear(): void }>[] = [
      ChildrenState,
      AdminChildrenState,
      AdminCommitteeState,
      CommunityHallState,
      AdminCommunityHallState,
      AdminCaregiverState,
      CaregiverState,
      CaregiverExceptionState,
      CaregiverMarkState,
      CaregiverReportState,
      CaregiverScheduleState,
    ];
    const resettable = resettableStates.map((token) => spyOn(TestBed.inject(token), 'clear'));
    const clearUser = spyOn(TestBed.inject(UserState), 'clearUser');
    const clearUsers = spyOn(TestBed.inject(UserState), 'clear');
    const clearCommittee = spyOn(TestBed.inject(CommitteeState), 'clearCommittee');

    session.clear();

    resettable.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
    expect(clearUser).toHaveBeenCalledTimes(1);
    expect(clearUsers).toHaveBeenCalledTimes(1);
    expect(clearCommittee).toHaveBeenCalledTimes(1);
  });
});

describe('SessionService.clear remembered halls', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  afterEach(() => localStorage.clear());

  it('removes every remembered hall on logout', () => {
    localStorage.setItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`, 'h-2');
    localStorage.setItem(`${ACTIVE_HALL_KEY_PREFIX}c-2`, 'h-4');

    TestBed.inject(SessionService).clear();

    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`)).toBeNull();
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-2`)).toBeNull();
  });
});

describe('SessionService.clearCommitteeScope', () => {
  let session: SessionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    session = TestBed.inject(SessionService);
  });

  afterEach(() => localStorage.clear());

  it('resets the committee scoped states, caregiver ones included', () => {
    const scopedStates: Type<{ clear(): void }>[] = [
      ChildrenState,
      CommunityHallState,
      CaregiverState,
      CaregiverExceptionState,
      CaregiverMarkState,
      CaregiverReportState,
      CaregiverScheduleState,
    ];
    const scoped = scopedStates.map((token) => spyOn(TestBed.inject(token), 'clear'));

    session.clearCommitteeScope();

    scoped.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
  });

  it('leaves the admin states untouched', () => {
    const adminStates: Type<{ clear(): void }>[] = [AdminChildrenState, AdminCommitteeState, AdminCommunityHallState, AdminCaregiverState];
    const admin = adminStates.map((token) => spyOn(TestBed.inject(token), 'clear'));

    session.clearCommitteeScope();

    admin.forEach((spy) => expect(spy).not.toHaveBeenCalled());
  });

  it('keeps the remembered halls and leaves the active hall empty until the new halls load', () => {
    localStorage.setItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`, 'h-2');
    const committeeState = TestBed.inject(CommitteeState);
    const hallState = TestBed.inject(CommunityHallState);
    const active = TestBed.inject(ActiveHallState);
    committeeState.committee.set({ id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' });
    hallState.communityHalls.set([{ id: 'h-2' } as never, { id: 'h-3' } as never]);
    expect(active.hallId()).toBe('h-2');

    session.clearCommitteeScope();

    expect(active.hallId()).toBeNull();
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`)).toBe('h-2');
  });

  it('keeps tokens, the user and the committee selection', () => {
    [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, COMMITTEE_ID_KEY, COMMITTEE_NAME_KEY, COMMITTEE_CODE_KEY].forEach((key) =>
      localStorage.setItem(key, 'value'),
    );
    const clearUser = spyOn(TestBed.inject(UserState), 'clearUser');
    const clearUsers = spyOn(TestBed.inject(UserState), 'clear');
    const clearCommittee = spyOn(TestBed.inject(CommitteeState), 'clearCommittee');

    session.clearCommitteeScope();

    [ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, COMMITTEE_ID_KEY, COMMITTEE_NAME_KEY, COMMITTEE_CODE_KEY].forEach((key) =>
      expect(localStorage.getItem(key)).toBe('value'),
    );
    expect(clearUser).not.toHaveBeenCalled();
    expect(clearUsers).not.toHaveBeenCalled();
    expect(clearCommittee).not.toHaveBeenCalled();
  });
});
