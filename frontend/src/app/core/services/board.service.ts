import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  Board,
  Column,
  CreateBoardPayload,
  CreateColumnPayload,
  ReorderColumnsPayload,
  UpdateBoardPayload,
} from '../models/board.models';

@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly apiUrl = `${environment.apiUrl}/boards`;

  constructor(private readonly http: HttpClient) {}

  findAll(workspaceId: string): Observable<Board[]> {
    return this.http.get<Board[]>(this.apiUrl, { params: { workspaceId } });
  }

  findOne(id: string): Observable<Board> {
    return this.http.get<Board>(`${this.apiUrl}/${id}`);
  }

  create(payload: CreateBoardPayload): Observable<Board> {
    return this.http.post<Board>(this.apiUrl, payload);
  }

  update(id: string, payload: UpdateBoardPayload): Observable<Board> {
    return this.http.patch<Board>(`${this.apiUrl}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  createColumn(boardId: string, payload: CreateColumnPayload): Observable<Column> {
    return this.http.post<Column>(`${this.apiUrl}/${boardId}/columns`, payload);
  }

  reorderColumns(boardId: string, payload: ReorderColumnsPayload): Observable<Column[]> {
    return this.http.patch<Column[]>(`${this.apiUrl}/${boardId}/columns/reorder`, payload);
  }

  removeColumn(boardId: string, columnId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${boardId}/columns/${columnId}`);
  }
}
