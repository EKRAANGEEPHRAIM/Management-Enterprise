import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { pipe, switchMap, tap } from 'rxjs';
import {
  Board,
  BoardsService,
  Column,
  CreateBoardPayload,
  CreateColumnPayload,
  ReorderColumnPayload,
} from '../services/boards.service';
import { MoveTaskPayload, Task, TasksService } from '../services/tasks.service';

export interface BoardsState {
  boards: Board[];
  selectedBoard: Board | null;
  columns: Column[];
  tasks: Task[];
  loading: boolean;
  error: string | null;
}

const initialState: BoardsState = {
  boards: [],
  selectedBoard: null,
  columns: [],
  tasks: [],
  loading: false,
  error: null,
};

export const BoardsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((state) => ({
    tasksByColumn: computed(() => {
      const map = new Map<string, Task[]>();
      for (const column of state.columns()) {
        map.set(
          column.id,
          state.tasks().filter((t) => t.columnId === column.id).sort((a, b) => a.position - b.position)
        );
      }
      return map;
    }),
  })),
  withMethods((store, boardsService = inject(BoardsService), tasksService = inject(TasksService)) => ({
    loadBoards: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((workspaceId) =>
          boardsService.list(workspaceId).pipe(
            tapResponse({
              next: (boards) => patchState(store, { boards, loading: false }),
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Failed to load boards';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    createBoard: rxMethod<CreateBoardPayload>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((payload) =>
          boardsService.create(payload).pipe(
            tapResponse({
              next: (board) =>
                patchState(store, (state) => ({
                  boards: [...state.boards, board],
                  loading: false,
                })),
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Failed to create board';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    selectBoard: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((boardId) =>
          boardsService.find(boardId).pipe(
            tap((board) => patchState(store, { selectedBoard: board })),
            switchMap((board) =>
              boardsService.columns(board.id).pipe(
                switchMap((columns) =>
                  tasksService.list(board.id).pipe(
                    tapResponse({
                      next: (tasks) => patchState(store, { columns, tasks, loading: false }),
                      error: (error: unknown) => {
                        const message = error instanceof Error ? error.message : 'Failed to load board';
                        patchState(store, { loading: false, error: message });
                      },
                    })
                  )
                )
              )
            )
          )
        )
      )
    ),

    createColumn: rxMethod<CreateColumnPayload>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((payload) =>
          boardsService.createColumn(payload).pipe(
            tapResponse({
              next: (column) =>
                patchState(store, (state) => ({
                  columns: [...state.columns, column],
                  loading: false,
                })),
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Failed to create column';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    createTask: rxMethod<Parameters<TasksService['create']>[0]>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((payload) =>
          tasksService.create(payload).pipe(
            tapResponse({
              next: (task) =>
                patchState(store, (state) => ({
                  tasks: [...state.tasks, task],
                  loading: false,
                })),
              error: (error: unknown) => {
                const message = error instanceof Error ? error.message : 'Failed to create task';
                patchState(store, { loading: false, error: message });
              },
            })
          )
        )
      )
    ),

    moveTask: rxMethod<{ id: string; payload: MoveTaskPayload }>(
      pipe(
        switchMap(({ id, payload }) =>
          tasksService.move(id, payload).pipe(
            tapResponse({
              next: (task) =>
                patchState(store, (state) => ({
                  tasks: state.tasks.map((t) => (t.id === task.id ? task : t)),
                })),
              error: () => {},
            })
          )
        )
      )
    ),

    reorderColumns: rxMethod<{ boardId: string; columns: ReorderColumnPayload[] }>(
      pipe(
        switchMap(({ boardId, columns }) =>
          boardsService.reorderColumns(boardId, columns).pipe(
            tapResponse({
              next: (columns) => patchState(store, { columns }),
              error: () => {},
            })
          )
        )
      )
    ),
  }))
);
