# Schutz Security OS — Security Specification (Phase 0 TDD)

## 1. Data Invariants
- Every operational document belongs to `orgId == 'schutz-alex'` and is accessible to any verified Google account (`request.auth.token.email_verified == true`) that is not explicitly deactivated (`active == false`) in `/members/{uid}`. Admin operations remain strictly restricted to bootstrapped admins (`am5644653@gmail.com`, `ssherif@schutzschool.org.eg` — مدير الأمن) or explicit documents in `/admins/{uid}`.
- Document IDs strictly match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
- Author/recorder UID fields (`recordedByUid`, `updatedByUid`, `createdByUid`, `grantedByUid`) must strictly equal `request.auth.uid` on create.
- Server timestamps (`request.time`) are strictly enforced on `createdAt` (create) and `updatedAt` (create/update). `createdAt` and `recordedByUid` / `orgId` are immutable on update.
- `key_logs` entries are append-only immutable audit records (no client update or delete except admin cleanup).
- `permits` with `status == 'exited'` or `'cancelled'`, `attendance` with `status == 'out'`, and `incidents` with `status == 'resolved'` are terminal states locked against non-admin mutations.
- PII isolation: `/members/{uid}` contains `email` and `phone` and can only be read by the owner (`uid == request.auth.uid`) or an admin (`isAdmin()`). Listing `/members` is strictly restricted to admins.
- No plaintext passwords or PIN secrets are ever stored in Firestore.

## 2. "Dirty Dozen" Rejected Payloads
1. Unauthenticated read/write to `/attendance/{id}` -> `PERMISSION_DENIED`.
2. Unverified email spoofing admin email (`email: 'am5644653@gmail.com'`, `email_verified: false`) -> `PERMISSION_DENIED`.
3. Explicitly deactivated member (`members/{uid}.active == false`) reading `/permits` -> `PERMISSION_DENIED`.
4. Shadow field injection on `/attendance` create (`{ ..., isVerified: true }`) -> `PERMISSION_DENIED`.
5. Forged `recordedByUid` on `/permits` create (`recordedByUid: 'other-uid'`) -> `PERMISSION_DENIED`.
6. Client-forged timestamp (`createdAt: new Date(0)`) instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. Oversized ID poisoning (`/attendance/${'a'.repeat(200)}`) -> `PERMISSION_DENIED`.
8. Wrong `orgId` (`orgId: 'other-school'`) -> `PERMISSION_DENIED`.
9. Non-admin updating `/settings/campus` or `/members/{otherUid}` -> `PERMISSION_DENIED`.
10. Modifying `status` on an already exited `/permits/{id}` as a guard -> `PERMISSION_DENIED`.
11. Mutating an immutable `/key_logs/{id}` entry -> `PERMISSION_DENIED`.
12. Value poisoning on `/keys/{id}` update (`totalCopies: -5` or oversized `notes` > 300 chars) -> `PERMISSION_DENIED`.

## 3. Red Team Verification Summary
- All 10 collections have explicit `match` blocks under the global default-deny catch-all.
- Every `create` and `update` invokes its `isValid[Entity]` helper with strict `hasAll` / `hasOnly` (on create) and `affectedKeys().hasOnly(...)` (on update).
- Every `allow list` validates `resource.data.orgId == 'schutz-alex'` alongside `isAuthorizedMember()`.
- Every string check enforces `.size()` limits verbatim matching `firebase-blueprint.json`.
- Zero `request.resource` / `incoming()` calls appear in `allow read` or `allow delete`.
