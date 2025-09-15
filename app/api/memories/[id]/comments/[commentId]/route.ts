import { NextRequest, NextResponse } from 'next/server';
import { prisma, withDatabaseRetry } from '../../../../../../lib/database';

// DELETE /api/memories/[id]/comments/[commentId] - Delete a comment (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const { id, commentId } = await params;
    const memoryId = parseInt(id);
    const commentIdNum = parseInt(commentId);

    if (isNaN(memoryId) || isNaN(commentIdNum)) {
      console.error('API: Invalid IDs provided - memory:', id, 'comment:', commentId);
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    console.log(`API: Deleting comment ${commentIdNum} from memory ${memoryId}`);

    // Verify comment exists and belongs to the memory
    const comment = await withDatabaseRetry(() =>
      prisma.comment.findUnique({
        where: { id: commentIdNum },
        select: { id: true, memoryId: true }
      })
    );

    if (!comment) {
      console.error(`API: Comment ${commentIdNum} not found`);
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    if (comment.memoryId !== memoryId) {
      console.error(`API: Comment ${commentIdNum} does not belong to memory ${memoryId}`);
      return NextResponse.json({ error: 'Comment does not belong to this memory' }, { status: 400 });
    }

    // Delete the comment
    await withDatabaseRetry(() =>
      prisma.comment.delete({
        where: { id: commentIdNum }
      })
    );

    console.log(`API: Comment ${commentIdNum} deleted successfully from memory ${memoryId}`);

    return NextResponse.json({ success: true, message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('API: Failed to delete comment:', error);
    // Check if it's a database connection error
    if (error instanceof Error && error.message.includes('connect')) {
      console.error('API: Database connection error:', error.message);
      return NextResponse.json({ error: 'Database connection failed' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
  }
}

// PATCH /api/memories/[id]/comments/[commentId] - Hide/unhide a comment (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const { id, commentId } = await params;
    const memoryId = parseInt(id);
    const commentIdNum = parseInt(commentId);

    if (isNaN(memoryId) || isNaN(commentIdNum)) {
      console.error('API: Invalid IDs provided for comment update - memory:', id, 'comment:', commentId);
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    console.log(`API: Updating comment ${commentIdNum} visibility`);

    const body = await request.json();
    const { isHidden } = body;

    if (typeof isHidden !== 'boolean') {
      console.error('API: Invalid isHidden value:', isHidden);
      return NextResponse.json({ error: 'isHidden must be a boolean' }, { status: 400 });
    }

    // Update the comment
    const updatedComment = await withDatabaseRetry(() =>
      prisma.comment.update({
        where: { id: commentIdNum },
        data: { isHidden },
        select: {
          id: true,
          isHidden: true
        }
      })
    );

    console.log(`API: Comment ${commentIdNum} ${isHidden ? 'hidden' : 'unhidden'} successfully`);

    return NextResponse.json(updatedComment);
  } catch (error) {
    console.error('API: Failed to update comment:', error);
    // Check if it's a database connection error
    if (error instanceof Error && error.message.includes('connect')) {
      console.error('API: Database connection error:', error.message);
      return NextResponse.json({ error: 'Database connection failed' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to update comment' }, { status: 500 });
  }
}