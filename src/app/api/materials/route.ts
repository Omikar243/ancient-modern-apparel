import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { materials } from '@/db/schema';
import { eq, like, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const material = await db.select()
        .from(materials)
        .where(eq(materials.id, parseInt(id)))
        .limit(1);

      if (material.length === 0) {
        return NextResponse.json({ error: 'Material not found' }, { status: 404 });
      }

      // Safe JSON parsing for response
      let parsedColors;
      try {
        parsedColors = typeof material[0].colors === 'string' 
          ? JSON.parse(material[0].colors) 
          : material[0].colors;
      } catch (error) {
        console.error('JSON parse error for colors:', error);
        parsedColors = [];
      }

      const parsedMaterial = {
        ...material[0],
        colors: parsedColors
      };

      return NextResponse.json(parsedMaterial);
    }

    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const offset = parseInt(searchParams.get('offset') || '0');
    const search = searchParams.get('search');

    const baseQuery = db.select().from(materials);

    const query = search
      ? baseQuery.where(
          or(
            like(materials.name, `%${search}%`),
            like(materials.origin, `%${search}%`),
            like(materials.artisanOrigin, `%${search}%`)
          )
        )
      : baseQuery;

    const results = await query
      .orderBy(desc(materials.createdAt))
      .limit(limit)
      .offset(offset);

    // Safe JSON parsing for all results
    const parsedResults = results.map(material => {
      let parsedColors;
      try {
        parsedColors = typeof material.colors === 'string' 
          ? JSON.parse(material.colors) 
          : material.colors;
      } catch (error) {
        console.error('JSON parse error for material', material.id, ':', error);
        parsedColors = [];
      }

      return {
        ...material,
        colors: parsedColors
      };
    });

    return NextResponse.json(parsedResults);
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error 
    }, { status: 500 });
  }
}
