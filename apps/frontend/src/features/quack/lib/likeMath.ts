export type LikeState = { likeCount: number; isLikedByMe: boolean }

/** Stub: the quack as it looks right after I like (or take back my like on) it. */
export function withLike<T extends LikeState>(quack: T, isLiking: boolean): T {
  void quack
  void isLiking
  throw new Error("not implemented")
}
