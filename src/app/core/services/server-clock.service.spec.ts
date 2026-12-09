import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { ServerClockService } from './server-clock.service';

describe('ServerClockService', () => {
  const url = `${environment.apiUrl}/api/v1/server-time`;
  let service: ServerClockService;
  let http: HttpTestingController;

  const setDeviceClock = (iso: string) => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(iso));
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ServerClockService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    jasmine.clock().uninstall();
  });

  it('uses the device clock in Lima time until it is synchronised', () => {
    setDeviceClock('2025-01-07T03:30:00Z');

    expect(service.today()).toBe('2025-01-06');
    expect(service.year()).toBe(2025);
    expect(service.month()).toBe(1);
  });

  it('follows the server instant when the device clock is wrong', () => {
    setDeviceClock('2030-06-15T12:00:00Z');
    service.sync().subscribe();
    http.expectOne(url).flush({
      instant: '2025-01-07T16:00:00.000Z',
      timeZone: 'America/Lima',
      date: '2025-01-07',
      time: '11:00',
    });

    expect(service.today()).toBe('2025-01-07');
    expect(service.year()).toBe(2025);
    expect(service.month()).toBe(1);
  });

  it('keeps advancing with the device clock after synchronising', () => {
    setDeviceClock('2030-06-15T12:00:00Z');
    service.sync().subscribe();
    http.expectOne(url).flush({
      instant: '2025-01-07T04:59:00.000Z',
      timeZone: 'America/Lima',
      date: '2025-01-06',
      time: '23:59',
    });
    expect(service.today()).toBe('2025-01-06');

    jasmine.clock().tick(2 * 60 * 1000);

    expect(service.today()).toBe('2025-01-07');
  });

  it('computes the month in the Lima calendar across a year boundary', () => {
    setDeviceClock('2026-01-01T03:00:00Z');

    expect(service.today()).toBe('2025-12-31');
    expect(service.year()).toBe(2025);
    expect(service.month()).toBe(12);
  });

  it('keeps working with the device clock when the request fails', () => {
    setDeviceClock('2025-01-07T15:00:00Z');
    let failed = false;
    service.sync().subscribe({ error: () => (failed = true) });
    http.expectOne(url).flush({}, { status: 500, statusText: 'Server Error' });

    expect(failed).toBeFalse();
    expect(service.today()).toBe('2025-01-07');
  });
});
