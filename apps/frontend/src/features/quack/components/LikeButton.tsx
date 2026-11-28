import { Heart } from "lucide-react"

import { Button } from "@/components/ui/button"

import { useLikeQuack } from "@/features/quack/hooks/useLikeQuack"
import type { LikeState } from "@/features/quack/lib/likeMath"

/** Likes the quack, or takes my like back. The count is shown from 1 up. */
export function LikeButton({ quackId, likeCount, isLikedByMe }: LikeState & { quackId: string }) {
  const like = useLikeQuack(quackId)

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 w-fit"
      aria-label={isLikedByMe ? "Unlike quack" : "Like quack"}
      onClick={() => like.mutate(isLikedByMe ? "unlike" : "like")}
    >
      <Heart className={isLikedByMe ? "fill-current" : undefined} />
      {likeCount > 0 ? <span>{likeCount}</span> : null}
    </Button>
  )
}
