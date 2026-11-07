import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { WorkspaceStore } from '../../../state/workspace.store';

@Component({
  selector: 'app-discussions-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '',
})
export class DiscussionsShellComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly workspaceStore = inject(WorkspaceStore);

  ngOnInit(): void {
    const workspace = this.workspaceStore.selectedWorkspace();
    if (workspace) {
      void this.router.navigate(['/w', workspace.id, 'discussions']);
    } else {
      void this.router.navigate(['/workspaces']);
    }
  }
}
