import { Routes } from '@angular/router';

export const BOARDS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/board-list/board-list.component').then((m) => m.BoardListComponent),
  },
  {
    path: ':boardId',
    loadComponent: () =>
      import('./components/board-kanban/board-kanban.component').then((m) => m.BoardKanbanComponent),
  },
];
