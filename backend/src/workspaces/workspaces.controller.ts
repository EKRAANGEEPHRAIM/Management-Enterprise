import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../auth/pipes/zod-validation.pipe';
import { addMemberSchema, type AddMemberDto } from './dto/add-member.dto';
import { createWorkspaceSchema, type CreateWorkspaceDto } from './dto/create-workspace.dto';
import { updateWorkspaceSchema, type UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { WorkspacesService } from './workspaces.service';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @HttpCode(201)
  @UsePipes(new ZodValidationPipe(createWorkspaceSchema))
  create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.workspacesService.create(userId, dto);
  }

  @Get()
  @HttpCode(200)
  findAll(@CurrentUser('userId') userId: string) {
    return this.workspacesService.findAllForUser(userId);
  }

  @Get(':id')
  @HttpCode(200)
  findOne(
    @CurrentUser('userId') userId: string,
    @Param('id') workspaceId: string,
  ) {
    return this.workspacesService.findOne(userId, workspaceId);
  }

  @Patch(':id')
  @HttpCode(200)
  @UsePipes(new ZodValidationPipe(updateWorkspaceSchema))
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') workspaceId: string,
    @Body() dto: UpdateWorkspaceDto,
  ) {
    return this.workspacesService.update(userId, workspaceId, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser('userId') userId: string,
    @Param('id') workspaceId: string,
  ) {
    return this.workspacesService.remove(userId, workspaceId);
  }

  @Get(':id/members')
  @HttpCode(200)
  findMembers(
    @CurrentUser('userId') userId: string,
    @Param('id') workspaceId: string,
  ) {
    return this.workspacesService.findOne(userId, workspaceId).then((w) => w.members);
  }

  @Post(':id/members')
  @HttpCode(201)
  @UsePipes(new ZodValidationPipe(addMemberSchema))
  addMember(
    @CurrentUser('userId') userId: string,
    @Param('id') workspaceId: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.workspacesService.addMember(userId, workspaceId, dto);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  removeMember(
    @CurrentUser('userId') userId: string,
    @Param('id') workspaceId: string,
    @Param('userId') targetUserId: string,
  ) {
    return this.workspacesService.removeMember(userId, workspaceId, targetUserId);
  }
}
