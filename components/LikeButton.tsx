'use client';

import { useState } from 'react';

interface LikeButtonProps {
  memoryId: number;
  initialLikeCount: number;
  initialHasLiked: boolean;
}

export default function LikeButton({ memoryId, initialLikeCount, initialHasLiked }: LikeButtonProps) {
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [hasLiked, setHasLiked] = useState(initialHasLiked);
  const [isLoading, setIsLoading] = useState(false);

  const handleLike = async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/memories/${memoryId}/likes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setLikeCount(data.likeCount);
        setHasLiked(data.hasLiked);
      } else {
        console.error('Failed to toggle like:', response.statusText);
      }
    } catch (error) {
      console.error('Error toggling like:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleLike}
      disabled={isLoading}
      className={`flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-200 ${
        hasLiked
          ? 'bg-red-100 text-red-600 hover:bg-red-200'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      title={hasLiked ? 'Unlike this memory' : 'Like this memory'}
    >
      <svg
        className={`w-5 h-5 transition-transform duration-200 ${
          hasLiked ? 'fill-current scale-110' : 'stroke-current fill-none'
        }`}
        viewBox="0 0 24 24"
        strokeWidth={hasLiked ? 0 : 2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
      <span className="text-sm font-medium">
        {likeCount > 0 ? likeCount : ''}
      </span>
    </button>
  );
}