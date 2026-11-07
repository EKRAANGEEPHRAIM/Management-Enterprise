import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { CreateBoardDto } from './dto/create-board.dto';
import type { CreateColumnDto } from './dto/create-column.dto';
import type { ReorderColumnsDto } from './dto/reorder-columns.dto';
import type { UpdateBoardDto } from './dto/update-board.dto';

@Injectable()
export class BoardsService {
  constructor(private readonly database: DatabaseService) {}


  // TODO: Add validation for workspace access
  async create(userId: string, dto: CreateBoardDto) {
  
    //1: Check workspace access
    await this.requireWorkspaceAccess(userId, dto.workspaceId);


    //2: Count boards in workspace
    const count = await this.database.board.count({
      where: { workspaceId: dto.workspaceId },
    });

    return this.database.board.create({
      data: {
        workspaceId: dto.workspaceId,
        name: dto.name,
        description: dto.description,
        position: count,
      },
      include: { columns: true },
    });
  }

  // TODO: Add validation for workspace access
  async findAllForWorkspace(userId: string, workspaceId: string) {
    //1: Check workspace access
    await this.requireWorkspaceAccess(userId, workspaceId);

    return this.database.board.findMany({
      where: { workspaceId },
      orderBy: { position: 'asc' },
      include: { columns: { orderBy: { position: 'asc' } } },
    });
  }

  // Add validation for workspace access
  async findOne(userId: string, boardId: string) {
    const board = await this.database.board.findUnique({
      where: { id: boardId },
      include: {
        columns: { orderBy: { position: 'asc' } },
        workspace: { select: { id: true } },
      },
    });

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    await this.requireWorkspaceAccess(userId, board.workspaceId);

    return board;
  }

  async update(userId: string, boardId: string, dto: UpdateBoardDto) {
    const board = await this.findOne(userId, boardId);
    await this.requireWorkspaceRole(userId, board.workspaceId, [
      'OWNER',
      'ADMIN',
    ]);

    return this.database.board.update({
      where: { id: boardId },
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async remove(userId: string, boardId: string) {
    const board = await this.findOne(userId, boardId);
    await this.requireWorkspaceRole(userId, board.workspaceId, ['OWNER']);

    return this.database.board.delete({ where: { id: boardId } });
  }

  async createColumn(
    userId: string,
    boardId: string,
    dto: CreateColumnDto,
  ) {
    const board = await this.findOne(userId, boardId);
    await this.requireWorkspaceRole(userId, board.workspaceId, [
      'OWNER',
      'ADMIN',
    ]);

    const count = await this.database.column.count({
      where: { boardId },
    });

    return this.database.column.create({
      data: {
        boardId,
        name: dto.name,
        color: dto.color,
        position: dto.position ?? count,
      },
    });
  }

  async reorderColumns(
    userId: string,
    boardId: string,
    dto: ReorderColumnsDto,
  ) {
    const board = await this.findOne(userId, boardId);
    await this.requireWorkspaceRole(userId, board.workspaceId, [
      'OWNER',
      'ADMIN',
    ]);

    return this.database.$transaction(
      dto.columnIds.map((id, index) =>
        this.database.column.update({
          where: { id, boardId },
          data: { position: index },
        }),
      ),
    );
  }

  async removeColumn(userId: string, boardId: string, columnId: string) {
    const board = await this.findOne(userId, boardId);
    await this.requireWorkspaceRole(userId, board.workspaceId, ['OWNER']);

    return this.database.column.delete({
      where: { id: columnId, boardId },
    });
  }


  // TODO: Add validation for workspace access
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
