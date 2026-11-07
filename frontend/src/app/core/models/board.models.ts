import type { User } from './auth.models';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface Column {
  id: string;
  boardId: string;
  name: string;
  position: number;
  color: string | null;
}

export interface Task {
  id: string;
  boardId: string;
  columnId: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  position: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  assignees: User[];
}

export interface Board {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  columns?: Column[];
  tasks?: Task[];
}

export interface CreateBoardPayload {
  workspaceId: string;
  name: string;
  description?: string;
}

export interface UpdateBoardPayload {
  name?: string;
  description?: string | null;
}

export interface CreateColumnPayload {
  name: string;
  color?: string;
  position?: number;
}

export interface ReorderColumnsPayload {
  columnIds: string[];
}

export interface CreateTaskPayload {
  boardId: string;
  columnId: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeIds?: string[];
  position?: number;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: TaskPriority | null;
  dueDate?: string | null;
  assigneeIds?: string[];
}

export interface MoveTaskPayload {
  columnId: string;
  position: number;
}
