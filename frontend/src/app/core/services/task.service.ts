import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  CreateTaskPayload,
  MoveTaskPayload,
  Task,
  UpdateTaskPayload,
} from '../models/board.models';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly apiUrl = `${environment.apiUrl}/tasks`;

  constructor(private readonly http: HttpClient) {}

  findAll(boardId: string): Observable<Task[]> {
    return this.http.get<Task[]>(this.apiUrl, { params: { boardId } });
  }

  findOne(id: string): Observable<Task> {
    return this.http.get<Task>(`${this.apiUrl}/${id}`);
  }

  create(payload: CreateTaskPayload): Observable<Task> {
    return this.http.post<Task>(this.apiUrl, payload);
  }

  update(id: string, payload: UpdateTaskPayload): Observable<Task> {
    return this.http.patch<Task>(`${this.apiUrl}/${id}`, payload);
  }

  move(id: string, payload: MoveTaskPayload): Observable<Task> {
    return this.http.patch<Task>(`${this.apiUrl}/${id}/move`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
