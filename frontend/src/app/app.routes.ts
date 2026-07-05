import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/components/shell/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: 'workspaces',
        loadChildren: () => import('./features/workspaces/workspaces.routes').then((m) => m.WORKSPACES_ROUTES),
      },
      { path: '', redirectTo: 'workspaces', pathMatch: 'full' },
    ],
  },
];
