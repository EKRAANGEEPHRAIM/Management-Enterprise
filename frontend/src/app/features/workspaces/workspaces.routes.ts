import { Routes } from '@angular/router';

export const WORKSPACES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/workspace-list/workspace-list.component').then((m) => m.WorkspaceListComponent),
  },
  {
    path: ':workspaceId',
    loadChildren: () => import('../boards/boards.routes').then((m) => m.BOARDS_ROUTES),
  },
];
