import { Injectable } from '@angular/core';
import { signal } from '@angular/core';
import type { Workspace } from '../core/models/workspace.models';

@Injectable({ providedIn: 'root' })
export class WorkspaceStore {
  readonly workspaces = signal<Workspace[]>([]);
  readonly selectedWorkspace = signal<Workspace | null>(null);
  readonly isLoading = signal<boolean>(false);

  setWorkspaces(workspaces: Workspace[]): void {
    this.workspaces.set(workspaces);
  }

  select(workspace: Workspace | null): void {
    this.selectedWorkspace.set(workspace);
  }
}
