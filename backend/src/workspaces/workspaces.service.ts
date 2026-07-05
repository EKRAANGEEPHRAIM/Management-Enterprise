import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { WorkspaceRole } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import type { AddMemberDto } from './dto/add-member.dto';
import type { CreateWorkspaceDto } from './dto/create-workspace.dto';
import type { UpdateWorkspaceDto } from './dto/update-workspace.dto';

@Injectable()
export class WorkspacesService {
  constructor(private readonly database: DatabaseService) {}

  async create(userId: string, dto: CreateWorkspaceDto) {
    const existing = await this.database.workspace.findUnique({
      where: { slug: dto.slug },
    });

    if (existing) {
      throw new ConflictException('Slug already in use');
    }

    return this.database.workspace.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        members: {
          create: {
            userId,
            role: 'OWNER',
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, email: true, name: true },
            },
          },
        },
      },
    });
  }

  async findAllForUser(userId: string) {
    return this.database.workspace.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(userId: string, workspaceId: string) {
    const workspace = await this.database.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, email: true, name: true },
            },
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    const isMember = workspace.members.some((m) => m.userId === userId);

    if (!isMember) {
      throw new ForbiddenException('Access denied');
    }

    return workspace;
  }

  async update(
    userId: string,
    workspaceId: string,
    dto: UpdateWorkspaceDto,
  ) {
    await this.requireRole(userId, workspaceId, ['OWNER', 'ADMIN']);

    return this.database.workspace.update({
      where: { id: workspaceId },
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async remove(userId: string, workspaceId: string) {
    await this.requireRole(userId, workspaceId, ['OWNER']);

    return this.database.workspace.delete({
      where: { id: workspaceId },
    });
  }

  async addMember(userId: string, workspaceId: string, dto: AddMemberDto) {
    await this.requireRole(userId, workspaceId, ['OWNER', 'ADMIN']);

    const targetUser = await this.database.user.findUnique({
      where: { email: dto.email },
    });

    if (!targetUser) {
      throw new NotFoundException('User not found');
    }

    const existing = await this.database.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: targetUser.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException('User is already a member');
    }

    return this.database.workspaceMember.create({
      data: {
        workspaceId,
        userId: targetUser.id,
        role: dto.role as WorkspaceRole,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    });
  }

  async removeMember(
    userId: string,
    workspaceId: string,
    targetUserId: string,
  ) {
    await this.requireRole(userId, workspaceId, ['OWNER', 'ADMIN']);

    if (userId === targetUserId) {
      throw new ForbiddenException('You cannot remove yourself');
    }

    return this.database.workspaceMember.delete({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: targetUserId,
        },
      },
    });
  }

  async requireRole(
    userId: string,
    workspaceId: string,
    allowedRoles: WorkspaceRole[],
  ) {
    const membership = await this.database.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });

    if (!membership || !allowedRoles.includes(membership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return membership;
  }
}
