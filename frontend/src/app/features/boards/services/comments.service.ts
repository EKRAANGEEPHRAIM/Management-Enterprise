import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    email: string;
    name: string | null;
  };
}

export interface CreateCommentPayload {
  taskId: string;
  content: string;
}

export interface UpdateCommentPayload {
  content: string;
}

@Injectable({ providedIn: 'root' })
export class CommentsService {
  private readonly api = inject(ApiService);

  list(taskId: string): Observable<Comment[]> {
    return this.api.get<Comment[]>(`/comments/task/${taskId}`);
  }

  create(payload: CreateCommentPayload): Observable<Comment> {
    return this.api.post<Comment>('/comments', payload);
  }

  update(id: string, payload: UpdateCommentPayload): Observable<Comment> {
    return this.api.patch<Comment>(`/comments/${id}`, payload);
  }

  delete(id: string): Observable<Comment> {
    return this.api.delete<Comment>(`/comments/${id}`);
  }
}
