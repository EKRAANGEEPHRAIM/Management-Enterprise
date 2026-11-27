import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  signal,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import { BoardService } from '../../../core/services/board.service';
import { TaskService } from '../../../core/services/task.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import type { Board, Task } from '../../../core/models/board.models';
import type { WorkspaceMember } from '../../../core/models/workspace.models';
import { WorkspaceStore } from '../../../state/workspace.store';

const DAY_MS = 86_400_000;

Chart.register(...registerables);

/** Couleurs du « rapport du vendredi » pour les graphiques (Chart.js ne lit pas les variables CSS) */
const CHART = {
  ink: '#151515',
  ink2: '#3b3833',
  muted: '#6b675f',
  rule: '#bdb5a3',
  grid: '#e2dccf',
  press: '#c8211e',
  pressDeep: '#7d1512',
  sheet: '#fbfaf6',
} as const;
Chart.defaults.font.family = "'Public Sans', system-ui, sans-serif";

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full overflow-y-auto custom-scrollbar">
      <div class="mx-auto max-w-5xl px-6 py-8">
        <!-- Manchette : le point de la semaine, comme la une d'un bulletin -->
        <header class="rule-double pt-4">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <p class="kicker text-press">Le point de la semaine</p>
            <p class="kicker text-muted">Édition du {{ today }}</p>
          </div>
          <h1 class="mt-3 text-4xl leading-none text-ink sm:text-5xl">{{ workspaceName() }}</h1>
          <p class="mt-3 border-b border-ink pb-3 text-sm text-ink-2">
            {{ boards().length }} projet{{ boards().length > 1 ? 's' : '' }} clients ·
            {{ tasks().length }} tâche{{ tasks().length > 1 ? 's' : '' }} ·
            {{ members().length }} membre{{ members().length > 1 ? 's' : '' }} dans l'équipe
          </p>
        </header>

        @if (loading()) {
          <p class="py-12 text-center text-muted">Mise sous presse…</p>
        } @else {
          <div class="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <!-- À la une : ce qui est en retard -->
            <section>
              <p class="kicker text-muted">À la une</p>
              @if (overdueList().length) {
                <h2 class="mt-2 text-3xl leading-tight text-press">
                  {{ overdueList().length }} tâche{{ overdueList().length > 1 ? 's' : '' }} en retard
                </h2>
                <ul class="mt-4 divide-y divide-rule border-y border-rule">
                  @for (item of overdueList().slice(0, 5); track item.task.id) {
                    <li class="flex items-start justify-between gap-4 py-3">
                      <span class="min-w-0">
                        <span class="block font-semibold text-ink">{{ item.task.title }}</span>
                        <span class="block text-sm text-muted">
                          {{ item.board }}
                          @if (item.task.assignees.length) {
                            · {{ item.task.assignees[0].name }}
                          }
                        </span>
                      </span>
                      <span class="stamp-late shrink-0">{{ item.daysLate }} j de retard</span>
                    </li>
                  }
                </ul>
                @if (overdueList().length > 5) {
                  <p class="mt-3 text-sm text-muted">
                    … et {{ overdueList().length - 5 }} autre{{ overdueList().length - 5 > 1 ? 's' : '' }}, à voir dans les projets clients.
                  </p>
                }
              } @else {
                <h2 class="mt-2 text-3xl leading-tight text-ink">Aucun retard cette semaine.</h2>
                <p class="mt-2 text-ink-2">Toutes les échéances passées sont tenues. Le client sera content.</p>
              }
            </section>

            <!-- Les chiffres, en colonnes séparées par des filets -->
            <section>
              <p class="kicker text-muted">En chiffres</p>
              <dl class="mt-3 grid grid-cols-2 border-t-2 border-ink">
                @for (figure of figures(); track figure.label; let i = $index) {
                  <div class="border-b border-rule py-4" [class.border-l]="i % 2 === 1" [class.pl-4]="i % 2 === 1">
                    <dt class="text-sm text-muted">{{ figure.label }}</dt>
                    <dd class="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold leading-none"
                      [class]="figure.alert ? 'text-press' : 'text-ink'">{{ figure.value }}</dd>
                  </div>
                }
              </dl>
            </section>
          </div>

          <div class="mt-10 grid gap-8 border-t-2 border-ink pt-6 lg:grid-cols-2">
            <section>
              <p class="kicker text-muted">Les tâches par priorité</p>
              <div class="mt-4 h-64"><canvas #priorityChart></canvas></div>
            </section>
            <section class="lg:border-l lg:border-rule lg:pl-8">
              <p class="kicker text-muted">Les tâches par projet client</p>
              <div class="mt-4 h-64"><canvas #boardChart></canvas></div>
            </section>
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

  private readonly workspaceStore = inject(WorkspaceStore);

  readonly workspaceName = computed(() => this.workspaceStore.selectedWorkspace()?.name ?? 'Votre agence');
  readonly today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  /**
   * Tâches échues hors dernière colonne de leur projet (considérée comme « terminé »),
   * les plus en retard d'abord, avec le nom du projet et le nombre de jours de retard
   */
  readonly overdueList = computed(() => {
    const boards = new Map(this.boards().map((board) => [board.id, board]));
    const doneColumn = new Map(
      this.boards().map((board) => {
        const columns = [...(board.columns ?? [])].sort((a, b) => a.position - b.position);
        return [board.id, columns.at(-1)?.id];
      }),
    );
    const now = Date.now();
    return this.tasks()
      .filter(
        (task) => !!task.dueDate && new Date(task.dueDate).getTime() < now && doneColumn.get(task.boardId) !== task.columnId,
      )
      .map((task) => ({
        task,
        board: boards.get(task.boardId)?.name ?? '',
        daysLate: Math.max(1, Math.floor((now - new Date(task.dueDate!).getTime()) / DAY_MS)),
      }))
      .sort((a, b) => b.daysLate - a.daysLate);
  });

  readonly overdueTasks = computed(() => this.overdueList().length);

  readonly figures = computed(() => [
    { label: 'Projets clients', value: this.boards().length, alert: false },
    { label: 'Tâches', value: this.tasks().length, alert: false },
    { label: 'Membres', value: this.members().length, alert: false },
    { label: 'En retard', value: this.overdueTasks(), alert: this.overdueTasks() > 0 },
  ]);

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
            // Du gris à l'encre puis au rouge : plus c'est urgent, plus c'est « imprimé fort »
            backgroundColor: [CHART.rule, CHART.muted, CHART.ink, CHART.press],
            borderRadius: 0,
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
            ticks: { color: CHART.muted },
            grid: { display: false },
          },
          y: {
            ticks: { color: CHART.muted, precision: 0 },
            grid: { color: CHART.grid },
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
            backgroundColor: [CHART.ink, CHART.press, CHART.muted, CHART.rule, CHART.pressDeep, CHART.ink2],
            borderColor: CHART.sheet,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { color: CHART.ink2 },
          },
        },
      },
    });
  }
}
