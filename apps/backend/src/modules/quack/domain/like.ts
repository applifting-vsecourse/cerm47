/** What one viewer sees of the likes on a quack. */
export type LikeSummary = {
  likeCount: number;
  isLikedByMe: boolean;
};

/** Counts the likers and says whether the viewer is one of them. */
export function summarizeLikes(
  likerIds: string[],
  viewerId: string,
): LikeSummary {
  return {
    likeCount: likerIds.length,
    isLikedByMe: likerIds.includes(viewerId),
  };
}
