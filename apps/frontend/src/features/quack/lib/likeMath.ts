export type LikeState = { likeCount: number; isLikedByMe: boolean }

/**
 * The quack as it looks right after I like (or take back my like on) it. Used to
 * update the screen before the server answers; the server's own counts replace it.
 */
export function withLike<T extends LikeState>(quack: T, isLiking: boolean): T {
  if (quack.isLikedByMe === isLiking) return quack
  return { ...quack, isLikedByMe: isLiking, likeCount: quack.likeCount + (isLiking ? 1 : -1) }
}
