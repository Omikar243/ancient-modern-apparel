import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { requireStorefrontAdmin } from '@/lib/storefront-admin';

export async function POST(request: NextRequest) {
  try {
    const admin = await requireStorefrontAdmin(request.headers);
    if (admin.error) return admin.error;

    // Log operation for audit purposes
    console.log(`Bulk user verification initiated by user: ${admin.session.user.id} at ${new Date().toISOString()}`);

    // Perform bulk update - set all users to verified
    const updatedUsers = await db.update(user)
      .set({
        emailVerified: true,
        updatedAt: new Date()
      })
      .returning();

    const updatedCount = updatedUsers.length;

    // Log completion
    console.log(`Bulk user verification completed. ${updatedCount} users updated by user: ${admin.session.user.id}`);

    return NextResponse.json({
      success: true,
      message: "All users verified successfully",
      updatedCount
    }, { status: 200 });

  } catch (error) {
    console.error('POST error:');
    return NextResponse.json({
      error: 'Internal server error'
    }, { status: 500 });
  }
}