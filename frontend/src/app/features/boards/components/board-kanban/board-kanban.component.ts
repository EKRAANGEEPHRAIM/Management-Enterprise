import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmDialogService, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { BoardsStore } from '../../store/boards.store';
import { Task } from '../../services/tasks.service';
import { TaskDetailComponent } from '../task-detail/task-detail.component';

@Component({
  selector: 'app-board-kanban',
  standalone: true,
  imports: [FormsModule, HlmButtonImports, HlmCardImports, HlmDialogImports, HlmInputImports, HlmSkeleton],
  template: `
    <div class="p-6 h-full flex flex-col">
      <div class="flex items-center justify-between mb-4">
        <h1 class="text-2xl font-bold">{{ store.selectedBoard()?.name ?? 'Board' }}</h1>
        <div class="flex gap-2">
          <input hlmInput class="w-48" type="text" [(ngModel)]="newColumnName" placeholder="Nouvelle colonne" />
          <button hlmBtn (click)="addColumn()" [disabled]="!newColumnName()">+ Colonne</button>
        </div>
      </div>

      @if (store.error()) {
        <p class="text-sm text-destructive mb-4">{{ store.error() }}</p>
      }

      <div class="flex-1 overflow-x-auto">
        <div class="flex gap-4 h-full min-w-max">
          @for (column of store.columns(); track column.id) {
            <div
              class="w-72 flex flex-col bg-muted/50 rounded-lg p-3"
              (dragover)="onDragOver($event)"
              (drop)="onDrop($event, column.id)">
              <div class="flex items-center justify-between mb-3">
                <h3 class="font-semibold text-sm">{{ column.name }}</h3>
                <span class="text-xs text-muted-foreground">{{ store.tasksByColumn().get(column.id)?.length ?? 0 }}</span>
              </div>

              <div class="flex-1 overflow-y-auto space-y-2 mb-3">
                @for (task of store.tasksByColumn().get(column.id); track task.id) {
                  <div
                    class="bg-card border rounded-md p-3 shadow-sm cursor-move"
                    draggable="true"
                    (dragstart)="onDragStart($event, task.id)"
                    (click)="openTask(task)">
                    <p class="font-medium text-sm">{{ task.title }}</p>
                    @if (task.priority) {
                      <span class="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{{ task.priority }}</span>
                    }
                  </div>
                } @empty {
                  <div class="text-sm text-muted-foreground text-center py-4">Aucune tâche</div>
                }
              </div>

              <div class="flex gap-2">
                <input hlmInput class="flex-1 text-sm" type="text" [(ngModel)]="taskTitle[column.id]" placeholder="Nouvelle tâche" />
                <button hlmBtn variant="outline" size="sm" (click)="addTask(column.id)" [disabled]="!taskTitle[column.id]">+</button>
              </div>
            </div>
          } @empty {
            @if (store.loading()) {
              <div class="flex gap-4">
                @for (i of [1, 2, 3]; track i) {
                  <div hlmSkeleton class="w-72 h-96 rounded-lg"></div>
                }
              </div>
            } @else {
              <p class="text-muted-foreground">Ajoutez une colonne pour commencer.</p>
            }
          }
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardKanbanComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly dialogService = inject(HlmDialogService);
  readonly store = inject(BoardsStore);

  readonly newColumnName = signal('');
  readonly taskTitle: Record<string, string> = {};

  ngOnInit() {
    const boardId = this.route.snapshot.paramMap.get('boardId');
    if (boardId) {
      this.store.selectBoard(boardId);
    }
  }

  addColumn() {
    const boardId = this.store.selectedBoard()?.id;
    const name = this.newColumnName().trim();
    if (!boardId || !name) return;
    this.store.createColumn({ boardId, name, position: this.store.columns().length });
    this.newColumnName.set('');
  }

  addTask(columnId: string) {
    const boardId = this.store.selectedBoard()?.id;
    const title = this.taskTitle[columnId]?.trim();
    if (!boardId || !title) return;
    this.store.createTask({ boardId, columnId, title });
    this.taskTitle[columnId] = '';
  }

  openTask(task: Task) {
    this.dialogService.open(TaskDetailComponent, { context: { task } });
  }

  onDragStart(event: DragEvent, taskId: string) {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', taskId);
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDrop(event: DragEvent, columnId: string) {
    event.preventDefault();
    const taskId = event.dataTransfer?.getData('text/plain');
    if (!taskId) return;

    const tasksInColumn = this.store.tasksByColumn().get(columnId) ?? [];
    const position = tasksInColumn.length > 0 ? tasksInColumn[tasksInColumn.length - 1].position + 1 : 0;

    this.store.moveTask({ id: taskId, payload: { columnId, position } });
  }
}
