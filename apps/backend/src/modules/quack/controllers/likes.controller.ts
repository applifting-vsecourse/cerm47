import { LikeSummary } from '@/modules/quack/domain/like';
import { LikesService } from '@/modules/quack/services/likes.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { Controller, Delete, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { LikeResponseDto } from './dto/quack.response.dto';

@ApiTags('quacks')
@Controller('quacks/:id/like')
@UseGuards(AuthenticatedUserGuard)
@ApiCookieAuth()
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post()
  @ApiOperation({ summary: 'Like a quack (once per person)' })
  @ApiResponse({ status: 201, type: LikeResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 404, description: 'No such quack' })
  @ApiResponse({
    status: 409,
    description: 'Already liked, or the quack was deleted',
  })
  like(@User() user: Identity, @Param('id') id: string): Promise<LikeSummary> {
    return this.likesService.like(user, id);
  }

  @Delete()
  @ApiOperation({ summary: 'Take your like back' })
  @ApiResponse({ status: 200, type: LikeResponseDto })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({
    status: 404,
    description: 'No such quack, or you have not liked it',
  })
  @ApiResponse({ status: 409, description: 'The quack was deleted' })
  unlike(
    @User() user: Identity,
    @Param('id') id: string,
  ): Promise<LikeSummary> {
    return this.likesService.unlike(user, id);
  }
}
