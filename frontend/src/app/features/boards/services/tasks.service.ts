import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | null;
  dueDate: string | null;
  position: number;
  columnId: string;
  boardId: string;
  assignees: { id: string; email: string; name: string | null }[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  boardId: string;
  columnId: string;
  title: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  assigneeIds?: string[];
  position?: number;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | null;
  dueDate?: string | null;
  assigneeIds?: string[];
}

export interface MoveTaskPayload {
  columnId: string;
  position: number;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly api = inject(ApiService);

  list(boardId: string): Observable<Task[]> {
    return this.api.get<Task[]>(`/tasks`, { boardId });
  }

  create(payload: CreateTaskPayload): Observable<Task> {
    return this.api.post<Task>('/tasks', payload);
  }

  update(id: string, payload: UpdateTaskPayload): Observable<Task> {
    return this.api.patch<Task>(`/tasks/${id}`, payload);
  }

  move(id: string, payload: MoveTaskPayload): Observable<Task> {
    return this.api.patch<Task>(`/tasks/${id}/move`, payload);
  }

  delete(id: string): Observable<Task> {
    return this.api.delete<Task>(`/tasks/${id}`);
  }
}
