import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guards';

export const routes: Routes = [
  // Page publique de présentation ; l'application commence à /workspaces
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent),
  },
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      { path: 'login', loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) },
      { path: 'register', loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent) },
      { path: '', redirectTo: 'login', pathMatch: 'full' },
    ],
  },
  {
    path: 'workspaces',
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./features/workspaces/workspace-list/workspace-list.component').then(m => m.WorkspaceListComponent) },
    ],
  },
  {
    path: 'tasks',
    canActivate: [authGuard],
    loadComponent: () => import('./features/tasks/task-shell/task-shell.component').then(m => m.TaskShellComponent),
  },
  {
    path: 'ai',
    canActivate: [authGuard],
    loadComponent: () => import('./features/ai/ai-shell/ai-shell.component').then(m => m.AiShellComponent),
  },
  {
    path: 'discussions',
    canActivate: [authGuard],
    loadComponent: () => import('./features/discussions/discussions-shell/discussions-shell.component').then(m => m.DiscussionsShellComponent),
  },
  {
    path: 'w',
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: '/workspaces', pathMatch: 'full' },
      {
        path: ':workspaceId',
        children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          { path: 'dashboard', loadComponent: () => import('./features/workspaces/dashboard/dashboard.component').then(m => m.DashboardComponent) },
          { path: 'boards', loadComponent: () => import('./features/boards/board-list/board-list.component').then(m => m.BoardListComponent) },
          { path: 'boards/:boardId', loadComponent: () => import('./features/boards/kanban/kanban.component').then(m => m.KanbanComponent) },
          { path: 'tasks', redirectTo: 'boards', pathMatch: 'full' },
          { path: 'members', loadComponent: () => import('./features/workspaces/members/members.component').then(m => m.MembersComponent) },
          { path: 'chat', loadComponent: () => import('./features/chat/ai-chat/ai-chat.component').then(m => m.AiChatComponent) },
          { path: 'discussions', loadComponent: () => import('./features/discussions/discussions/discussions.component').then(m => m.DiscussionsComponent) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '/workspaces' },
];
