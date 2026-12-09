import { TestBed } from '@angular/core/testing';
import { HttpEventType, HttpProgressEvent, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import AlertSignalsComponent from './alert-signals.component';
import { AlertSignalsService } from '../../services/alert-signals.service';
import { ToastService } from '@/features/shared/components/toast/toast.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { BulkUpdateResponse } from '../../interfaces/bulk-update-response.interface';

describe('AlertSignalsComponent bulk upload feedback', () => {
  let service: jasmine.SpyObj<AlertSignalsService>;
  let toast: jasmine.SpyObj<ToastService>;
  const file = new File(['x'], 'padron.xlsx');

  const response = (body: Partial<BulkUpdateResponse>) =>
    of(
      new HttpResponse<BulkUpdateResponse>({
        body: { ok: true, message: 'ok', data: [], ...body } as BulkUpdateResponse,
      }),
    );

  const upload = () => {
    const fixture = TestBed.createComponent(AlertSignalsComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.selectedFile.set(file);
    component.onUpload();
    return component;
  };

  beforeEach(() => {
    service = jasmine.createSpyObj<AlertSignalsService>('AlertSignalsService', [
      'bulkUpdate',
      'getAlertSignalsByCommittee',
    ]);
    service.getAlertSignalsByCommittee.and.returnValue(of([]));
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['success', 'error', 'warn']);

    TestBed.configureTestingModule({
      imports: [AlertSignalsComponent],
      providers: [
        { provide: AlertSignalsService, useValue: service },
        { provide: ToastService, useValue: toast },
        { provide: CommitteeState, useValue: { committee: () => ({ committeeId: '737' }) } },
      ],
    });
  });

  it('shows the plain success toast when no row was rejected', () => {
    service.bulkUpdate.and.returnValue(
      response({ summary: { totalRows: 196, saved: 196, rejected: 0, rejectedByCode: {} } }),
    );

    upload();

    expect(toast.success).toHaveBeenCalledOnceWith('Archivo procesado correctamente');
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it('keeps the plain success toast when the server sends no summary', () => {
    service.bulkUpdate.and.returnValue(response({}));

    upload();

    expect(toast.success).toHaveBeenCalledOnceWith('Archivo procesado correctamente');
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it('warns with the saved and rejected counts and the reason of each rejection', () => {
    service.bulkUpdate.and.returnValue(
      response({
        summary: {
          totalRows: 196,
          saved: 177,
          rejected: 19,
          rejectedByCode: { HALL_COMMITTEE_MISMATCH: 16, INVALID_DNI: 3 },
        },
      }),
    );

    upload();

    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warn).toHaveBeenCalledTimes(1);
    const [message, title, options] = toast.warn.calls.mostRecent().args;
    expect(message).toBe(
      '177 de 196 filas guardadas. 19 rechazadas: 16 con local de otro comité, 3 con DNI inválido.',
    );
    expect(title).toBe('Archivo procesado con filas rechazadas');
    expect(options?.duration).toBeGreaterThan(5000);
  });

  it('names an unexpected processing failure and uses singular wording for one row', () => {
    service.bulkUpdate.and.returnValue(
      response({
        summary: { totalRows: 2, saved: 1, rejected: 1, rejectedByCode: { PROCESSING_ERROR: 1 } },
      }),
    );

    upload();

    expect(toast.warn.calls.mostRecent().args[0]).toBe(
      '1 de 2 filas guardadas. 1 rechazada: 1 con error al procesar.',
    );
  });

  it('closes the upload panel and reloads the list (initial load + one reload) after a response', () => {
    service.bulkUpdate.and.returnValue(
      response({ summary: { totalRows: 1, saved: 0, rejected: 1, rejectedByCode: { INVALID_DNI: 1 } } }),
    );

    const component = upload();

    expect(component.showUpload()).toBeFalse();
    expect(component.selectedFile()).toBeNull();
    expect(component.isUploading()).toBeFalse();
    expect(service.getAlertSignalsByCommittee).toHaveBeenCalledTimes(2);
  });

  it('keeps the error toast when the upload fails', () => {
    service.bulkUpdate.and.returnValue(throwError(() => new Error('boom')));

    upload();

    expect(toast.error).toHaveBeenCalledOnceWith('Error al procesar el archivo');
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it('reports upload progress without showing any toast', () => {
    service.bulkUpdate.and.returnValue(
      of<HttpProgressEvent>({ type: HttpEventType.UploadProgress, loaded: 1, total: 2 }),
    );

    const component = upload();

    expect(component.uploadProgress()).toBe(50);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warn).not.toHaveBeenCalled();
  });
});
