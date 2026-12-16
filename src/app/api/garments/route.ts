import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { garments } from '@/db/schema';
import { eq, like, or, desc } from 'drizzle-orm';

function mapGarment(garment: any) {
  return {
    id: garment.id,
    name: garment.name,
    type: garment.type,
    description: garment.description,
    imageUrl: garment.imageUrl ?? garment.image_url ?? null,
    price: garment.price,
    category: garment.category,
    measurements: garment.measurements ?? null,
    qualityRating: garment.qualityRating ?? garment.quality_rating ?? null,
    history: garment.history ?? null,
    createdAt: garment.createdAt ?? garment.created_at,
    updatedAt: garment.updatedAt ?? garment.updated_at,
  };
}

export async function GET(request: NextRequest) {
  try {
    // No authentication required for GET requests - catalog data is public
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: 'Valid ID is required',
          code: 'INVALID_ID' 
        }, { status: 400 });
      }

      const garment = await db.select()
        .from(garments)
        .where(eq(garments.id, parseInt(id)))
        .limit(1);

      if (garment.length === 0) {
        return NextResponse.json({ error: 'Garment not found' }, { status: 404 });
      }

      return NextResponse.json(mapGarment(garment[0]));
    }

    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const offset = parseInt(searchParams.get('offset') || '0');
    const search = searchParams.get('search');
    const sortField = searchParams.get('sort') || 'createdAt';
    const sortOrder = searchParams.get('order') || 'desc';

    const baseQuery = db.select().from(garments);
    
    // Apply search filter if provided
    const queryWithSearch = search
      ? baseQuery.where(
          or(
            like(garments.name, `%${search}%`),
            like(garments.type, `%${search}%`),
            like(garments.description, `%${search}%`)
          )
        )
      : baseQuery;

    // Apply sorting - always use createdAt for now to avoid type issues
    const query = sortOrder === 'desc'
      ? queryWithSearch.orderBy(desc(garments.createdAt))
      : queryWithSearch.orderBy(garments.createdAt);

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results.map(mapGarment));
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error 
    }, { status: 500 });
  }
}
