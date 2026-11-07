import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  OnInit,
  signal,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import { LucideBarChart3, LucideLayoutGrid, LucideListTodo, LucideUsers } from '@lucide/angular';
import { BoardService } from '../../../core/services/board.service';
import { TaskService } from '../../../core/services/task.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import type { Board, Task } from '../../../core/models/board.models';
import type { WorkspaceMember } from '../../../core/models/workspace.models';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, LucideLayoutGrid, LucideListTodo, LucideUsers, LucideBarChart3],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full overflow-y-auto custom-scrollbar p-6">
      <div class="max-w-5xl mx-auto">
        <header class="mb-6">
          <h1 class="text-2xl font-semibold text-white">Tableau de bord</h1>
          <p class="text-zinc-400 text-sm mt-1">Vue d’ensemble de l’espace</p>
        </header>

        @if (loading()) {
          <div class="text-center text-zinc-500 py-12">Chargement...</div>
        } @else {
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div class="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <div class="flex items-center gap-3 mb-3">
                <div
                  class="h-9 w-9 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400"
                >
                  <svg lucideLayoutGrid class="w-5 h-5"></svg>
                </div>
                <span class="text-sm text-zinc-400">Projets clients</span>
              </div>
              <p class="text-2xl font-semibold text-white">{{ boards().length }}</p>
            </div>

            <div class="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <div class="flex items-center gap-3 mb-3">
                <div
                  class="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"
                >
                  <svg lucideListTodo class="w-5 h-5"></svg>
                </div>
                <span class="text-sm text-zinc-400">Tâches</span>
              </div>
              <p class="text-2xl font-semibold text-white">{{ tasks().length }}</p>
            </div>

            <div class="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <div class="flex items-center gap-3 mb-3">
                <div
                  class="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400"
                >
                  <svg lucideUsers class="w-5 h-5"></svg>
                </div>
                <span class="text-sm text-zinc-400">Membres</span>
              </div>
              <p class="text-2xl font-semibold text-white">{{ members().length }}</p>
            </div>

            <div class="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <div class="flex items-center gap-3 mb-3">
                <div
                  class="h-9 w-9 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400"
                >
                  <svg lucideBarChart3 class="w-5 h-5"></svg>
                </div>
                <span class="text-sm text-zinc-400">En retard</span>
              </div>
              <p class="text-2xl font-semibold" [class]="overdueTasks() ? 'text-red-400' : 'text-white'">{{ overdueTasks() }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <h3 class="text-sm font-medium text-white mb-4">Tâches par priorité</h3>
              <canvas #priorityChart class="w-full h-64"></canvas>
            </div>

            <div class="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <h3 class="text-sm font-medium text-white mb-4">Tâches par projet</h3>
              <canvas #boardChart class="w-full h-64"></canvas>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit, AfterViewInit {
  @ViewChild('priorityChart') priorityChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('boardChart') boardChartRef!: ElementRef<HTMLCanvasElement>;

  readonly boards = signal<Board[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly members = signal<WorkspaceMember[]>([]);
  readonly loading = signal(true);
  readonly workspaceId = signal<string>('');

  constructor(
    private readonly route: ActivatedRoute,
    private readonly boardService: BoardService,
    private readonly taskService: TaskService,
    private readonly workspaceService: WorkspaceService,
  ) {}

  /** Tâches échues hors dernière colonne de leur projet (considérée comme « terminé ») */
  readonly overdueTasks = computed(() => {
    const doneColumn = new Map(
      this.boards().map((board) => {
        const columns = [...(board.columns ?? [])].sort((a, b) => a.position - b.position);
        return [board.id, columns.at(-1)?.id];
      }),
    );
    const now = Date.now();
    return this.tasks().filter(
      (task) => !!task.dueDate && new Date(task.dueDate).getTime() < now && doneColumn.get(task.boardId) !== task.columnId,
    ).length;
  });

  ngOnInit(): void {
    const workspaceId =
      (this.route.snapshot.params['workspaceId'] as string) ??
      (this.route.parent?.snapshot.params['workspaceId'] as string);
    if (workspaceId) {
      this.workspaceId.set(workspaceId);
      this.loadData(workspaceId);
    }
  }

  ngAfterViewInit(): void {
    if (!this.loading()) {
      this.renderCharts();
    }
  }

  private loadData(workspaceId: string): void {
    this.loading.set(true);
    this.boardService.findAll(workspaceId).subscribe({
      next: (boards) => {
        this.boards.set(boards);
        const taskRequests = boards.map((b) => this.taskService.findAll(b.id));
        this.workspaceService.findMembers(workspaceId).subscribe({
          next: (members) => this.members.set(members),
        });
        if (taskRequests.length === 0) {
          this.tasks.set([]);
          this.loading.set(false);
          setTimeout(() => this.renderCharts());
        } else {
          forkJoin(taskRequests).subscribe({
            next: (tasksPerBoard) => {
              this.tasks.set(tasksPerBoard.flat());
              this.loading.set(false);
              setTimeout(() => this.renderCharts());
            },
            error: () => {
              this.loading.set(false);
            },
          });
        }
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private renderCharts(): void {
    const priorityCanvas = this.priorityChartRef?.nativeElement;
    const boardCanvas = this.boardChartRef?.nativeElement;
    if (!priorityCanvas || !boardCanvas) return;

    const tasks = this.tasks();

    const countsByPriority = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      URGENT: 0,
    };
    for (const task of tasks) {
      countsByPriority[task.priority]++;
    }

    new Chart(priorityCanvas, {
      type: 'bar',
      data: {
        labels: ['Basse', 'Moyenne', 'Haute', 'Urgente'],
        datasets: [
          {
            label: 'Tâches',
            data: [
              countsByPriority.LOW,
              countsByPriority.MEDIUM,
              countsByPriority.HIGH,
              countsByPriority.URGENT,
            ],
            backgroundColor: ['#60a5fa', '#facc15', '#fb923c', '#f87171'],
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            ticks: { color: '#a1a1aa' },
            grid: { color: '#27272a' },
          },
          y: {
            ticks: { color: '#a1a1aa' },
            grid: { color: '#27272a' },
            beginAtZero: true,
          },
        },
      },
    });

    const countsByBoard = new Map<string, number>();
    for (const task of tasks) {
      countsByBoard.set(task.boardId, (countsByBoard.get(task.boardId) ?? 0) + 1);
    }

    const boardNames = this.boards().map((b) => b.name);
    const boardData = this.boards().map((b) => countsByBoard.get(b.id) ?? 0);

    new Chart(boardCanvas, {
      type: 'doughnut',
      data: {
        labels: boardNames,
        datasets: [
          {
            data: boardData,
            backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { color: '#a1a1aa' },
          },
        },
      },
    });
  }
}
