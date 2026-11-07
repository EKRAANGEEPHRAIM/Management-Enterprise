import { Component, OnInit, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideCalendarDays,
  LucideDownload,
  LucideLayoutGrid,
  LucidePlus,
  LucideTrash2,
} from '@lucide/angular';
import { BoardService } from '../../../core/services/board.service';
import { TaskService } from '../../../core/services/task.service';
import { BoardStore } from '../../../state/board.store';
import type { User } from '../../../core/models/auth.models';
import type { Board, Column, Task, TaskPriority } from '../../../core/models/board.models';

interface ColumnWithTasks extends Column {
  tasks: Task[];
}

@Component({
  selector: 'app-kanban',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideCalendarDays,
    LucideDownload,
    LucideLayoutGrid,
    LucidePlus,
    LucideTrash2,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full flex flex-col overflow-hidden bg-bg-base">
      <!-- En-tête du projet -->
      <header class="flex-shrink-0 px-6 py-5 border-b border-border-subtle">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <p class="text-xs font-semibold uppercase tracking-wider text-indigo-400">Projet client</p>
            <h1 class="mt-1 text-2xl font-bold text-white truncate">{{ board()?.name ?? 'Projet' }}</h1>
            @if (board()?.description) {
              <p class="mt-1 max-w-3xl text-sm text-zinc-400">{{ board()?.description }}</p>
            }
          </div>
          <div class="flex items-center gap-2">
            <button
              (click)="exportCsv()"
              [disabled]="!tasks().length"
              class="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border-subtle bg-bg-surface text-sm font-medium text-zinc-300 hover:text-white hover:border-zinc-600 disabled:opacity-40 transition"
            >
              <svg lucideDownload class="w-4 h-4"></svg>
              Exporter (CSV)
            </button>
            <button
              (click)="showColumnForm.set(true)"
              class="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border-subtle bg-bg-surface text-sm font-medium text-zinc-300 hover:text-white hover:border-zinc-600 transition"
            >
              <svg lucideLayoutGrid class="w-4 h-4"></svg>
              Nouvelle colonne
            </button>
            <button
              (click)="openCreateTask()"
              [disabled]="!columns().length"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 text-sm font-semibold text-bg-card hover:bg-indigo-400 disabled:opacity-40 transition"
            >
              <svg lucidePlus class="w-4 h-4"></svg>
              Nouvelle tâche
            </button>
          </div>
        </div>

        @if (!loading()) {
          <div class="mt-4 flex flex-wrap gap-4 text-xs text-zinc-400">
            <span>{{ tasks().length }} tâches</span>
            @if (overdueCount()) {
              <span class="text-red-400">{{ overdueCount() }} en retard</span>
            }
            @if (urgentCount()) {
              <span class="text-indigo-300">{{ urgentCount() }} urgente(s)</span>
            }
          </div>
        }
      </header>

      <!-- Colonnes -->
      <div class="flex-1 overflow-x-auto overflow-y-hidden p-6 custom-scrollbar">
        @if (loading()) {
          <div class="h-full flex items-center justify-center text-zinc-500">Chargement du projet…</div>
        } @else if (!columnsWithTasks().length) {
          <div class="h-full flex flex-col items-center justify-center text-center">
            <p class="text-white font-medium">Ce projet n'a pas encore de colonne.</p>
            <p class="mt-1 text-sm text-zinc-500">Créez par exemple « À faire », « En cours », « En revue client », « Terminé ».</p>
            <button (click)="showColumnForm.set(true)" class="mt-4 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-bg-card hover:bg-indigo-400">Créer une colonne</button>
          </div>
        } @else {
          <div class="flex h-full gap-4 min-w-max items-start">
            @for (column of columnsWithTasks(); track column.id) {
              <div class="w-80 flex flex-col max-h-full rounded-2xl bg-bg-surface border border-border-subtle">
                <div class="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-2.5 h-2.5 shrink-0 rounded-full" [style.background-color]="column.color ?? '#71717a'"></span>
                    <h3 class="text-sm font-semibold text-white truncate">{{ column.name }}</h3>
                    <span class="text-xs font-medium text-zinc-400 bg-bg-card px-2 py-0.5 rounded-full">{{ column.tasks.length }}</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <button
                      (click)="openCreateTaskForColumn(column.id)"
                      class="p-1.5 rounded-lg text-zinc-500 hover:bg-bg-card hover:text-white transition"
                      aria-label="Ajouter une tâche"
                    >
                      <svg lucidePlus class="w-4 h-4"></svg>
                    </button>
                    <button
                      (click)="deleteColumn(column.id)"
                      class="p-1.5 rounded-lg text-zinc-500 hover:bg-bg-card hover:text-red-400 transition"
                      aria-label="Supprimer la colonne"
                    >
                      <svg lucideTrash2 class="w-4 h-4"></svg>
                    </button>
                  </div>
                </div>

                <div
                  class="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar min-h-24"
                  (dragover)="onDragOver($event)"
                  (drop)="onDrop($event, column.id)"
                >
                  @for (task of column.tasks; track task.id) {
                    <div
                      draggable="true"
                      (dragstart)="onDragStart($event, task.id)"
                      (click)="openEditTask(task)"
                      class="rounded-xl border border-border-subtle bg-bg-card p-3.5 hover:border-indigo-500/50 transition cursor-grab active:cursor-grabbing"
                    >
                      <div class="flex items-start justify-between gap-2">
                        <h4 class="text-sm font-medium text-zinc-100 leading-snug">{{ task.title }}</h4>
                        <span class="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full" [class]="priorityClass(task.priority)">
                          {{ priorityLabel(task.priority) }}
                        </span>
                      </div>
                      @if (task.description) {
                        <p class="mt-1.5 text-xs text-zinc-500 line-clamp-2">{{ task.description }}</p>
                      }
                      <div class="mt-3 flex items-center justify-between">
                        <div class="flex items-center gap-1.5 text-xs" [class]="isOverdue(task) ? 'text-red-400' : 'text-zinc-500'">
                          <svg lucideCalendarDays class="w-3.5 h-3.5"></svg>
                          <span>
                            @if (task.dueDate) {
                              {{ task.dueDate | date: 'd MMM' }}@if (isOverdue(task)) { · en retard }
                            } @else {
                              Sans échéance
                            }
                          </span>
                        </div>
                        @if (task.assignees.length) {
                          <div class="flex -space-x-1.5">
                            @for (user of task.assignees.slice(0, 3); track user.id) {
                              <div
                                class="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-200 flex items-center justify-center text-[10px] font-semibold border-2 border-bg-card"
                                [title]="user.name"
                              >
                                {{ userInitials(user) }}
                              </div>
                            }
                          </div>
                        }
                      </div>
                    </div>
                  } @empty {
                    <p class="py-6 text-center text-xs text-zinc-600">Glissez une tâche ici</p>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>

    @if (showColumnForm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <form
          [formGroup]="columnForm"
          (ngSubmit)="createColumn()"
          class="w-full max-w-sm rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-2xl"
        >
          <h3 class="text-lg font-semibold text-white mb-4">Nouvelle colonne</h3>
          <input
            formControlName="name"
            type="text"
            placeholder="Ex. : En revue client"
            class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
          />
          <div class="flex justify-end gap-2">
            <button type="button" (click)="showColumnForm.set(false)" class="rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition">
              Annuler
            </button>
            <button
              type="submit"
              [disabled]="columnForm.invalid || creatingColumn()"
              class="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-bg-card hover:bg-indigo-400 disabled:opacity-50 transition"
            >
              Créer
            </button>
          </div>
        </form>
      </div>
    }

    @if (showTaskForm()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <form
          [formGroup]="taskForm"
          (ngSubmit)="isEditMode() ? updateTask() : createTask()"
          class="w-full max-w-md rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-2xl"
        >
          <h3 class="text-lg font-semibold text-white mb-4">
            {{ isEditMode() ? 'Modifier la tâche' : 'Nouvelle tâche' }}
          </h3>
          <div class="space-y-3">
            <input
              formControlName="title"
              type="text"
              placeholder="Titre de la tâche"
              class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <textarea
              formControlName="description"
              rows="3"
              placeholder="Description (facultative)"
              class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            ></textarea>
            <div class="grid grid-cols-2 gap-3">
              <label class="block">
                <span class="mb-1 block text-xs font-medium text-zinc-400">Priorité</span>
                <select formControlName="priority" class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="LOW">Basse</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                  <option value="URGENT">Urgente</option>
                </select>
              </label>
              <label class="block">
                <span class="mb-1 block text-xs font-medium text-zinc-400">Échéance</span>
                <input formControlName="dueDate" type="date" class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </label>
            </div>
            <label class="block">
              <span class="mb-1 block text-xs font-medium text-zinc-400">Colonne</span>
              <select formControlName="columnId" class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
                @for (column of columns(); track column.id) {
                  <option [value]="column.id">{{ column.name }}</option>
                }
              </select>
            </label>
          </div>
          <div class="mt-6 flex justify-between items-center">
            @if (isEditMode()) {
              <button
                type="button"
                (click)="deleteTask()"
                [disabled]="deletingTask()"
                class="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20 transition disabled:opacity-50"
              >
                Supprimer
              </button>
            } @else {
              <div></div>
            }
            <div class="flex gap-2">
              <button type="button" (click)="closeTaskForm()" class="rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition">
                Annuler
              </button>
              <button
                type="submit"
                [disabled]="taskForm.invalid || savingTask()"
                class="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-bg-card hover:bg-indigo-400 disabled:opacity-50 transition"
              >
                {{ isEditMode() ? 'Enregistrer' : 'Créer' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    }
  `,
})
export class KanbanComponent implements OnInit {
  readonly boardId = signal<string>('');
  readonly workspaceId = signal<string>('');
  readonly board = signal<Board | null>(null);
  readonly columns = signal<Column[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly loading = signal(true);

  readonly showColumnForm = signal(false);
  readonly creatingColumn = signal(false);
  readonly columnForm: FormGroup;

  readonly showTaskForm = signal(false);
  readonly isEditMode = signal(false);
  readonly savingTask = signal(false);
  readonly deletingTask = signal(false);
  readonly deletingColumnId = signal<string | null>(null);
  readonly editingTaskId = signal<string | null>(null);
  readonly taskForm: FormGroup;

  readonly draggedTaskId = signal<string | null>(null);

  readonly columnsWithTasks = signal<ColumnWithTasks[]>([]);

  /** Tâches non terminées dont l'échéance est passée (la dernière colonne = terminé) */
  readonly overdueCount = computed(() => this.tasks().filter((task) => this.isOverdue(task)).length);
  readonly urgentCount = computed(() => this.tasks().filter((task) => task.priority === 'URGENT' && !this.isDone(task)).length);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly fb: FormBuilder,
    private readonly boardService: BoardService,
    private readonly taskService: TaskService,
    private readonly boardStore: BoardStore,
  ) {
    this.columnForm = this.fb.group({
      name: ['', Validators.required],
    });

    this.taskForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      priority: ['MEDIUM'],
      dueDate: [''],
      columnId: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    const workspaceId = this.route.parent?.snapshot.params['workspaceId'] as string;
    const boardId = this.route.snapshot.params['boardId'] as string;
    this.workspaceId.set(workspaceId);
    this.boardId.set(boardId);
    this.loadBoard(boardId);
  }

  private loadBoard(boardId: string): void {
    this.loading.set(true);
    this.boardService.findOne(boardId).subscribe({
      next: (board) => {
        this.board.set(board);
        this.columns.set(board.columns ?? []);
        this.boardStore.setBoard(board);
        this.loadTasks(boardId);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private loadTasks(boardId: string): void {
    this.taskService.findAll(boardId).subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.buildColumnsWithTasks();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private buildColumnsWithTasks(): void {
    const tasksByColumn = new Map<string, Task[]>();
    for (const task of this.tasks()) {
      const list = tasksByColumn.get(task.columnId) ?? [];
      list.push(task);
      tasksByColumn.set(task.columnId, list);
    }

    const columnsWithTasks: ColumnWithTasks[] = this.columns().map((column) => ({
      ...column,
      tasks: (tasksByColumn.get(column.id) ?? []).sort((a, b) => a.position - b.position),
    }));

    this.columnsWithTasks.set(columnsWithTasks);
  }

  createColumn(): void {
    if (this.columnForm.invalid) return;
    this.creatingColumn.set(true);
    this.boardService.createColumn(this.boardId(), this.columnForm.value).subscribe({
      next: (column) => {
        this.creatingColumn.set(false);
        this.showColumnForm.set(false);
        this.columns.update((cols) => [...cols, column]);
        this.buildColumnsWithTasks();
        this.columnForm.reset();
      },
      error: () => {
        this.creatingColumn.set(false);
      },
    });
  }

  openCreateTask(): void {
    this.isEditMode.set(false);
    this.editingTaskId.set(null);
    this.taskForm.reset({ priority: 'MEDIUM' });
    this.showTaskForm.set(true);
  }

  openCreateTaskForColumn(columnId: string): void {
    this.openCreateTask();
    if (columnId) {
      this.taskForm.patchValue({ columnId });
    }
  }

  openEditTask(task: Task): void {
    this.isEditMode.set(true);
    this.editingTaskId.set(task.id);
    this.taskForm.patchValue({
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      columnId: task.columnId,
    });
    this.showTaskForm.set(true);
  }

  closeTaskForm(): void {
    this.showTaskForm.set(false);
    this.isEditMode.set(false);
    this.editingTaskId.set(null);
    this.taskForm.reset({ priority: 'MEDIUM' });
  }

  createTask(): void {
    if (this.taskForm.invalid) return;
    const value = this.taskForm.value as {
      title: string;
      description: string;
      priority: TaskPriority;
      columnId: string;
      dueDate?: string;
    };
    this.savingTask.set(true);
    this.taskService
      .create({
        boardId: this.boardId(),
        columnId: value.columnId,
        title: value.title,
        description: value.description,
        priority: value.priority,
        dueDate: value.dueDate ? new Date(value.dueDate).toISOString() : null,
        position: 9999,
      })
      .subscribe({
        next: (task) => {
          this.savingTask.set(false);
          this.closeTaskForm();
          this.tasks.update((t) => [...t, task]);
          this.buildColumnsWithTasks();
        },
        error: () => {
          this.savingTask.set(false);
        },
      });
  }

  updateTask(): void {
    const taskId = this.editingTaskId();
    if (this.taskForm.invalid || !taskId) return;

    const value = this.taskForm.value as {
      title: string;
      description: string;
      priority: TaskPriority;
      columnId: string;
      dueDate?: string;
    };
    this.savingTask.set(true);

    const payload = {
      title: value.title,
      description: value.description || null,
      priority: value.priority,
      dueDate: value.dueDate ? new Date(value.dueDate).toISOString() : null,
    };

    this.taskService.update(taskId, payload).subscribe({
      next: (updated) => {
        const original = this.tasks().find((t) => t.id === taskId);
        if (original && original.columnId !== value.columnId) {
          this.taskService.move(taskId, { columnId: value.columnId, position: 9999 }).subscribe({
            next: (moved) => {
              this.savingTask.set(false);
              this.closeTaskForm();
              this.tasks.update((tasks) => tasks.map((t) => (t.id === moved.id ? moved : t)));
              this.buildColumnsWithTasks();
            },
            error: () => {
              this.savingTask.set(false);
            },
          });
        } else {
          this.savingTask.set(false);
          this.closeTaskForm();
          this.tasks.update((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
          this.buildColumnsWithTasks();
        }
      },
      error: () => {
        this.savingTask.set(false);
      },
    });
  }

  deleteTask(): void {
    const taskId = this.editingTaskId();
    if (!taskId) return;
    this.deletingTask.set(true);
    this.taskService.remove(taskId).subscribe({
      next: () => {
        this.deletingTask.set(false);
        this.closeTaskForm();
        this.tasks.update((tasks) => tasks.filter((t) => t.id !== taskId));
        this.buildColumnsWithTasks();
      },
      error: () => {
        this.deletingTask.set(false);
      },
    });
  }

  deleteColumn(columnId: string): void {
    if (!confirm('Supprimer cette colonne et toutes ses tâches ?')) return;
    this.deletingColumnId.set(columnId);
    this.boardService.removeColumn(this.boardId(), columnId).subscribe({
      next: () => {
        this.deletingColumnId.set(null);
        this.columns.update((cols) => cols.filter((c) => c.id !== columnId));
        this.tasks.update((tasks) => tasks.filter((t) => t.columnId !== columnId));
        this.buildColumnsWithTasks();
      },
      error: () => {
        this.deletingColumnId.set(null);
      },
    });
  }

  onDragStart(event: DragEvent, taskId: string): void {
    this.draggedTaskId.set(taskId);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', taskId);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDrop(event: DragEvent, columnId: string): void {
    event.preventDefault();
    const taskId = this.draggedTaskId();
    if (!taskId) return;

    const task = this.tasks().find((t) => t.id === taskId);
    if (!task || task.columnId === columnId) {
      this.draggedTaskId.set(null);
      return;
    }

    const columnTasks = this.columnsWithTasks().find((c) => c.id === columnId)?.tasks ?? [];
    const newPosition = columnTasks.length;

    this.taskService.move(taskId, { columnId, position: newPosition }).subscribe({
      next: (updated) => {
        this.tasks.update((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
        this.buildColumnsWithTasks();
      },
      error: () => {
        this.draggedTaskId.set(null);
      },
    });

    this.draggedTaskId.set(null);
  }

  priorityClass(priority: TaskPriority): string {
    switch (priority) {
      case 'LOW':
        return 'bg-zinc-500/15 text-zinc-300';
      case 'MEDIUM':
        return 'bg-sky-500/15 text-sky-300';
      case 'HIGH':
        return 'bg-indigo-500/15 text-indigo-300';
      case 'URGENT':
        return 'bg-red-500/15 text-red-300';
    }
  }

  priorityLabel(priority: TaskPriority): string {
    return { LOW: 'Basse', MEDIUM: 'Moyenne', HIGH: 'Haute', URGENT: 'Urgente' }[priority];
  }

  /** La dernière colonne du projet est considérée comme « terminé » */
  private isDone(task: Task): boolean {
    const columns = this.columns();
    return columns.length > 0 && task.columnId === columns[columns.length - 1].id;
  }

  isOverdue(task: Task): boolean {
    return !!task.dueDate && new Date(task.dueDate).getTime() < Date.now() && !this.isDone(task);
  }

  /** Export des tâches du projet en CSV (séparateur « ; » pour Excel en français) */
  exportCsv(): void {
    const columnName = new Map(this.columns().map((column) => [column.id, column.name]));
    const escape = (value: string): string => `"${value.replace(/"/g, '""')}"`;
    const rows = [
      ['Tâche', 'Colonne', 'Priorité', 'Échéance', 'Assignée à', 'Description'],
      ...this.tasks().map((task) => [
        task.title,
        columnName.get(task.columnId) ?? '',
        this.priorityLabel(task.priority),
        task.dueDate ? task.dueDate.slice(0, 10) : '',
        task.assignees.map((user) => user.name).join(', '),
        task.description ?? '',
      ]),
    ];
    const csv = '﻿' + rows.map((row) => row.map(escape).join(';')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `${(this.board()?.name ?? 'projet').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  userInitials(user: User): string {
    return (user.name?.charAt(0) ?? user.email?.charAt(0) ?? 'U').toUpperCase();
  }
}
