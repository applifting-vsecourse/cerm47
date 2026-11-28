# Architecture decision records

One file per decision that is hard to undo and reaches beyond a single feature. Check this index before changing the data model or the structure of the app. Each file is named `NNNN-short-name.md`, with Status, Context, Decision, Options considered and Consequences.

| #                                   | Title                                                                               | Status   | Summary                                                                                                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [0001](0001-anonymous-tombstone.md) | A deleted quack that has replies becomes an anonymous tombstone                     | Proposed | A quack with replies stays as an empty row with no author (`Quack.userId` becomes nullable), so replies survive and its content is gone.                                         |
| [0002](0002-likes.md)               | Likes are rows in a table with a unique key, and the count is counted on every read | Proposed | A `quack_like` table with `unique(quackId, userId)` holds the once-per-person rule. The count is never stored, and deleting a quack to a tombstone deletes its likes explicitly. |
