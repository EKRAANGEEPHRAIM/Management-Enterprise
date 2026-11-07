import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RealtimeService } from '../realtime/realtime.service';
import type { CreateTaskDto } from './dto/create-task.dto';
import type { MoveTaskDto } from './dto/move-task.dto';
import type { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly database: DatabaseService,
    private readonly realtime: RealtimeService,
  ) {}

  async create(userId: string, dto: CreateTaskDto) {
    const board = await this.requireBoardAccess(userId, dto.boardId);
    await this.requireWorkspaceRole(userId, board.workspaceId, [
      'OWNER',
      'ADMIN',
      'MEMBER',
    ]);

    const column = await this.database.column.findFirst({
      where: { id: dto.columnId, boardId: dto.boardId },
    });
    if (!column) {
      throw new NotFoundException('Column not found');
    }

    const position = dto.position ?? (await this.getNextPosition(dto.columnId));

    const task = await this.database.task.create({
      data: {
        boardId: dto.boardId,
        columnId: dto.columnId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        dueDate: dto.dueDate,
        position,
        assignees: dto.assigneeIds
          ? { connect: dto.assigneeIds.map((id) => ({ id })) }
          : undefined,
      },
      include: {
        board: { select: { id: true, workspaceId: true } },
        assignees: true,
      },
    });

    this.realtime.taskCreated(board.workspaceId, task);
    return task;
  }

  async findAllForBoard(userId: string, boardId: string) {
    await this.requireBoardAccess(userId, boardId);

    return this.database.task.findMany({
      where: { boardId },
      orderBy: { position: 'asc' },
      include: {
        board: { select: { id: true, workspaceId: true } },
        assignees: true,
      },
    });
  }

  async findOne(userId: string, taskId: string) {
    const task = await this.database.task.findUnique({
      where: { id: taskId },
      include: {
        board: { select: { id: true, workspaceId: true } },
        assignees: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.requireWorkspaceAccess(userId, task.board.workspaceId);

    return task;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    const task = await this.findOne(userId, taskId);
    await this.requireWorkspaceRole(userId, task.board.workspaceId, [
      'OWNER',
      'ADMIN',
      'MEMBER',
    ]);

    const updated = await this.database.task.update({
      where: { id: taskId },
      data: {
        title: dto.title,
        description: dto.description,
        priority: dto.priority ?? undefined,
        dueDate: dto.dueDate ?? undefined,
        assignees: dto.assigneeIds
          ? { set: dto.assigneeIds.map((id) => ({ id })) }
          : undefined,
      },
      include: {
        board: { select: { id: true, workspaceId: true } },
        assignees: true,
      },
    });

    this.realtime.taskUpdated(task.board.workspaceId, updated);
    return updated;
  }

  async move(userId: string, taskId: string, dto: MoveTaskDto) {
    const task = await this.findOne(userId, taskId);
    await this.requireWorkspaceRole(userId, task.board.workspaceId, [
      'OWNER',
      'ADMIN',
      'MEMBER',
    ]);

    const column = await this.database.column.findFirst({
      where: { id: dto.columnId, boardId: task.board.id },
    });
    if (!column) {
      throw new NotFoundException('Column not found');
    }

    const moved = await this.database.task.update({
      where: { id: taskId },
      data: { columnId: dto.columnId, position: dto.position },
      include: {
        board: { select: { id: true, workspaceId: true } },
        assignees: true,
      },
    });

    this.realtime.taskMoved(task.board.workspaceId, moved);
    return moved;
  }

  async remove(userId: string, taskId: string) {
    const task = await this.findOne(userId, taskId);
    await this.requireWorkspaceRole(userId, task.board.workspaceId, [
      'OWNER',
      'ADMIN',
    ]);

    return this.database.task.delete({ where: { id: taskId } });
  }

  private async getNextPosition(columnId: string) {
    const last = await this.database.task.findFirst({
      where: { columnId },
      orderBy: { position: 'desc' },
    });
    return (last?.position ?? -1000) + 1000;
  }

  private async requireBoardAccess(userId: string, boardId: string) {
    const board = await this.database.board.findUnique({
      where: { id: boardId },
      include: { workspace: { select: { id: true } } },
    });

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    await this.requireWorkspaceAccess(userId, board.workspaceId);
    return board;
  }

  private async requireWorkspaceAccess(userId: string, workspaceId: string) {
    const membership = await this.database.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
    });

    if (!membership) {
      throw new ForbiddenException('Access denied');
    }

    return membership;
  }

  private async requireWorkspaceRole(
    userId: string,
    workspaceId: string,
    allowedRoles: string[],
  ) {
    const membership = await this.requireWorkspaceAccess(userId, workspaceId);

    if (!allowedRoles.includes(membership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return membership;
  }
}
