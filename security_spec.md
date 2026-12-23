# Security Spec — GB Instagram

## 1. Data Invariants
1. Public profile documents at `/users/{userId}` never store PII (`email`, `phone`, `address`).
2. Private photo background and privacy settings at `/users/{userId}/private/preferences` are readable and writable strictly by `request.auth.uid == userId`.
3. Every post at `/posts/{postId}` has an immutable `authorId` equal to `request.auth.uid` on creation; only the author can edit caption/location/filter/visibility or delete the post.
4. `likesCount` and `commentsCount` on `/posts/{postId}` can only change by `+1` or `-1` during engagement updates, synchronized with `/users/{uid}/likedPosts/{postId}` via `existsAfter` / `!existsAfter`.
5. Comments under `/posts/{postId}/comments/{commentId}` require the parent post to exist and be either `public` or authored by the signed-in user.
6. All `allow list` rules explicitly evaluate `resource.data` or bound path ownership (`userId == request.auth.uid`). No blanket `isSignedIn()` list queries.
7. Every ID path variable is guarded by `isValidId()` on single-document operations (`get`, `create`, `update`, `delete`).
8. All timestamps (`createdAt`, `updatedAt`) are enforced against `request.time`.

## 2. Dirty Dozen Attack Payloads
1. **Identity Spoof on User Profile**: Create `/users/alice` as `bob` (`uid: "bob"`). -> DENIED.
2. **Shadow Field Injection on Profile**: Create `/users/alice` with extra field `isAdmin: true`. -> DENIED.
3. **Read Another User's Preferences**: Read `/users/alice/private/preferences` as `bob`. -> DENIED.
4. **Invalid Accent Enum on Preferences**: Update preferences with `accentColor: "neon_hack"`. -> DENIED.
5. **Out-of-Bounds Blur Value**: Update preferences with `bgBlur: 999`. -> DENIED.
6. **Spoofed Post Author**: Create `/posts/p1` with `authorId: "someoneElse"`. -> DENIED.
7. **Post Likes Inflation Attack**: Update `/posts/p1` setting `likesCount: 99999` without a matching likedPosts doc. -> DENIED.
8. **Mutating Immutable `createdAt`**: Update `/posts/p1` changing `createdAt`. -> DENIED.
9. **Private Post Snooping**: Read or list `/posts/priv1` where `visibility: "private"` as non-owner. -> DENIED.
10. **Comment on Non-existent Post**: Create `/posts/ghost/comments/c1`. -> DENIED.
11. **Oversized Caption Poisoning**: Create `/posts/p2` with 2,000-character caption. -> DENIED.
12. **Unauthenticated Write**: Create any post, comment, savedPost, or chatMessage while signed out. -> DENIED.
