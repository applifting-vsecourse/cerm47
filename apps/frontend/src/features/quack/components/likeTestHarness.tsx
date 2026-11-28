// Shared by the like button tests: a feed that renders the button from the
// cached quack list, the way the real page does, so a change to the cache is
// what changes the screen.
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query"
import { render } from "@testing-library/react"

import { quackKeys } from "@/features/quack/api/quackKeys"
import { LikeButton } from "@/features/quack/components/LikeButton"
import type { LikeState } from "@/features/quack/lib/likeMath"

type LikedQuack = { id: string } & LikeState

// What the "server" answers when the feed is read again.
let serverQuack: LikedQuack
export const setServerQuack = (quack: LikedQuack) => {
  serverQuack = quack
}

function Feed() {
  const { data } = useQuery({
    queryKey: quackKeys.list(),
    queryFn: () => Promise.resolve([serverQuack]),
  })
  const quack = data?.[0]
  return quack ? (
    <LikeButton
      quackId={quack.id}
      likeCount={quack.likeCount}
      isLikedByMe={quack.isLikedByMe}
    />
  ) : null
}

export function renderFeed(state: LikeState) {
  serverQuack = { id: "q1", ...state }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  queryClient.setQueryData(quackKeys.list(), [serverQuack])
  render(
    <QueryClientProvider client={queryClient}>
      <Feed />
    </QueryClientProvider>,
  )
}

export function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}
