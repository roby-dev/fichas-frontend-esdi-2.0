import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface ServerTime {
  instant: string;
  timeZone: string;
  date: string;
  time: string;
}

const DEFAULT_TIME_ZONE = 'America/Lima';

/**
 * Entrega la fecha de hoy según el servidor para no depender del reloj del dispositivo.
 */
@Injectable({ providedIn: 'root' })
export class ServerClockService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/api/v1/server-time`;
  private offsetMs = 0;
  private timeZone = DEFAULT_TIME_ZONE;

  /**
   * Consulta la hora del servidor y guarda la diferencia con el reloj del dispositivo.
   */
  sync(): Observable<ServerTime | null> {
    return this.http.get<ServerTime>(this.url).pipe(
      tap((serverTime) => {
        this.offsetMs = new Date(serverTime.instant).getTime() - Date.now();
        this.timeZone = serverTime.timeZone;
      }),
      catchError(() => of(null)),
    );
  }

  /**
   * Devuelve la fecha de hoy en formato YYYY-MM-DD.
   */
  today(): string {
    const { year, month, day } = this.parts();
    return `${year}-${month}-${day}`;
  }

  /**
   * Devuelve el año actual.
   */
  year(): number {
    return Number(this.parts().year);
  }

  /**
   * Devuelve el mes actual de 1 a 12.
   */
  month(): number {
    return Number(this.parts().month);
  }

  private parts(): { year: string; month: string; day: string } {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: this.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const values = new Map(
      formatter.formatToParts(new Date(Date.now() + this.offsetMs)).map((p) => [p.type, p.value]),
    );
    return {
      year: values.get('year') ?? '',
      month: values.get('month') ?? '',
      day: values.get('day') ?? '',
    };
  }
}
