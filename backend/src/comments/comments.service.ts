import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RealtimeService } from '../realtime/realtime.service';
import type { CreateCommentDto } from './dto/create-comment.dto';
import type { UpdateCommentDto } from './dto/update-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly realtime: RealtimeService,
  ) {}


  // create comments
  async create(userId: string, dto: CreateCommentDto) {
    const task = await this.database.task.findUnique({
      where: { id: dto.taskId },
      include: {
        board: {
          select: { workspaceId: true },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.requireWorkspaceAccess(userId, task.board.workspaceId);

    const comment = await this.database.comment.create({
      data: {
        taskId: dto.taskId,
        authorId: userId,
        content: dto.content,
      },
      include: {
        author: {
          select: { id: true, email: true, name: true },
        },
      },
    });

    this.realtime.commentCreated(task.board.workspaceId, comment);

    return comment;
  }

  // get comments by task
  async findByTask(userId: string, taskId: string) {
    const task = await this.database.task.findUnique({
      where: { id: taskId },
      include: {
        board: {
          select: { workspaceId: true },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    await this.requireWorkspaceAccess(userId, task.board.workspaceId);

    return this.database.comment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: { id: true, email: true, name: true },
        },
      },
    });
  }


  // update comment
  async update(userId: string, commentId: string, dto: UpdateCommentDto) {
    const comment = await this.database.comment.findUnique({
      where: { id: commentId },
      include: {
        task: {
          include: {
            board: { select: { workspaceId: true } },
          },
        },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    await this.requireWorkspaceAccess(userId, comment.task.board.workspaceId);

    if (comment.authorId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    return this.database.comment.update({
      where: { id: commentId },
      data: { content: dto.content },
      include: {
        author: {
          select: { id: true, email: true, name: true },
        },
      },
    });
  }

  // remove comment
  async remove(userId: string, commentId: string) {
    const comment = await this.database.comment.findUnique({
      where: { id: commentId },
      include: {
        task: {
          include: {
            board: { select: { workspaceId: true } },
          },
        },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    await this.requireWorkspaceAccess(userId, comment.task.board.workspaceId);

    if (comment.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    return this.database.comment.delete({ where: { id: commentId } });
  }


  // requireWorkspaceAccess allows users to access comments in a workspace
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
}
