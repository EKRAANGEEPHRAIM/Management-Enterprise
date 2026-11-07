import { Task } from "./task.model";


export interface Board {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  columns?: Column[];
}

export interface Column {
  id: string;
  boardId: string;
  name: string;
  position: number;
  color: string | null;
  tasks?: Task[];
}
