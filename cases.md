# Likes: cases

Request: a like button and a like count on every quack. Everyone can like a quack only once, and can take the like back.

## Decisions made

- Anyone signed in can like any quack, including their own.
- Liking a quack you already liked is rejected with 409.
- Taking back a like you never gave is rejected with 404.
- A deleted quack (tombstone) cannot be liked or unliked (409, like replying to one) and shows no like count. Its likes go with it.
- Signed-out visitors get 401 on like and unlike.
- The button shows a filled "liked" state and updates optimistically, with rollback on error (like the poll vote).
- Only quacks can be liked, not replies.
- The count is hidden at 0 and shown from 1.

## Proposed, not yet decided

- Routes: `POST /api/quacks/:id/like` and `DELETE /api/quacks/:id/like`, both returning the new `{ likeCount, isLikedByMe }`.
- Every quack from `GET /api/quacks` (feed, search, "mine") carries `likeCount` and `isLikedByMe`.
- The "one like per person" rule is a unique key in the database, not just a check in the service. The count is counted on every read, never stored (same rule as poll votes).
- Deleting a user removes their likes (cascade), so the count drops.

## 1. Rules (unit tests)

Pure function `withLike(quack, isLiking)` and `LikesService` with a mocked repository.

### R1 A like adds one

- Given a quack with 0 likes that I have not liked
- When I like it
- Then likeCount is 1 and isLikedByMe is true

### R2 Taking back removes one

- Given a quack with 1 like, mine
- When I take it back
- Then likeCount is 0 and isLikedByMe is false

### R3 Likes from different people add up

- Given a quack liked by Duck
- When Deep Duck likes it too
- Then likeCount is 2, and isLikedByMe is true for Deep Duck and for Duck

### R4 Taking back leaves other people's likes

- Given a quack liked by Duck and Deep Duck
- When Duck takes the like back
- Then likeCount is 1, and isLikedByMe is false for Duck and true for Deep Duck

### R5 Authors can like their own quack

- Given a quack written by me
- When I like it
- Then it succeeds and likeCount is 1

### R6 One like per person

- Given a quack I already liked
- When I like it again
- Then the service throws a conflict error and the count stays 1

### R7 Nothing to take back

- Given a quack I have not liked
- When I take the like back
- Then the service throws a not-found error and the count is unchanged

### R8 Unknown quack

- Given a quack id that does not exist
- When I like it, or take a like back
- Then the service throws a not-found error

### R9 Deleted quack

- Given a quack that was deleted (tombstone)
- When I like it, or take a like back
- Then the service throws a conflict error ("This quack was deleted")

### R10 Like then take back is a round trip

- Given a quack with 3 likes that I have not liked
- When I like it and take it back
- Then the result equals the starting state: 3 likes, isLikedByMe false

### R11 Display of the count (frontend component)

- Given a quack with likeCount 0
- When the quack is shown
- Then the like button is shown with no number
- And with likeCount 1 or more, the number is shown next to the button

### R12 Optimistic update and rollback (frontend, via a cache-reading test feed)

- Given a feed with a quack at 0 likes
- When I click like
- Then the count and the filled state appear at once, before the server answers
- And when the server fails, the quack goes back to 0 likes and not liked

### R13 Quick clicks stay in order

- Given a quack I have not liked
- When I click like and then unlike before the first call finishes
- Then both calls run in order and the final state is not liked

## 2. API behaviour (integration tests, real database)

All with supertest against the Nest app, `*.int-spec.ts`.

### A1 Signed out

- Given I am signed out
- When I send `POST /api/quacks/:id/like` or `DELETE /api/quacks/:id/like`
- Then the answer is 401 and nothing changes

### A2 Like

- Given I am signed in and a quack with 0 likes exists
- When I send `POST /api/quacks/:id/like`
- Then the answer is 2xx with likeCount 1 and isLikedByMe true

### A3 Feed shows the like

- Given I liked a quack
- When I send `GET /api/quacks`
- Then that quack has likeCount 1 and isLikedByMe true, and other quacks have 0 and false

### A4 Likes are per person

- Given Duck liked a quack
- When Deep Duck sends `GET /api/quacks`
- Then the quack has likeCount 1 and isLikedByMe false

### A5 Search and "mine" carry likes

- Given I liked a quack that matches `?q=` and one of my own quacks
- When I send `GET /api/quacks?q=...` and `GET /api/quacks?mine=true`
- Then both quacks show their likeCount and isLikedByMe

### A6 Take back

- Given I liked a quack
- When I send `DELETE /api/quacks/:id/like`
- Then the answer is 2xx with likeCount 0 and isLikedByMe false, and the feed agrees

### A7 Like twice

- Given I liked a quack
- When I send `POST /api/quacks/:id/like` again
- Then the answer is 409 and the count stays 1

### A8 Like twice at the same moment

- Given a quack I have not liked
- When I send two `POST` calls at once
- Then exactly one succeeds, the other is 409, and the count is 1 (the database unique key decides, not the service)

### A9 Take back without a like

- Given a quack I have not liked
- When I send `DELETE /api/quacks/:id/like`
- Then the answer is 404 and the count is unchanged

### A10 Unknown quack

- Given an id that does not exist
- When I like it or take a like back
- Then the answer is 404

### A11 Own quack

- Given a quack I wrote
- When I send `POST /api/quacks/:id/like`
- Then the answer is 2xx and the count is 1

### A12 Deleted quack

- Given a quack with replies that was deleted (tombstone)
- When I send `POST` or `DELETE` on its like route
- Then the answer is 409
- And the tombstone in the feed shows no like count

### A13 Deleting a quack drops its likes

- Given a quack with 2 likes
- When its author deletes it
- Then the likes are gone from the database (no orphans)

### A14 Deleting a user drops their likes

- Given Deep Duck liked a quack, count 1
- When Deep Duck's account is deleted
- Then the quack's count is 0

### A15 Count is derived, never stored

- Given a quack with likes from 3 users
- When one like is removed straight in the database
- Then the next `GET /api/quacks` shows 2

### A16 Bad id

- Given an id that is not a valid quack id
- When I like it
- Then the answer is 404 (or 400 if ids are validated), never a 500

## 3. End-to-end flows (Playwright)

### E1 Like and take back

- Given I am signed in as Caffeinated Duck and I post a new quack
- Then the quack shows a like button with no number
- When I click "Like"
- Then the button shows as liked and the count shows 1
- When I reload the page
- Then it is still liked with count 1
- When I click it again to take the like back
- Then the count is gone again, and after a reload it is still gone

### E2 Two people, one count

- Given Caffeinated Duck posted a quack
- When Deep Duck likes it, and then Duck (the author) likes it
- Then each of them sees the count 2 after a reload, and both see their own button as liked
- And a third person (admin) sees count 2 and the button not liked

### E3 Liking someone else's quack from a search result

- Given a quack by someone else that matches a search term
- When I search for it and like it from the results
- Then the count 1 shows in the results, and in the plain feed after I clear the search

### E4 Deleted quack shows no likes

- Given a liked quack with a reply
- When the author deletes it
- Then the tombstone shows no like button and no count, and the reply is still there

### E5 Direct call cannot like twice

- Given I liked a quack in the UI
- When I send a second like for it directly to the API
- Then the answer is 409 and the page still shows count 1 after a reload

Clean-up: each flow deletes the quacks it made, as the existing e2e tests do.
