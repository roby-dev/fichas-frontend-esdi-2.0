import { AlertSignalChild } from './alert-signal-child.interface';

export type ImportRejectionCode =
  | 'INVALID_DNI'
  | 'HALL_COMMITTEE_MISMATCH'
  | 'PROCESSING_ERROR';

export interface BulkUpdateSummary {
  totalRows: number;
  saved: number;
  rejected: number;
  rejectedByCode: Partial<Record<ImportRejectionCode, number>>;
}

export interface BulkUpdateResponse {
  ok: boolean;
  message: string;
  data: AlertSignalChild[];
  summary?: BulkUpdateSummary;
}
