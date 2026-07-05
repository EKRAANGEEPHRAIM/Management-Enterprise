import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { pipe, switchMap, tap } from 'rxjs';
import {
  CreateWorkspacePayload,
  Workspace,
  WorkspaceMember,
  WorkspacesService,
} from '../services/workspaces.service';

export interface WorkspacesState {
  workspaces: Workspace[];
  selected: Workspace | null;
  members: WorkspaceMember[];
  loading: boolean;
  error: string | null;
}

const initialState: WorkspacesState = {
  workspaces: [],
  selected: null,
  members: [],
  loading: false,
  error: null,
};

export const WorkspacesStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((state) => ({
    count: computed(() => state.workspaces().length),
  })),
  withMethods((store, service = inject(WorkspacesService)) => ({
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() =>
          service.list().pipe(
            tapResponse({
              next: (workspaces) => patchState(store, { workspaces, loading: false }),
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Failed to load workspaces';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    create: rxMethod<CreateWorkspacePayload>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((payload) =>
          service.create(payload).pipe(
            tapResponse({
              next: (workspace) =>
                patchState(store, (state) => ({
                  workspaces: [...state.workspaces, workspace],
                  loading: false,
                })),
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Failed to create workspace';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    select(workspace: Workspace) {
      patchState(store, { selected: workspace });
    },

    clearError() {
      patchState(store, { error: null });
    },
  }))
);
