import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWorkspacePayload {
  name: string;
  description?: string;
}

export interface WorkspaceMember {
  id: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  user: {
    id: string;
    email: string;
    name: string | null;
  };
}

@Injectable({ providedIn: 'root' })
export class WorkspacesService {
  private readonly api = inject(ApiService);

  list(): Observable<Workspace[]> {
    return this.api.get<Workspace[]>('/workspaces');
  }

  create(payload: CreateWorkspacePayload): Observable<Workspace> {
    return this.api.post<Workspace>('/workspaces', payload);
  }

  find(id: string): Observable<Workspace> {
    return this.api.get<Workspace>(`/workspaces/${id}`);
  }

  members(workspaceId: string): Observable<WorkspaceMember[]> {
    return this.api.get<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`);
  }
}
