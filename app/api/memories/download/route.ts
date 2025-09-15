import { NextResponse } from 'next/server';
import { PrismaClient } from '../../../generated/prisma';
import archiver from 'archiver';
import { PassThrough } from 'stream';

const prisma = new PrismaClient();

export async function GET() {
  try {
    // Get all memories with photos
    const memoriesWithPhotos = await prisma.memory.findMany({
      where: {
        photo: {
          not: null
        },
        isHidden: false // Only include visible memories
      },
      select: {
        id: true,
        photo: true,
        photoType: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (memoriesWithPhotos.length === 0) {
      return NextResponse.json({ error: 'No images found to download' }, { status: 404 });
    }

    // Create a PassThrough stream for the ZIP archive
    const stream = new PassThrough();
    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression
    });

    // Pipe archive to stream
    archive.pipe(stream);

    // Add each image to the ZIP archive
    for (const memory of memoriesWithPhotos) {
      if (memory.photo) {
        try {
          // Extract base64 data from data URL
          const base64Data = memory.photo.split(',')[1];
          const buffer = Buffer.from(base64Data, 'base64');

          // Create filename with memory ID and date
          const date = new Date(memory.createdAt).toISOString().split('T')[0];
          const extension = memory.photoType?.includes('jpeg') || memory.photoType?.includes('jpg') ? 'jpg' :
                           memory.photoType?.includes('png') ? 'png' :
                           memory.photoType?.includes('gif') ? 'gif' :
                           memory.photoType?.includes('webp') ? 'webp' : 'jpg';

          const filename = `memory_${memory.id}_${date}.${extension}`;

          // Add file to archive
          archive.append(buffer, { name: filename });
        } catch (error) {
          console.warn(`Failed to process image for memory ${memory.id}:`, error);
          // Continue with other images
        }
      }
    }

    // Finalize the archive
    archive.finalize();

    // Collect all chunks into a single buffer
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const zipBuffer = Buffer.concat(chunks);

    // Generate filename with current date
    const currentDate = new Date().toISOString().split('T')[0];
    const zipFilename = `memorial_images_${currentDate}.zip`;

    // Return ZIP file as response
    return new NextResponse(zipBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${zipFilename}"`,
        'Content-Length': zipBuffer.length.toString(),
      },
    });

  } catch (error) {
    console.error('API: Failed to create bulk download:', error);
    return NextResponse.json({ error: 'Failed to create download' }, { status: 500 });
  }
}