import { NextRequest, NextResponse } from 'next/server';
import { prisma, withDatabaseRetry } from '../../../lib/database';
import { logger, logImage, logApi } from '../../../lib/logger';

// Define types for better type safety
type MemoryWithLikes = {
  id: number;
  text: string | null;
  photo: string | null;
  photoType: string | null;
  youtubeUrl: string | null;
  isHidden: boolean;
  rotation: number | null;
  createdAt: Date;
  likes: {
    id: number;
    ipAddress: string;
  }[];
};

type LikeData = {
  id: number;
  ipAddress: string;
};

// Image processing function with Vercel compatibility
async function processImage(buffer: ArrayBuffer): Promise<{ processedBuffer: Buffer; finalSize: number; mimeType: string }> {
  const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
  const QUALITY_STEP = 5; // Quality reduction step
  const MAX_WIDTH = 1920; // Maximum width for resizing

  // Convert ArrayBuffer to Buffer properly
  const inputBuffer = Buffer.from(new Uint8Array(buffer));
  let processedBuffer: Buffer = inputBuffer;
  let currentQuality = 85; // Start with good quality

  try {
    // Check if Sharp is available (may fail in some serverless environments)
    const sharp = (await import('sharp')).default;
    
    // First, try resizing if the image is very large
    try {
      const metadata = await sharp(processedBuffer).metadata();

      if (metadata.width && metadata.width > MAX_WIDTH) {
        // Resize maintaining aspect ratio
        const aspectRatio = metadata.height! / metadata.width!;
        const newHeight = Math.round(MAX_WIDTH * aspectRatio);

        const resizedBuffer = await sharp(processedBuffer)
          .resize(MAX_WIDTH, newHeight, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality: currentQuality })
          .toBuffer();

        processedBuffer = Buffer.from(resizedBuffer);

        logImage.processing('resized', {
          from: `${metadata.width}x${metadata.height}`,
          to: `${MAX_WIDTH}x${newHeight}`
        });
      }
    } catch (resizeError) {
      logger.warn('Image resize failed, continuing with original', { error: String(resizeError) });
    }

    // If still too large, reduce quality iteratively
    while (processedBuffer.length > MAX_SIZE_BYTES && currentQuality > 10) {
      try {
        const compressedBuffer = await sharp(processedBuffer)
          .jpeg({ quality: currentQuality })
          .toBuffer();

        processedBuffer = Buffer.from(compressedBuffer);

        logImage.processing('quality reduced', {
          quality: currentQuality,
          size: `${(processedBuffer.length / 1024 / 1024).toFixed(2)}MB`
        });

        currentQuality -= QUALITY_STEP;
      } catch (qualityError) {
        logger.error('Image quality reduction failed', qualityError as Error);
        break;
      }
    }

    // Final check - if still too large, try more aggressive compression
    if (processedBuffer.length > MAX_SIZE_BYTES) {
      try {
        const finalBuffer = await sharp(processedBuffer)
          .jpeg({ quality: 10 }) // Very low quality as last resort
          .toBuffer();

        processedBuffer = Buffer.from(finalBuffer);

        logImage.processing('aggressive compression applied', {
          finalSize: `${(processedBuffer.length / 1024 / 1024).toFixed(2)}MB`
        });
      } catch (finalError) {
        logger.error('Image final compression failed', finalError as Error);

        // If Sharp fails completely, check if image is already small enough
        if (inputBuffer.length <= MAX_SIZE_BYTES) {
          logImage.processing('Sharp failed but original is small enough, using as-is');
          processedBuffer = inputBuffer;
        } else {
          throw new Error('Unable to compress image to acceptable size');
        }
      }
    }
  } catch (sharpError) {
    logger.error('Sharp library not available or failed', sharpError as Error);

    // Fallback: if Sharp fails entirely, check if original is acceptable
    if (inputBuffer.length <= MAX_SIZE_BYTES) {
      logImage.processing('Sharp unavailable, using original image');
      processedBuffer = inputBuffer;
    } else {
      throw new Error(`Image too large (${(inputBuffer.length / 1024 / 1024).toFixed(2)}MB). Maximum size is 5MB. Please compress the image before uploading.`);
    }
  }

  return {
    processedBuffer,
    finalSize: processedBuffer.length,
    mimeType: 'image/jpeg' // We convert everything to JPEG for consistency
  };
}

