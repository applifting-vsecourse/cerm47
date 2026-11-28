import { Controller, Delete, Post } from '@nestjs/common';

/** Stub: no guard, no logic yet. Both routes answer 500 until built. */
@Controller('quacks/:id/like')
export class LikesController {
  @Post()
  like(): never {
    throw new Error('not implemented');
  }

  @Delete()
  unlike(): never {
    throw new Error('not implemented');
  }
}
