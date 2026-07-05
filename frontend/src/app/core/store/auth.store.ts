import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { pipe, switchMap, tap } from 'rxjs';
import { AuthResponse, AuthService, LoginPayload, RegisterPayload, User } from '../services/auth.service';

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: localStorage.getItem('access_token'),
  refreshToken: localStorage.getItem('refresh_token'),
  loading: false,
  error: null,
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((state) => ({
    isAuthenticated: computed(() => !!state.accessToken()),
  })),
  withMethods((store, authService = inject(AuthService)) => ({
    login: rxMethod<LoginPayload>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((payload) =>
          authService.login(payload).pipe(
            tapResponse({
              next: (response: AuthResponse) => {
                localStorage.setItem('access_token', response.accessToken);
                localStorage.setItem('refresh_token', response.refreshToken);
                patchState(store, {
                  user: response.user,
                  accessToken: response.accessToken,
                  refreshToken: response.refreshToken,
                  loading: false,
                });
              },
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Login failed';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    register: rxMethod<RegisterPayload>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((payload) =>
          authService.register(payload).pipe(
            tapResponse({
              next: (response: AuthResponse) => {
                localStorage.setItem('access_token', response.accessToken);
                localStorage.setItem('refresh_token', response.refreshToken);
                patchState(store, {
                  user: response.user,
                  accessToken: response.accessToken,
                  refreshToken: response.refreshToken,
                  loading: false,
                });
              },
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Register failed';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    logout() {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      patchState(store, { user: null, accessToken: null, refreshToken: null, error: null });
    },

    setUser(user: User) {
      patchState(store, { user });
    },

    clearError() {
      patchState(store, { error: null });
    },
  }))
);
