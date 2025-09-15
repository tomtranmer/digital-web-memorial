'use client';

import Image from 'next/image';

interface RotatableImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  rotation?: number;
  previewRotation?: number; // For showing preview during editing
  isEditing?: boolean; // Whether image is in edit/preview mode
  className?: string;
  onClick?: (e?: React.MouseEvent) => void;
  priority?: boolean;
}

export default function RotatableImage({
  src,
  alt,
  width,
  height,
  rotation = 0,
  previewRotation,
  isEditing = false,
  className = '',
  onClick,
  priority = false
}: RotatableImageProps) {
  // Use previewRotation if in editing mode, otherwise no CSS rotation (Sharp handles actual rotation)
  const displayRotation = isEditing && previewRotation !== undefined ? previewRotation : 0;
  
  // Add editing visual indicators
  const editingClasses = isEditing 
    ? 'ring-4 ring-blue-500 ring-opacity-60 shadow-lg scale-105' 
    : '';
  
  const containerClasses = `${editingClasses} transition-all duration-300 ease-in-out`;
  
  return (
    <div
      style={{
        transform: `rotate(${displayRotation}deg)`,
        transformOrigin: 'center center',
        display: 'inline-block',
        lineHeight: 0 // Prevents extra spacing around images
      }}
      className={containerClasses}
      title={isEditing 
        ? `Preview: Will be rotated to ${(rotation + 90) % 360}°` 
        : (rotation !== 0 ? `Rotated ${rotation}°` : undefined)
      }
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        onClick={onClick}
        priority={priority}
      />
    </div>
  );
}