/**
 * Payload-First Security TDD verifier mirroring the exact constraints enforced in firestore.rules
 * and firebase-blueprint.json for strict per-user product privacy.
 */

export interface DirtyDozenContext {
  uid: string | null;
  emailVerified: boolean;
  pathId: string;
  op: 'get' | 'list' | 'create' | 'update' | 'delete';
  existing?: Record<string, unknown>;
  incoming?: Record<string, unknown>;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const VALID_HTTPS_RE = /^https:\/\/.+$/;

const VALID_CATEGORIES = [
  'produce',
  'dairy',
  'bakery_breakfast',
  'pantry',
  'beverages',
  'hygiene',
  'other',
] as const;

const REQUIRED_PRODUCT_KEYS = [
  'id',
  'name',
  'priceCents',
  'image',
  'tint',
  'borderTint',
  'createdByUid',
  'createdAt',
  'updatedAt',
] as const;

const ALLOWED_PRODUCT_KEYS = [...REQUIRED_PRODUCT_KEYS, 'category'] as const;

export function isValidProductPayload(data: Record<string, unknown>, expectedUid: string): boolean {
  const keys = Object.keys(data);
  if (!REQUIRED_PRODUCT_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => (ALLOWED_PRODUCT_KEYS as readonly string[]).includes(k))) return false;

  const {
    id,
    name,
    priceCents,
    image,
    tint,
    borderTint,
    category,
    createdByUid,
    createdAt,
    updatedAt,
  } = data;

  if (typeof id !== 'string' || id.length < 1 || id.length > 64 || !VALID_ID_RE.test(id)) {
    return false;
  }
  if (typeof name !== 'string' || name.trim().length < 1 || name.length > 60) {
    return false;
  }
  if (
    typeof priceCents !== 'number' ||
    !Number.isInteger(priceCents) ||
    priceCents < 10 ||
    priceCents > 50000 ||
    priceCents % 10 !== 0
  ) {
    return false;
  }
  if (
    typeof image !== 'string' ||
    image.length > 2048 ||
    (image !== '' && !VALID_HTTPS_RE.test(image))
  ) {
    return false;
  }
  if (typeof tint !== 'string' || tint.length > 24 || !VALID_HEX_RE.test(tint)) return false;
  if (typeof borderTint !== 'string' || borderTint.length > 24 || !VALID_HEX_RE.test(borderTint)) {
    return false;
  }
  if (
    category !== undefined &&
    (typeof category !== 'string' ||
      category.length < 1 ||
      category.length > 64 ||
      !VALID_ID_RE.test(category))
  ) {
    return false;
  }
  if (typeof createdByUid !== 'string' || createdByUid !== expectedUid) return false;
  if (createdAt !== 'SERVER_TIME' || updatedAt !== 'SERVER_TIME') return false;

  return true;
}

export function evaluateRuleSimulation(ctx: DirtyDozenContext): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!ctx.uid || !ctx.emailVerified) return 'PERMISSION_DENIED';

  if (ctx.op === 'list') {
    return ctx.existing?.createdByUid === ctx.uid ? 'ALLOW' : 'PERMISSION_DENIED';
  }

  if (!VALID_ID_RE.test(ctx.pathId) || ctx.pathId.length > 64) return 'PERMISSION_DENIED';

  if (ctx.op === 'get' || ctx.op === 'delete') {
    return ctx.existing?.createdByUid === ctx.uid ? 'ALLOW' : 'PERMISSION_DENIED';
  }

  const incoming = ctx.incoming ?? {};
  if (ctx.op === 'create') {
    if (incoming.id !== ctx.pathId) return 'PERMISSION_DENIED';
    return isValidProductPayload(incoming, ctx.uid) ? 'ALLOW' : 'PERMISSION_DENIED';
  }

  // update
  const existing = ctx.existing ?? {};
  if (existing.createdByUid !== ctx.uid) return 'PERMISSION_DENIED';
  if (
    incoming.id !== existing.id ||
    incoming.createdByUid !== existing.createdByUid ||
    incoming.createdAt !== existing.createdAt
  ) {
    return 'PERMISSION_DENIED';
  }
  return isValidProductPayload(
    { ...incoming, createdAt: 'SERVER_TIME' },
    String(existing.createdByUid)
  )
    ? 'ALLOW'
    : 'PERMISSION_DENIED';
}

const BASE_VALID: Record<string, unknown> = {
  id: 'prod_bananas_1',
  name: 'Μπανάνες',
  priceCents: 180,
  image: 'https://upload.wikimedia.org/wikipedia/commons/8/8a/Banana-Single.jpg',
  tint: '#fef3c7',
  borderTint: '#fde68a',
  createdByUid: 'user_1',
  createdAt: 'SERVER_TIME',
  updatedAt: 'SERVER_TIME',
};

export const DIRTY_DOZEN_TESTS: Array<{ name: string; ctx: DirtyDozenContext }> = [
  {
    name: '1. Unauthenticated List',
    ctx: { uid: null, emailVerified: false, pathId: 'prod_bananas_1', op: 'list', existing: BASE_VALID },
  },
  {
    name: '2. Unauthenticated Create',
    ctx: { uid: null, emailVerified: false, pathId: 'prod_bananas_1', op: 'create', incoming: BASE_VALID },
  },
  {
    name: '3. Unverified Email Create',
    ctx: { uid: 'user_1', emailVerified: false, pathId: 'prod_bananas_1', op: 'create', incoming: BASE_VALID },
  },
  {
    name: '4. UID Spoofing on Create',
    ctx: { uid: 'user_2', emailVerified: true, pathId: 'prod_bananas_1', op: 'create', incoming: BASE_VALID },
  },
  {
    name: '5. Cross-User Read / Scrape',
    ctx: { uid: 'user_2', emailVerified: true, pathId: 'prod_bananas_1', op: 'list', existing: BASE_VALID },
  },
  {
    name: '6. Cross-User Delete',
    ctx: { uid: 'user_2', emailVerified: true, pathId: 'prod_bananas_1', op: 'delete', existing: BASE_VALID },
  },
  {
    name: '7. Shadow Field Injection',
    ctx: { uid: 'user_1', emailVerified: true, pathId: 'prod_bananas_1', op: 'create', incoming: { ...BASE_VALID, ghostField: true } },
  },
  {
    name: '8. Path ID Poisoning',
    ctx: { uid: 'user_1', emailVerified: true, pathId: 'bad$id!', op: 'create', incoming: { ...BASE_VALID, id: 'bad$id!' } },
  },
  {
    name: '9. Base64 Image Injection',
    ctx: { uid: 'user_1', emailVerified: true, pathId: 'prod_bananas_1', op: 'create', incoming: { ...BASE_VALID, image: 'data:image/png;base64,AAAA' } },
  },
  {
    name: '10. Invalid Price Manipulation',
    ctx: { uid: 'user_1', emailVerified: true, pathId: 'prod_bananas_1', op: 'create', incoming: { ...BASE_VALID, priceCents: 15 } },
  },
  {
    name: '11. Client-Spoofed Timestamp',
    ctx: { uid: 'user_1', emailVerified: true, pathId: 'prod_bananas_1', op: 'create', incoming: { ...BASE_VALID, createdAt: '2020-01-01' } },
  },
  {
    name: '12. Immortal Field Mutation on Update',
    ctx: { uid: 'user_1', emailVerified: true, pathId: 'prod_bananas_1', op: 'update', existing: BASE_VALID, incoming: { ...BASE_VALID, createdByUid: 'user_2' } },
  },
];
