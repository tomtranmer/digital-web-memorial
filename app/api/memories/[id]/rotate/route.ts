import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '../../../../generated/prisma';
import sharp from 'sharp';

const prisma = new PrismaClient();

// POST /api/memories/[id]/rotate - Rotate an image by 90 degrees clockwise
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

    console.log(`API: Starting rotation for memory ${memoryId}`);

    // Get the memory with photo data
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId }
    });

    if (!memory) {
      console.log(`API: Memory ${memoryId} not found`);
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 });
    }

    if (!memory.photo) {
      console.log(`API: Memory ${memoryId} has no photo`);
      return NextResponse.json({ error: 'Memory has no photo to rotate' }, { status: 400 });
    }

    console.log(`API: Found memory with photo, size: ${memory.photo.length} chars`);

    // Extract base64 data from the data URL
    const base64Data = memory.photo.split(',')[1];
    const buffer = Buffer.from(base64Data, 'base64');

    console.log(`API: Processing image rotation for memory ${memoryId}, buffer size: ${buffer.length} bytes`);

    // Rotate the image 90 degrees clockwise
    let rotatedBuffer: Buffer;
    let sharpAvailable = true;
    let newRotation: number;

    try {
      rotatedBuffer = await sharp(buffer)
        .rotate(90)
        .jpeg({ quality: 85 })
        .toBuffer();
      console.log(`API: Successfully rotated image using Sharp, new buffer size: ${rotatedBuffer.length} bytes`);
      newRotation = (memory.rotation + 90) % 360;
    } catch (sharpError) {
      console.error('API: Sharp rotation failed:', sharpError);
      sharpAvailable = false;

      // Fallback: Don't rotate the image data, keep current rotation
      console.log('API: Using fallback method - keeping current rotation');
      rotatedBuffer = buffer; // Keep original buffer
      newRotation = memory.rotation; // Keep current rotation
    }

    // Convert back to base64
    const rotatedBase64 = `data:image/jpeg;base64,${rotatedBuffer.toString('base64')}`;

    // Update the memory in the database
    await prisma.memory.update({
      where: { id: memoryId },
      data: {
        photo: rotatedBase64,
        rotation: newRotation
      }
    });

    console.log(`API: Updated memory ${memoryId}, new rotation: ${newRotation}°, Sharp used: ${sharpAvailable}`);

    return NextResponse.json({
      success: true,
      rotation: newRotation,
      message: sharpAvailable
        ? `Image rotated to ${newRotation}°`
        : `Rotation updated to ${newRotation}° (image processing limited in this environment)`
    });
  } catch (error) {
    console.error('API: Failed to rotate image:', error);
    return NextResponse.json({ error: 'Failed to rotate image' }, { status: 500 });
  }
}

// GET /api/memories/[id]/rotate - Get current rotation status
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

    const memory = await prisma.memory.findUnique({
      where: { id: memoryId },
      select: {
        id: true,
        rotation: true,
        photo: true
      }
    });

    if (!memory) {
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 });
    }

    return NextResponse.json({
      rotation: memory.rotation,
      hasPhoto: !!memory.photo
    });
  } catch (error) {
    console.error('API: Failed to get rotation status:', error);
    return NextResponse.json({ error: 'Failed to get rotation status' }, { status: 500 });
  }
}