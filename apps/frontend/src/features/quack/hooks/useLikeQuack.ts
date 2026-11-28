import { useMutation, useQueryClient } from "@tanstack/react-query"

import { likeQuack, unlikeQuack } from "@/features/quack/api/likeQuack"
import { quackKeys } from "@/features/quack/api/quackKeys"
import type { Quack } from "@/features/quack/api/quackSchemas"
import { withLike } from "@/features/quack/lib/likeMath"

/**
 * Liking or taking a like back changes the screen at once and is
 * confirmed afterwards. Same shape as `useVotePoll`: `scope` queues the clicks of
 * one quack in click order, a failure restores the lists, and they are read again
 * once no click of this quack is left.
 */
export type LikeAction = "like" | "unlike"

export function useLikeQuack(quackId: string) {
  const queryClient = useQueryClient()
  const mutationKey = ["quack-like", quackId] as const

  return useMutation({
    mutationKey,
    scope: { id: `quack-like-${quackId}` },
    mutationFn: (action: LikeAction) =>
      action === "like" ? likeQuack(quackId) : unlikeQuack(quackId),
    onMutate: async (action) => {
      await queryClient.cancelQueries({ queryKey: quackKeys.lists() })
      const previousLists = queryClient.getQueriesData<Quack[]>({ queryKey: quackKeys.lists() })
      // The quack can be in several cached lists (the feed, searches, "mine").
      queryClient.setQueriesData<Quack[]>({ queryKey: quackKeys.lists() }, (quacks) =>
        quacks?.map((quack) => (quack.id === quackId ? withLike(quack, action === "like") : quack)),
      )
      return { previousLists }
    },
    onError: (_error, _action, context) => {
      context?.previousLists.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSettled: async () => {
      // This click still counts as running here; more than one means another is queued.
      if (queryClient.isMutating({ mutationKey }) > 1) return
      await queryClient.invalidateQueries({ queryKey: quackKeys.lists() })
    },
  })
}
