import { Injectable, Injector, Type, inject } from '@angular/core';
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
import { ActiveHallState } from '@/features/community-halls/states/active-hall.state';
import { AdminCommunityHallState } from '@/features/community-halls/states/admin-community-hall.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { UserState } from '@/features/users/states/user.state';
import {
  ACCESS_TOKEN_KEY,
  COMMITTEE_CODE_KEY,
  COMMITTEE_ID_KEY,
  COMMITTEE_NAME_KEY,
  REFRESH_TOKEN_KEY,
} from '../constants/constants';

const STORAGE_KEYS = [
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  COMMITTEE_ID_KEY,
  COMMITTEE_NAME_KEY,
  COMMITTEE_CODE_KEY,
];

type ResettableState = Type<{ clear(): void }>;

const COMMITTEE_SCOPED_STATES: ResettableState[] = [
  ChildrenState,
  CommunityHallState,
  CaregiverState,
  CaregiverExceptionState,
  CaregiverMarkState,
  CaregiverReportState,
  CaregiverScheduleState,
];

const ADMIN_STATES: ResettableState[] = [
  AdminChildrenState,
  AdminCommitteeState,
  AdminCommunityHallState,
  AdminCaregiverState,
];

const SESSION_ONLY_STATES: ResettableState[] = [ActiveHallState];

const RESETTABLE_STATES: ResettableState[] = [...COMMITTEE_SCOPED_STATES, ...ADMIN_STATES, ...SESSION_ONLY_STATES];

/**
 * Cierra la sesión local: borra tokens, comité seleccionado y el estado de cada feature.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly injector = inject(Injector);

  /**
   * Limpia solo los estados que dependen del comité activo, sin tocar tokens, usuario ni selección.
   */
  clearCommitteeScope(): void {
    COMMITTEE_SCOPED_STATES.forEach((state) => this.injector.get(state).clear());
  }

  /**
   * Limpia por completo la sesión del usuario actual.
   */
  clear(): void {
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));

    this.injector.get(CommitteeState).clearCommittee();
    const userState = this.injector.get(UserState);
    userState.clearUser();
    userState.clear();
    RESETTABLE_STATES.forEach((state) => this.injector.get(state).clear());
  }
}
