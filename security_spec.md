# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every undefined collection/document path under `/databases/{database}/documents` (including any legacy paths) is strictly denied for both read and write.
2. **Strict Private Ownership**: `/user_products/{productId}` and `/user_categories/{categoryId}` documents can be read (`get` and `list`), created, updated, and deleted **only** by the authenticated, email-verified user whose `request.auth.uid` matches `createdByUid`.
3. **Zero Cross-User Visibility**: No user (authenticated or anonymous) can read, list, modify, or delete another user's `/user_products/{productId}` or `/user_categories/{categoryId}` document.
4. **Path ID & Schema Integrity**: `productId` / `categoryId` must match `^[a-zA-Z0-9_\-]+$`, `size <= 64`, and must equal `incoming().id`. No shadow/extra fields are allowed (`hasAll` + `hasOnly`).
5. **Strict Field Boundaries**:
   - `UserProduct.name`: 1–60 chars, non-whitespace
   - `UserProduct.priceCents`: integer, multiple of 10, `10 <= priceCents <= 50000`
   - `UserProduct.image`: string `<= 2048` chars, either `""` or matching `^https://`
   - `UserProduct.tint`, `UserProduct.borderTint`: hex color `^#[0-9a-fA-F]{3,8}$`
   - `UserProduct.category`: optional valid category ID (`^[a-zA-Z0-9_\-]+$`, 1–64 chars)
   - `UserCategory.label`: 1–40 chars, non-whitespace
   - `UserCategory.icon`: 1–16 chars, non-whitespace
   - `createdByUid`: matches `request.auth.uid` on create and is immutable on update
   - `createdAt`: equals `request.time` on create and is immutable on update
   - `updatedAt`: equals `request.time` on both create and update

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read / List**: `auth = null` tries `get` or `list` on `/user_products` or `/user_categories` -> `PERMISSION_DENIED`.
2. **Unauthenticated Create**: `auth = null`, valid `UserProduct` or `UserCategory` -> `PERMISSION_DENIED`.
3. **Unverified Email Access**: `auth.token.email_verified = false` tries `list` or `create` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Create**: `createdByUid = "other_user_uid"` != `auth.uid` -> `PERMISSION_DENIED`.
5. **Cross-User Read / Scrape**: User B (`uid = "user_2"`) tries `get` or `list` on User A's document (`createdByUid = "user_1"`) -> `PERMISSION_DENIED`.
6. **Cross-User Update / Delete**: User B tries to `update` or `delete` User A's document -> `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection**: Valid payload plus `extraField: true` -> `PERMISSION_DENIED`.
8. **Path ID Poisoning**: Document path `/user_products/bad$id!` or `id !== productId` -> `PERMISSION_DENIED`.
9. **Base64 / Non-HTTPS Image Injection**: `image = "data:image/png;base64,..."` or `image.size() > 2048` -> `PERMISSION_DENIED`.
10. **Invalid Price Manipulation**: `priceCents = -100`, `priceCents = 0`, `priceCents = 15`, or `priceCents = 999999` -> `PERMISSION_DENIED`.
11. **Client-Spoofed Timestamps**: `createdAt = "2020-01-01"` != `request.time` -> `PERMISSION_DENIED`.
12. **Immortal Field Mutation on Update**: Owner attempts to change `createdByUid`, `createdAt`, or `id` -> `PERMISSION_DENIED`.
