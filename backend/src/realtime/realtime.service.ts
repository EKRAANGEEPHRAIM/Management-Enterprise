import { Injectable } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
export class RealtimeService {
  constructor(private readonly gateway: RealtimeGateway) {}

  taskCreated(workspaceId: string, payload: unknown) {
    this.gateway.emitToWorkspace(workspaceId, 'task.created', payload);
  }

  taskUpdated(workspaceId: string, payload: unknown) {
    this.gateway.emitToWorkspace(workspaceId, 'task.updated', payload);
  }

  taskMoved(workspaceId: string, payload: unknown) {
    this.gateway.emitToWorkspace(workspaceId, 'task.moved', payload);
  }

  commentCreated(workspaceId: string, payload: unknown) {
    this.gateway.emitToWorkspace(workspaceId, 'comment.created', payload);
  }

  activityCreated(workspaceId: string, payload: unknown) {
    this.gateway.emitToWorkspace(workspaceId, 'activity.created', payload);
  }

  notifyUser(userId: string, payload: unknown) {
    this.gateway.emitToUser(userId, 'notification', payload);
  }
}
