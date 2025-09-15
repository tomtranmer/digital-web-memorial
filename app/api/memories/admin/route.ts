import { NextResponse } from 'next/server';
import { prisma, withDatabaseRetry } from '../../../../lib/database';

export async function GET() {
  try {
    const memories = await withDatabaseRetry(() =>
      prisma.memory.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          text: true,
          photo: true,
          photoType: true,
          youtubeUrl: true,
          isHidden: true,
          rotation: true,
          createdAt: true,
          likes: {
            select: {
              id: true
            }
          }
        }
      })
    );

    // Add like count to each memory
    const memoriesWithLikes = memories.map((memory) => ({
      ...memory,
      likeCount: memory.likes.length,
      likes: undefined // Remove the likes array from response
    }));

    return NextResponse.json(memoriesWithLikes);
  } catch (error) {
    console.error('Admin API: Failed to fetch memories:', error);
    return NextResponse.json({ error: 'Failed to fetch memories' }, { status: 500 });
  }
}
