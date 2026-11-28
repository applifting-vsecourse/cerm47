/** What one viewer sees of the likes on a quack. */
export type LikeSummary = {
  likeCount: number;
  isLikedByMe: boolean;
};

/** Stub: counts the likers and says whether the viewer is one of them. */
export function summarizeLikes(
  likerIds: string[],
  viewerId: string,
): LikeSummary {
  void likerIds;
  void viewerId;
  throw new Error('not implemented');
}
