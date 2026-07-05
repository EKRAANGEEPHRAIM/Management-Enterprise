import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../auth/pipes/zod-validation.pipe';
import { BoardsService } from './boards.service';
import { createBoardSchema, type CreateBoardDto } from './dto/create-board.dto';
import { createColumnSchema, type CreateColumnDto } from './dto/create-column.dto';
import { reorderColumnsSchema, type ReorderColumnsDto } from './dto/reorder-columns.dto';
import { updateBoardSchema, type UpdateBoardDto } from './dto/update-board.dto';

@Controller('boards')
@UseGuards(JwtAuthGuard)
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(createBoardSchema))
  create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateBoardDto,
  ) {
    return this.boardsService.create(userId, dto);
  }

  @Get()
  findAll(
    @CurrentUser('userId') userId: string,
    @Query('workspaceId') workspaceId: string,
  ) {
    return this.boardsService.findAllForWorkspace(userId, workspaceId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('userId') userId: string,
    @Param('id') boardId: string,
  ) {
    return this.boardsService.findOne(userId, boardId);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(updateBoardSchema))
  update(
    @CurrentUser('userId') userId: string,
    @Param('id') boardId: string,
    @Body() dto: UpdateBoardDto,
  ) {
    return this.boardsService.update(userId, boardId, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('userId') userId: string,
    @Param('id') boardId: string,
  ) {
    return this.boardsService.remove(userId, boardId);
  }

  @Post(':id/columns')
  @UsePipes(new ZodValidationPipe(createColumnSchema))
  createColumn(
    @CurrentUser('userId') userId: string,
    @Param('id') boardId: string,
    @Body() dto: CreateColumnDto,
  ) {
    return this.boardsService.createColumn(userId, boardId, dto);
  }

  @Patch(':id/columns/reorder')
  @UsePipes(new ZodValidationPipe(reorderColumnsSchema))
  reorderColumns(
    @CurrentUser('userId') userId: string,
    @Param('id') boardId: string,
    @Body() dto: ReorderColumnsDto,
  ) {
    return this.boardsService.reorderColumns(userId, boardId, dto);
  }

  @Delete(':id/columns/:columnId')
  removeColumn(
    @CurrentUser('userId') userId: string,
    @Param('id') boardId: string,
    @Param('columnId') columnId: string,
  ) {
    return this.boardsService.removeColumn(userId, boardId, columnId);
  }
}
