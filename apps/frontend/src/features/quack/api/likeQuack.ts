import type { LikeState } from "@/features/quack/lib/likeMath"

/** Stub: POST quacks/:id/like. */
export function likeQuack(quackId: string): Promise<LikeState> {
  void quackId
  throw new Error("not implemented")
}

/** Stub: DELETE quacks/:id/like. */
export function unlikeQuack(quackId: string): Promise<LikeState> {
  void quackId
  throw new Error("not implemented")
}
