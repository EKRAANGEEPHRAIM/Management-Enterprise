import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, Observable, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import type { AuthResponse } from '../models/auth.models';

/** Renouvellement en cours, partagé par toutes les requêtes qui reçoivent un 401 en même temps */
let refreshInFlight: Observable<AuthResponse> | null = null;

const withToken = (req: HttpRequest<unknown>): HttpRequest<unknown> => {
  const token = localStorage.getItem('access_token');
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
};

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('http')) return next(req);

  const authService = inject(AuthService);

  return next(withToken(req)).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthCall = req.url.includes('/auth/');
      if (error.status !== 401 || isAuthCall || !localStorage.getItem('refresh_token')) {
        return throwError(() => error);
      }

      // Jeton d'accès expiré (15 min) : on le renouvelle une fois, puis on rejoue la requête
      refreshInFlight ??= authService.refresh().pipe(shareReplay(1));
      return refreshInFlight.pipe(
        switchMap(() => {
          refreshInFlight = null;
          return next(withToken(req));
        }),
        catchError((refreshError: unknown) => {
          refreshInFlight = null;
          authService.logout();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
