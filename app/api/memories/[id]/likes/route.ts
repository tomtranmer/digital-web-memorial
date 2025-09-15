import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '../../../../generated/prisma';

const prisma = new PrismaClient();

// GET /api/memories/[id]/likes - Get like count and user's like status
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const memoryId = parseInt(id);
    if (isNaN(memoryId)) {
      return NextResponse.json({ error: 'Invalid memory ID' }, { status: 400 });
    }

    // Get like count
    const likeCount = await prisma.like.count({
      where: { memoryId }
    });

    // Get user's IP address for like status
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    // Check if user has liked this memory
    const userLike = await prisma.like.findUnique({
      where: {
        memoryId_ipAddress: {
          memoryId,
          ipAddress
        }
      }
    });

    return NextResponse.json({
      likeCount,
      hasLiked: !!userLike
    });
  } catch (error) {
    console.error('API: Failed to get likes:', error);
    return NextResponse.json({ error: 'Failed to get likes' }, { status: 500 });
  }
}

// POST /api/memories/[id]/likes - Toggle like (add or remove)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const memoryId = parseInt(id);
    if (isNaN(memoryId)) {
      return NextResponse.json({ error: 'Invalid memory ID' }, { status: 400 });
    }

    // Verify memory exists
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId }
    });

    if (!memory) {
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 });
    }

    // Get user's IP address
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    // Check if user has already liked this memory
    const existingLike = await prisma.like.findUnique({
      where: {
        memoryId_ipAddress: {
          memoryId,
          ipAddress
        }
      }
    });

    if (existingLike) {
      // User has already liked, so remove the like
      await prisma.like.delete({
        where: { id: existingLike.id }
      });

      // Get updated count
      const likeCount = await prisma.like.count({
        where: { memoryId }
      });

      return NextResponse.json({
        action: 'unliked',
        likeCount,
        hasLiked: false
      });
    } else {
      // User hasn't liked, so add the like
      await prisma.like.create({
        data: {
          memoryId,
          ipAddress
        }
      });

      // Get updated count
      const likeCount = await prisma.like.count({
        where: { memoryId }
      });

      return NextResponse.json({
        action: 'liked',
        likeCount,
        hasLiked: true
      });
    }
  } catch (error) {
    console.error('API: Failed to toggle like:', error);
    return NextResponse.json({ error: 'Failed to toggle like' }, { status: 500 });
  }
}