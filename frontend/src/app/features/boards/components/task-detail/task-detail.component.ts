import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { pipe, switchMap } from 'rxjs';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmDialogService, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmScrollArea } from '@spartan-ng/helm/scroll-area';
import { Comment, CommentsService } from '../../services/comments.service';
import { Task } from '../../services/tasks.service';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [FormsModule, DatePipe, HlmButtonImports, HlmCardImports, HlmDialogImports, HlmInputImports, HlmScrollArea],
  template: `
    <div class="w-[600px] max-w-full p-6">
      <h2 class="text-xl font-bold mb-2">{{ task()?.title }}</h2>
      <p class="text-muted-foreground mb-6">{{ task()?.description ?? 'Pas de description' }}</p>

      <div class="flex gap-2 mb-4">
        <input hlmInput class="flex-1" type="text" [(ngModel)]="newComment" placeholder="Ajouter un commentaire..." />
        <button hlmBtn (click)="addComment()" [disabled]="!newComment()">Envoyer</button>
      </div>

      <div hlmScrollArea class="h-64">
        <div class="space-y-3">
          @for (comment of comments(); track comment.id) {
            <div class="bg-muted/50 rounded-md p-3">
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-medium">{{ comment.author.email }}</span>
                <span class="text-xs text-muted-foreground">{{ comment.createdAt | date: 'short' }}</span>
              </div>
              <p class="text-sm">{{ comment.content }}</p>
            </div>
          } @empty {
            <p class="text-sm text-muted-foreground">Aucun commentaire.</p>
          }
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskDetailComponent {
  readonly commentsService = inject(CommentsService);
  readonly dialogService = inject(HlmDialogService);
  private readonly context = injectBrnDialogContext<{ task: Task }>({ optional: true });

  task = signal<Task | null>(this.context?.task ?? null);
  newComment = signal('');
  comments = signal<Comment[]>([]);

  private readonly loadComments = rxMethod<string>(
    pipe(
      switchMap((taskId) =>
        this.commentsService.list(taskId).pipe(
          tapResponse({
            next: (comments) => this.comments.set(comments),
            error: () => this.comments.set([]),
          })
        )
      )
    )
  );

  private readonly createComment = rxMethod<{ taskId: string; content: string }>(
    pipe(
      switchMap((payload) =>
        this.commentsService.create(payload).pipe(
          tapResponse({
            next: (comment) => {
              this.comments.update((list) => [...list, comment]);
              this.newComment.set('');
            },
            error: () => {},
          })
        )
      )
    )
  );

  constructor() {
    effect(() => {
      const task = this.task();
      if (task) {
        this.loadComments(task.id);
      }
    });
  }

  addComment() {
    const task = this.task();
    const content = this.newComment().trim();
    if (!task || !content) return;
    this.createComment({ taskId: task.id, content });
  }
}
