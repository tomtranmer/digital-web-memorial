import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '../../../generated/prisma';

const prisma = new PrismaClient();

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const memoryId = parseInt(id);

    if (isNaN(memoryId)) {
      return NextResponse.json({ error: 'Invalid memory ID' }, { status: 400 });
    }

    // Check if memory exists
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId },
    });

    if (!memory) {
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 });
    }

    // Delete the memory
    await prisma.memory.delete({
      where: { id: memoryId },
    });

    console.log('API: Memory deleted successfully', { id: memoryId });
    return NextResponse.json({ message: 'Memory deleted successfully' });
  } catch (error) {
    console.error('API: Failed to delete memory', error);
    return NextResponse.json({ error: 'Failed to delete memory' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const memoryId = parseInt(id);

    if (isNaN(memoryId)) {
      return NextResponse.json({ error: 'Invalid memory ID' }, { status: 400 });
    }

    // Check if memory exists
    const memory = await prisma.memory.findUnique({
      where: { id: memoryId },
    });

    if (!memory) {
      return NextResponse.json({ error: 'Memory not found' }, { status: 404 });
    }

    // Toggle the hidden status
    const updatedMemory = await prisma.memory.update({
      where: { id: memoryId },
      data: { isHidden: !memory.isHidden },
    });

    console.log('API: Memory visibility toggled successfully', {
      id: memoryId,
      isHidden: updatedMemory.isHidden
    });
    return NextResponse.json({
      message: `Memory ${updatedMemory.isHidden ? 'hidden' : 'unhidden'} successfully`,
      isHidden: updatedMemory.isHidden
    });
  } catch (error) {
    console.error('API: Failed to toggle memory visibility', error);
    return NextResponse.json({ error: 'Failed to toggle memory visibility' }, { status: 500 });
  }
}
