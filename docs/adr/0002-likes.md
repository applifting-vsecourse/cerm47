# 0002. Likes are rows in a table with a unique key, and the count is counted on every read

## Status

Proposed, 2026-11-28. It becomes Accepted when the likes feature (`cases.md`) is merged.

## Context

People want to show they like a quack without replying. Every quack gets a like button and a like count. A person can like a quack once and can take the like back. The cases are in `cases.md`.

The rules that shape the storage:

- One like per person per quack, also when two requests arrive at the same moment (case A8).
- Each quack shown to a user carries `likeCount` and `isLikedByMe`, in the feed, in search and in "mine" (A3 to A5).
- Taking a like back removes it and nobody else's (R4).
- A deleted user's likes disappear, and the counts drop (A14).
- A quack that is deleted but has replies stays as a tombstone (ADR 0001). A tombstone shows no likes and takes no new ones (R9, A12, A13).

The app already has a pattern for "one person, one thing per target": `PollVote` has `@@unique([pollId, userId])`, and CLAUDE.md says derived numbers (vote counts) are counted on every read, never stored, because the backend tests mock the repository and cannot prove what the database keeps.

## Decision

Add a `quack_like` table, one row per like:

- `id`, `quackId`, `userId`, `createdAt`.
- `@@unique([quackId, userId])`. This is the "once" rule. The service does not check first and then insert. It inserts, and a unique violation becomes the 409.
- `Like → Quack` and `Like → User` both use `onDelete: Cascade`.
- An index on `quackId` for the count.

`likeCount` and `isLikedByMe` are computed when quacks are read, with one grouped query for all quacks on the page (the count per quack, and whether a row exists for the current user). Nothing is stored on `Quack`.

Taking a like back deletes the row. Zero rows deleted means 404.

A tombstone is a soft delete, so the cascade does not fire for it. The delete transaction in `QuackRepository.deleteQuack` removes the quack's likes explicitly, in the same transaction that wipes the text, the same way it removes the poll.

## Options considered

1. **Like table with a unique key, count on read (chosen).** The database holds the one-like rule, and the count cannot drift because it is never stored. Costs a count in every feed read, which an index on `quackId` keeps cheap at the size of this app. Easy to change later: option 2 can be added on top without touching the data.
2. **Like table plus a `likeCount` column on `Quack`.** Reads need no count and the feed could be sorted by popularity. Rejected: two sources of truth that can disagree after a bug or a manual fix. Every like and unlike would need a locked transaction to keep them equal. Deleting a user would have to fix the counter of every quack that user liked. It also breaks the rule in CLAUDE.md that derived numbers are counted on every read. Revisit only if the feed gets slow or sorting by likes is asked for, and then as a cache that can be rebuilt from the table.
3. **Counter column only, no per-person row.** Rejected: it cannot enforce one like per person, cannot say whether I liked a quack, and cannot take back my like and nobody else's. It fails the request.
4. **A list of user ids in a column on `Quack` (array or JSON).** Not raised in the interview. Added here because it also gives "who liked" in one row. Rejected: no unique key or foreign key, so two simultaneous likes can overwrite each other, deleting a user needs a rewrite of every quack, and the count is a computation on a blob. It gives up everything the database could guarantee.
5. **Check first, then insert, in the service.** Rejected as the way to enforce "once": two requests can both pass the check. The unique key is the guard, and the 409 is made from its violation.

## Consequences

What changes for the rest of the app:

- **New migration**: the `quack_like` table, its unique key, the index on `quackId` and the foreign keys. Written with Prisma's diff, like the other migrations.
- **Every read of quacks must add the two fields**: `QuackRepository` (feed, search, "mine"), the `Quack` domain type and mapper, `QuackResponseDto`, and the zod schema on the frontend. A reader that forgets shows no likes. A9 to A11 and the search case A5 are there to catch that.
- **New write path**: a like service and two routes (`POST` and `DELETE /api/quacks/:id/like`, proposed in `cases.md`). The 409 for a double like comes from the unique violation. The 404 for taking back nothing comes from a delete that removed no row.
- **Tombstones**: `deleteQuack` has to delete the likes explicitly. A tombstone must answer 409 on like and unlike, and its response must carry no like count. Without this, a tombstone would keep a count of people who liked words that no longer exist. Every other path that wipes a quack has the same duty.
- **Frontend**: optimistic update with rollback and queued clicks per quack, following `useVotePoll`, and a pure function for the new state so it can be unit tested. The feed, every search and "mine" are cached lists of the same quack, so the update has to write into all of them.
- **Cost**: the count runs on every feed read. If this ever shows up as slow, the answer is option 2 as a rebuildable cache, which the table already supports. Nothing decided here blocks it.
- **Privacy**: the table records who liked what. The API only returns the count and my own flag, never who else liked. Showing "who liked this" would be a new decision.
- **Not decided here**: likes on replies (out of scope for now). They would need their own table or a polymorphic target, which is a new ADR.
