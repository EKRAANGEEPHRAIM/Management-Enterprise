import { Injectable } from '@angular/core';
import { signal } from '@angular/core';
import type { User } from '../core/models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  readonly currentUser = signal<User | null>(null);
  readonly isAuthenticated = signal<boolean>(false);
  readonly isLoading = signal<boolean>(true);

  setUser(user: User | null): void {
    this.currentUser.set(user);
    this.isAuthenticated.set(!!user);
  }

  finishLoading(): void {
    this.isLoading.set(false);
  }
}
