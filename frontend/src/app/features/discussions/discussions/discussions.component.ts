import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideMessageSquare, LucideBell } from '@lucide/angular';
import { WorkspaceStore } from '../../../state/workspace.store';

@Component({
  selector: 'app-discussions',
  standalone: true,
  imports: [CommonModule, LucideMessageSquare, LucideBell],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full flex flex-col items-center justify-center p-8 text-center">
      <div class="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
        <svg lucideMessageSquare class="w-8 h-8 text-blue-600"></svg>
      </div>
      <h2 class="text-xl font-semibold text-slate-900 mb-2">Discussions</h2>
      <p class="text-slate-500 max-w-sm mb-6">
        Les commentaires et notifications temps réel seront regroupés ici.
      </p>
      <button
        (click)="openChat()"
        class="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
      >
        <svg lucideBell class="w-4 h-4"></svg>
        Ouvrir l'assistant IA
      </button>
    </div>
  `,
})
export class DiscussionsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly workspaceStore = inject(WorkspaceStore);

  workspaceId: string | null = null;

  ngOnInit(): void {
    this.workspaceId = (this.route.parent?.snapshot.params['workspaceId'] as string) ?? null;
  }

  openChat(): void {
    const workspace = this.workspaceStore.selectedWorkspace();
    const id = this.workspaceId ?? workspace?.id;
    if (id) {
      void this.router.navigate(['/w', id, 'chat']);
    } else {
      void this.router.navigate(['/workspaces']);
    }
  }
}
