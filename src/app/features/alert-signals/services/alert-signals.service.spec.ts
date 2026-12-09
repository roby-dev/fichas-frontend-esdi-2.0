import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { AlertSignalsService } from './alert-signals.service';

describe('AlertSignalsService', () => {
  const children = `${environment.apiUrl}/api/v1/children`;

  let service: AlertSignalsService;
  let ctrl: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AlertSignalsService);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('uploads the Excel file to the children import endpoint', () => {
    const file = new File(['x'], 'children.xlsx');

    service.bulkUpdate({ file, committeeId: '315' }).subscribe();

    const req = ctrl.expectOne(`${children}/import-excel`);
    expect(req.request.method).toBe('POST');
    const body = req.request.body as FormData;
    expect(body.get('file')).toBe(file);
    expect(body.get('committeeId')).toBe('315');
    req.flush({ ok: true, message: '', data: [], summary: null });
  });

  it('reads the alert signals of the current user', () => {
    service.getAlertSignals().subscribe();

    const req = ctrl.expectOne(`${children}/alert-signals`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('reads the alert signals of one committee', () => {
    service.getAlertSignalsByCommittee('C-001').subscribe();

    const req = ctrl.expectOne(`${children}/alert-signals/committee/C-001`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});
