export type CaregiverExceptionScope = 'hall' | 'caregiver';
export type CaregiverExceptionKind = 'holiday' | 'day_off' | 'permission' | 'justification';
export type CaregiverExceptionStatus = 'accepted' | 'pending';

export interface CreateExceptionRequest {
  scope: CaregiverExceptionScope;
  communityHallId?: string;
  caregiverId?: string;
  localDate: string;
  blockId?: string;
  kind: CaregiverExceptionKind;
  status?: CaregiverExceptionStatus;
  reason: string;
}

export interface ExceptionResponse {
  id: string;
  scope: CaregiverExceptionScope;
  communityHallId: string | null;
  caregiverId: string | null;
  localDate: string;
  blockId: string | null;
  kind: CaregiverExceptionKind;
  status: CaregiverExceptionStatus;
  reason: string;
}