export async function GET(request: NextRequest) {
  try {
    // Get user's IP address for like status
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    // Parse pagination parameters
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '5'), 50); // Max 50 per request
    const offset = parseInt(searchParams.get('offset') || '0');

    const memories = await withDatabaseRetry(() =>
      prisma.memory.findMany({
        where: { isHidden: false },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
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
              id: true,
              ipAddress: true
            }
          }
        }
      })
    );

    // Add like count and user's like status to each memory
    const memoriesWithLikes = memories.map((memory: MemoryWithLikes) => ({
      ...memory,
      likeCount: memory.likes.length,
      hasLiked: memory.likes.some((like: LikeData) => like.ipAddress === ipAddress),
      likes: undefined // Remove the likes array from response
    }));

    // Get total count for pagination info
    const totalCount = await withDatabaseRetry(() =>
      prisma.memory.count({
        where: { isHidden: false }
      })
    );

    return NextResponse.json({
      memories: memoriesWithLikes,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      }
    });
  } catch (error) {
    logApi.error('fetch memories', error);
    return NextResponse.json({ error: 'Failed to fetch memories' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const text = formData.get('text') as string;
    const photo = formData.get('photo') as File;
    const youtubeUrl = formData.get('youtubeUrl') as string;

    // Check file size before processing
    if (photo && photo.size > 20 * 1024 * 1024) {
      logger.error('File too large', { size: photo.size });
      return NextResponse.json({
        error: 'File is too large. Maximum size is 20MB (will be compressed to under 5MB).'
      }, { status: 413 });
    }

    // Validate YouTube URL if provided
    let youtubeVideoId: string | null = null;
    if (youtubeUrl) {
      // More comprehensive regex to handle various YouTube URL formats
      const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
      const match = youtubeUrl.trim().match(youtubeRegex);

      if (!match) {
        logger.error('Invalid YouTube URL format', { url: youtubeUrl });
        return NextResponse.json({ error: 'Invalid YouTube video URL format' }, { status: 400 });
      }

      youtubeVideoId = match[1];
      logApi.request('YouTube video ID extracted', { originalUrl: youtubeUrl, videoId: youtubeVideoId });
    }

    logApi.request('memory submission', {
      hasText: !!text,
      hasPhoto: !!photo,
      hasYoutubeUrl: !!youtubeUrl,
      youtubeVideoId: youtubeVideoId,
      photoSize: photo?.size,
      photoType: photo?.type,
      textLength: text?.length
    });

    let photoData: string | null = null;
    let photoType: string | null = null;

    if (photo) {
      // Validate file type first
      if (!photo.type.startsWith('image/')) {
        logger.error('Invalid file type', { type: photo.type });
        return NextResponse.json({ error: 'Invalid file type. Only images are allowed' }, { status: 415 });
      }

      try {
        // Convert file to buffer for processing
        const bytes = await photo.arrayBuffer();
        const originalSize = bytes.byteLength;

        console.log('API: Processing image', {
          originalSize: (originalSize / 1024 / 1024).toFixed(2) + 'MB',
          type: photo.type,
          environment: process.env.VERCEL ? 'Vercel' : 'Local',
          platform: process.platform,
          node: process.version
        });

        // Process the image (resize/compress if needed)
        const { processedBuffer, finalSize, mimeType } = await processImage(bytes);

        // Convert processed buffer to base64
        photoData = `data:${mimeType};base64,${processedBuffer.toString('base64')}`;
        photoType = mimeType;

        logImage.success('photo processed', {
          originalSize: (originalSize / 1024 / 1024).toFixed(2) + 'MB',
          finalSize: (finalSize / 1024 / 1024).toFixed(2) + 'MB',
          compressionRatio: ((originalSize - finalSize) / originalSize * 100).toFixed(1) + '%'
        });

      } catch (processingError) {
        logger.error('Photo processing failed', processingError as Error, {
          originalSize: photo ? (photo.size / 1024 / 1024).toFixed(2) + 'MB' : 'unknown',
          type: photo?.type,
          environment: process.env.VERCEL ? 'Vercel' : 'Local'
        });

        // Provide more specific error messages
        let errorMessage = 'Failed to process image.';
        if (processingError instanceof Error) {
          if (processingError.message?.includes('unsupported')) {
            errorMessage += ' The image format may not be supported.';
          } else if (processingError.message?.includes('corrupt')) {
            errorMessage += ' The image file appears to be corrupted.';
          }
        } else {
          errorMessage += ' Please try a smaller or different image.';
        }

        return NextResponse.json({ error: errorMessage }, { status: 500 });
      }
    }

    try {
      const memory = await withDatabaseRetry(() =>
        prisma.memory.create({
          data: {
            text: text || null,
            photo: photoData,
            photoType: photoType,
            youtubeUrl: youtubeVideoId,
          },
        })
      );

      logApi.success('memory created', { id: memory.id });
      return NextResponse.json(memory, { status: 201 });
    } catch (dbError) {
      console.error('API: Database error', dbError);
      return NextResponse.json({ error: 'Failed to save memory to database' }, { status: 500 });
    }
  } catch (error) {
    logger.error('Unexpected error in POST /api/memories', error as Error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
