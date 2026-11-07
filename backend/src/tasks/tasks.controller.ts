import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../auth/pipes/zod-validation.pipe';
import { createTaskSchema } from './dto/create-task.dto';
import { moveTaskSchema } from './dto/move-task.dto';
import { updateTaskSchema } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(
    @CurrentUser('userId') userId: string,
    @Query('boardId', ParseUUIDPipe) boardId: string,
  ) {
    return this.tasksService.findAllForBoard(userId, boardId);
  }

  @Post()
  @UsePipes(new ZodValidationPipe(createTaskSchema))
  create(
    @CurrentUser('userId') userId: string,
    @Body() dto: Parameters<TasksService['create']>[1],
  ) {
    return this.tasksService.create(userId, dto);
  }

  @Get(':id')
  findOne(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.findOne(userId, taskId);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(updateTaskSchema))
  update(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: Parameters<TasksService['update']>[2],
  ) {
    return this.tasksService.update(userId, taskId, dto);
  }

  @Patch(':id/move')
  @UsePipes(new ZodValidationPipe(moveTaskSchema))
  move(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
    @Body() dto: Parameters<TasksService['move']>[2],
  ) {
    return this.tasksService.move(userId, taskId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) taskId: string,
  ) {
    return this.tasksService.remove(userId, taskId);
  }
}
