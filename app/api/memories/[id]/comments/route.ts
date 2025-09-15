import { NextRequest, NextResponse } from 'next/server';
import { prisma, withDatabaseRetry } from '../../../../../lib/database';

// GET /api/memories/[id]/comments - Get comments for a memory
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const memoryId = parseInt(id);
    if (isNaN(memoryId)) {
      console.error('API: Invalid memory ID provided:', id);
      return NextResponse.json({ error: 'Invalid memory ID' }, { status: 400 });
    }

    console.log(`API: Fetching comments for memory ${memoryId}`);

    const comments = await withDatabaseRetry(() =>
      prisma.comment.findMany({
        where: {
          memoryId,
          isHidden: false // Only show non-hidden comments
        },
        orderBy: {
          createdAt: 'asc'
        },
        select: {
          id: true,
          author: true,
          content: true,
          createdAt: true
        }
      })
    );

    console.log(`API: Found ${comments.length} comments for memory ${memoryId}`);
    return NextResponse.json(comments);
  } catch (error) {
    console.error('API: Failed to fetch comments for memory:', error);
    // Check if it's a database connection error
    if (error instanceof Error && error.message.includes('connect')) {
      console.error('API: Database connection error:', error.message);
      return NextResponse.json({ error: 'Database connection failed' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 });
  }
}

// POST /api/memories/[id]/comments - Add a new comment
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const memoryId = parseInt(id);
    if (isNaN(memoryId)) {
      console.error('API: Invalid memory ID provided for comment:', id);
      return NextResponse.json({ error: 'Invalid memory ID' }, { status: 400 });
    }

    console.log(`API: Adding comment to memory ${memoryId}`);

    // Verify memory exists and is not hidden
    const memory = await withDatabaseRetry(() =>
      prisma.memory.findUnique({
        where: { id: memoryId },
        select: { id: true, isHidden: true }
      })
    );

    if (!memory) {
      console.error(`API: Memory ${memoryId} not found`);
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 });
    }

    if (memory.isHidden) {
      console.error(`API: Cannot comment on hidden memory ${memoryId}`);
      return NextResponse.json({ error: 'Cannot comment on hidden memory' }, { status: 403 });
    }

    const body = await request.json();
    const { author, content } = body;

    // Validate input
    if (!content || content.trim().length === 0) {
      console.error('API: Comment content is required');
      return NextResponse.json({ error: 'Comment content is required' }, { status: 400 });
    }

    if (content.length > 1000) {
      console.error('API: Comment too long:', content.length, 'characters');
      return NextResponse.json({ error: 'Comment must be less than 1000 characters' }, { status: 400 });
    }

    if (author && author.length > 100) {
      console.error('API: Author name too long:', author.length, 'characters');
      return NextResponse.json({ error: 'Author name must be less than 100 characters' }, { status: 400 });
    }

    // Get user's IP address
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    console.log(`API: Creating comment for memory ${memoryId} by ${author || 'Anonymous'} from IP ${ipAddress}`);

    const comment = await withDatabaseRetry(() =>
      prisma.comment.create({
        data: {
          memoryId,
          author: author?.trim() || null,
          content: content.trim(),
          ipAddress
        },
        select: {
          id: true,
          author: true,
          content: true,
          createdAt: true
        }
      })
    );

    console.log(`API: Comment added successfully to memory ${memoryId}, comment ID: ${comment.id}`);

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    console.error('API: Failed to add comment:', error);
    // Check if it's a database connection error
    if (error instanceof Error && error.message.includes('connect')) {
      console.error('API: Database connection error:', error.message);
      return NextResponse.json({ error: 'Database connection failed' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
  }
}