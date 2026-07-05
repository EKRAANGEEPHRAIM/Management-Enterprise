import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../auth/pipes/zod-validation.pipe';
import { CommentsService } from './comments.service';
import { createCommentSchema, type CreateCommentDto } from './dto/create-comment.dto';
import { updateCommentSchema, type UpdateCommentDto } from './dto/update-comment.dto';

@Controller('comments')
@UseGuards(JwtAuthGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(createCommentSchema))
  create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.create(userId, dto);
  }

  @Get('task/:taskId')
  findByTask(
    @CurrentUser('userId') userId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.commentsService.findByTask(userId, taskId);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(updateCommentSchema))
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') commentId: string,
    @Body() dto: UpdateCommentDto,
  ) {
    return this.commentsService.update(userId, commentId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('userId') userId: string,
    @Param('id') commentId: string,
  ) {
    return this.commentsService.remove(userId, commentId);
  }
}
