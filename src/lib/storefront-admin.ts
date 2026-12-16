import 'server-only';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export async function requireStorefrontAdmin(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  if (!session?.user) {
    return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
  }

  // Read the authenticated Better Auth principal, never an email, request field,
  // or client-provided role. Empty settings deny every signed-in user.
  const ids = (process.env.STOREFRONT_ADMIN_USER_IDS ?? '').split(',').map((id) => id.trim());
  if (!ids.includes(session.user.id)) {
    return { error: NextResponse.json({ error: 'Admin access required' }, { status: 403 }) };
  }
  return { session };
}
