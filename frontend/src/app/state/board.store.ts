import { Injectable } from '@angular/core';
import { signal } from '@angular/core';
import type { Board, Column, Task } from '../core/models/board.models';

@Injectable({ providedIn: 'root' })
export class BoardStore {
  readonly boards = signal<Board[]>([]);
  readonly selectedBoard = signal<Board | null>(null);
  readonly columns = signal<Column[]>([]);
  readonly tasks = signal<Task[]>([]);
  readonly isLoading = signal<boolean>(false);

  setBoards(boards: Board[]): void {
    this.boards.set(boards);
  }

  setBoard(board: Board): void {
    this.selectedBoard.set(board);
    this.columns.set(board.columns ?? []);
    this.tasks.set(board.tasks ?? []);
  }

  setColumns(columns: Column[]): void {
    this.columns.set(columns);
  }

  setTasks(tasks: Task[]): void {
    this.tasks.set(tasks);
  }
}
