import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Board {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBoardPayload {
  workspaceId: string;
  name: string;
  description?: string;
}

export interface UpdateBoardPayload {
  name?: string;
  description?: string;
}

export interface Column {
  id: string;
  name: string;
  position: number;
  boardId: string;
}

export interface CreateColumnPayload {
  boardId: string;
  name: string;
  position?: number;
}

export interface ReorderColumnPayload {
  columnId: string;
  position: number;
}

@Injectable({ providedIn: 'root' })
export class BoardsService {
  private readonly api = inject(ApiService);

  list(workspaceId: string): Observable<Board[]> {
    return this.api.get<Board[]>('/boards', { workspaceId });
  }

  create(payload: CreateBoardPayload): Observable<Board> {
    return this.api.post<Board>('/boards', payload);
  }

  find(id: string): Observable<Board> {
    return this.api.get<Board>(`/boards/${id}`);
  }

  update(id: string, payload: UpdateBoardPayload): Observable<Board> {
    return this.api.patch<Board>(`/boards/${id}`, payload);
  }

  delete(id: string): Observable<Board> {
    return this.api.delete<Board>(`/boards/${id}`);
  }

  columns(boardId: string): Observable<Column[]> {
    return this.api.get<Column[]>(`/boards/${boardId}/columns`);
  }

  createColumn(payload: CreateColumnPayload): Observable<Column> {
    return this.api.post<Column>('/columns', payload);
  }

  reorderColumns(boardId: string, columns: ReorderColumnPayload[]): Observable<Column[]> {
    return this.api.patch<Column[]>(`/boards/${boardId}/columns/reorder`, { columns });
  }
}
