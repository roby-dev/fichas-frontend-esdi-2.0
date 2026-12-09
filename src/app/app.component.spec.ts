import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { ToastService } from './features/shared/components/toast/toast.service';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'fichas-frontend-2.0' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('fichas-frontend-2.0');
  });

  it('should render the router outlet and the snackbar', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
    expect(compiled.querySelector('app-snackbar')).not.toBeNull();
  });

  it('should mount the toast host so ToastService messages are visible', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-toast-host')).not.toBeNull();
  });

  it('should render a success toast shown through ToastService and remove it when closed', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const toasts = TestBed.inject(ToastService);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const id = toasts.success('Archivo procesado correctamente', undefined, { duration: 0 });
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Archivo procesado correctamente');
    expect(compiled.textContent).toContain('Éxito');

    toasts.remove(id);
    fixture.detectChanges();
    expect(compiled.textContent).not.toContain('Archivo procesado correctamente');
  });

  it('should not show the install sheet by default', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Instalar aplicación');
  });
});
