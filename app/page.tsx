'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import LikeButton from '../components/LikeButton';
import CommentSection from '../components/CommentSection';
import RotatableImage from '../components/RotatableImage';

interface Memory {
  id: number;
  text: string | null;
  photo: string | null;
  photoType: string | null;
  youtubeUrl: string | null;
  createdAt: string;
  likeCount?: number;
  hasLiked?: boolean;
  rotation?: number;
}

interface PaginationInfo {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

interface MemoriesResponse {
  memories: Memory[];
  pagination: PaginationInfo;
}

const YT_VIDEO = "_k2Ir6nJgTk";

function getYouTubeVideoId(input: string): string {
  // If input is already a video ID (11 characters), return it
  if (input && input.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }

  // Otherwise, try to extract from URL
  const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/;
  const match = input.match(regex);
  return match ? match[1] : '';
}

export default function Home() {
  const [shuffledMemories, setShuffledMemories] = useState<Memory[]>([]);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [lightboxAlt, setLightboxAlt] = useState<string>('');
  const [lightboxMemory, setLightboxMemory] = useState<Memory | null>(null);

  // Slideshow state
  const [isSlideshowActive, setIsSlideshowActive] = useState(false);
  const [slideshowIndex, setSlideshowIndex] = useState(0);

  // Dark mode state
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Pagination state
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const LIMIT = 5;

  // Fetch memories with pagination
  const fetchMemories = useCallback(async (currentOffset = 0, append = false) => {
    try {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      const response = await fetch(`/api/memories?limit=${LIMIT}&offset=${currentOffset}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: MemoriesResponse = await response.json();

      // Safety check: ensure data.memories exists and is an array
      if (!data.memories || !Array.isArray(data.memories)) {
        console.error('Invalid API response: memories is not an array', data);
        throw new Error('Invalid API response format');
      }

      if (append) {
        setShuffledMemories(prev => {
          // Safety check: ensure prev is an array
          const safeArray = Array.isArray(prev) ? prev : [];
          // Filter out any potential duplicates based on memory ID
          const existingIds = new Set(safeArray.map(m => m.id));
          const newMemories = data.memories.filter(memory => !existingIds.has(memory.id));
          // Update offset based on actual new memories added
          setOffset(currentOffset + newMemories.length);
          return [...safeArray, ...newMemories];
        });
      } else {
        setShuffledMemories(data.memories);
        setOffset(data.memories.length);
      }

      setHasMore(data.pagination.hasMore);
    } catch (error) {
      console.error('Failed to fetch memories:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, []);

  // Load more memories
  const loadMoreMemories = useCallback(() => {
    if (!isLoadingMore && hasMore) {
      fetchMemories(offset, true);
    }
  }, [isLoadingMore, hasMore, offset, fetchMemories]);

  useEffect(() => {
    fetchMemories();
  }, [fetchMemories]);

  // Infinite scroll detection
  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop
        >= document.documentElement.offsetHeight - 1000 && // 1000px before bottom
        !isLoadingMore &&
        hasMore
      ) {
        loadMoreMemories();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoadingMore, hasMore, offset, loadMoreMemories]);

  // Dark mode detection
  useEffect(() => {
    // Check if user prefers dark mode
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDarkMode(prefersDark);

    // Listen for changes in color scheme preference
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setIsDarkMode(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const openLightbox = (imageSrc: string, alt: string, memory?: Memory) => {
    setLightboxImage(imageSrc);
    setLightboxAlt(alt);
    setLightboxMemory(memory || null);
  };

  const closeLightbox = () => {
    setLightboxImage(null);
    setLightboxAlt('');
    setLightboxMemory(null);
  };

  // Randomize memories order
  const randomizeMemories = () => {
    // Safety check: ensure shuffledMemories is an array
    if (!Array.isArray(shuffledMemories)) {
      console.error('Cannot randomize: shuffledMemories is not an array', shuffledMemories);
      return;
    }
    const shuffled = [...shuffledMemories].sort(() => Math.random() - 0.5);
    setShuffledMemories(shuffled);
  };

  // Start slideshow
  const startSlideshow = () => {
    if (Array.isArray(shuffledMemories) && shuffledMemories.length > 0) {
      setSlideshowIndex(0);
      setIsSlideshowActive(true);
    }
  };

  // Navigate slideshow
  const nextSlide = useCallback(() => {
    if (Array.isArray(shuffledMemories) && shuffledMemories.length > 0) {
      setSlideshowIndex((prev) => (prev + 1) % shuffledMemories.length);
    }
  }, [shuffledMemories?.length]);

  const prevSlide = useCallback(() => {
    if (Array.isArray(shuffledMemories) && shuffledMemories.length > 0) {
      setSlideshowIndex((prev) => (prev - 1 + shuffledMemories.length) % shuffledMemories.length);
    }
  }, [shuffledMemories?.length]);

  // Close slideshow
  const closeSlideshow = () => {
    setIsSlideshowActive(false);
  };

  // Toggle dark mode manually
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  // Handle keyboard navigation for slideshow
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!isSlideshowActive) return;

      switch (e.key) {
        case 'ArrowRight':
        case ' ':
          e.preventDefault();
          nextSlide();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          prevSlide();
          break;
        case 'Escape':
          e.preventDefault();
          closeSlideshow();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [isSlideshowActive, nextSlide, prevSlide]);

  return (
    <div className={`min-h-screen p-8 transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-gradient-to-b from-gray-900 to-gray-800 text-gray-100' 
        : 'bg-gradient-to-b from-gray-50 to-gray-100 text-gray-900'
    }`}>
      <header className="text-center mb-12">
        <h1 className={`text-5xl font-serif font-bold mb-6 tracking-wide ${
          isDarkMode ? 'text-gray-100' : 'text-gray-800'
        }`}>In Loving Memory</h1>
        <div className="mb-8">
          <Image
            src="/hero.png"
            alt="Photo of Neil Martin Tranmer"
            width={250}
            height={250}
            className="mx-auto rounded-full border-8 border-white shadow-xl mb-6"
          />
          <div className={`max-w-3xl mx-auto p-8 rounded-r-lg shadow-lg border-l-8 ${
            isDarkMode 
              ? 'bg-gray-800 border-blue-400' 
              : 'bg-white border-blue-600'
          }`}>
            <p className={`text-xl leading-relaxed font-medium mb-6 ${
              isDarkMode ? 'text-gray-200' : 'text-gray-700'
            }`}>
              It is with great sadness that we regret to announce the passing of Neil Martin Tranmer on September 10th, 2025.
            </p>

            <p className={`text-lg leading-relaxed mb-6 ${
              isDarkMode ? 'text-gray-300' : 'text-gray-700'
            }`}>
              He was a true Artist, a beloved husband, father, gramps, uncle, cousin and friend to all. His memory will always remain with us and will live on in our hearts forever. His example of sharing his positive ray of light and his creativity to all those who know him will continue to guide us along the way.
            </p>

            <div className="text-center mb-6">
              <p className={`text-2xl font-serif font-bold tracking-wide ${
                isDarkMode ? 'text-gray-100' : 'text-gray-800'
              }`}>
                April 17, 1957 - September 10, 2025
              </p>
            </div>

            <p className={`text-lg leading-relaxed mb-6 ${
              isDarkMode ? 'text-gray-300' : 'text-gray-700'
            }`}>
              After a struggle this year with illness and ailments, Neil passed peacefully in his sleep as his body decided that it was time to finally rest. He has travelled the world, skiied mountains, sailed with friends, flew airplanes and created beautiful art with every breath. He was happiest when surrounded by family and friends, sharing stories, laughter, and good times. He is deeply missed.
            </p>

            <div className={`text-center pt-6 ${
              isDarkMode ? 'border-gray-600' : 'border-gray-200'
            } border-t`}>
              <p className={`text-base italic font-medium ${
                isDarkMode ? 'text-gray-400' : 'text-gray-600'
              }`}>
                &ldquo;Beloved by all who knew him&rdquo;
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 max-w-4xl mx-auto">
            <Image src="/banner/IMG_1310.jpeg" alt="Memorial photo 1" width={150} height={150} className="w-full h-auto rounded-lg shadow-md hover:shadow-lg transition-shadow" />
            <Image src="/banner/IMG_3887.jpeg" alt="Memorial photo 2" width={150} height={150} className="w-full h-auto rounded-lg shadow-md hover:shadow-lg transition-shadow" />
            <Image src="/banner/IMG_7961.jpeg" alt="Memorial photo 5" width={150} height={150} className="w-full h-auto rounded-lg shadow-md hover:shadow-lg transition-shadow" />
            <Image src="/banner/IMG_4123.jpeg" alt="Memorial photo 3" width={150} height={150} className="w-full h-auto rounded-lg shadow-md hover:shadow-lg transition-shadow" />
            <Image src="/banner/IMG_4626.jpeg" alt="Memorial photo 4" width={150} height={150} className="w-full h-auto rounded-lg shadow-md hover:shadow-lg transition-shadow" />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/submit" className={`inline-block font-semibold px-8 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 ${
            isDarkMode 
              ? 'bg-blue-700 hover:bg-blue-600 text-blue-100' 
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}>
            Share a Memory
          </Link>
          <button
            onClick={toggleDarkMode}
            className={`inline-block font-semibold px-6 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 ${
              isDarkMode 
                ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' 
                : 'bg-gray-600 hover:bg-gray-700 text-white'
            }`}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? '☀️ Light' : '🌙 Dark'}
          </button>
        </div>
      </header>
      <main className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h2 className={`text-3xl font-serif font-bold mb-4 ${
            isDarkMode ? 'text-gray-100' : 'text-gray-800'
          }`}>Shared Memories</h2>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={randomizeMemories}
              className={`font-semibold px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${
                isDarkMode 
                  ? 'bg-purple-700 hover:bg-purple-600 text-purple-100' 
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
              disabled={!Array.isArray(shuffledMemories) || shuffledMemories.length === 0}
            >
              🔀 Randomize Order
            </button>
            <button
              onClick={startSlideshow}
              className={`font-semibold px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 ${
                isDarkMode 
                  ? 'bg-green-700 hover:bg-green-600 text-green-100' 
                  : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
              disabled={!Array.isArray(shuffledMemories) || shuffledMemories.length === 0}
            >
              ▶️ Start Slideshow
            </button>
          </div>
        </div>

        {/* Loading indicator for initial load */}
        {isLoading && (!Array.isArray(shuffledMemories) || shuffledMemories.length === 0) && (
          <div className="text-center py-12">
            <div className={`inline-block animate-spin rounded-full h-8 w-8 border-b-2 ${
              isDarkMode ? 'border-blue-400' : 'border-blue-600'
            }`}></div>
            <p className={`mt-4 text-lg ${
              isDarkMode ? 'text-gray-300' : 'text-gray-600'
            }`}>
              Loading memories...
            </p>
          </div>
        )}

        {/* Memories Grid */}
        {!isLoading && Array.isArray(shuffledMemories) && shuffledMemories.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shuffledMemories.map((memory, index) => (
              <div key={`${memory.id}-${index}`} className={`p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border-l-4 ${
                isDarkMode 
                  ? 'bg-gray-800 border-blue-400 hover:shadow-xl' 
                  : 'bg-white border-blue-500 hover:shadow-lg'
              }`}>
              {memory.photo && (
                <div className="mb-4">
                  <RotatableImage
                    src={memory.photo}
                    alt="Memory photo"
                    width={400}
                    height={300}
                    rotation={memory.rotation}
                    className="w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => openLightbox(memory.photo!, 'Memory photo', memory)}
                  />
                </div>
              )}
              {memory.youtubeUrl && (
                <div className="mb-4">
                  <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                    <iframe
                      src={`https://www.youtube.com/embed/${getYouTubeVideoId(memory.youtubeUrl)}`}
                      title="YouTube video"
                      className="absolute top-0 left-0 w-full h-full rounded-lg"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
              {memory.text && <p className={`mb-3 leading-relaxed ${
                isDarkMode ? 'text-gray-200' : 'text-gray-700'
              }`}>{memory.text}</p>}
              <div className="flex items-center justify-between">
                <p className={`text-sm italic ${
                  isDarkMode ? 'text-gray-400' : 'text-gray-500'
                }`}>{new Date(memory.createdAt).toLocaleDateString()}</p>
                <LikeButton
                  memoryId={memory.id}
                  initialLikeCount={memory.likeCount || 0}
                  initialHasLiked={memory.hasLiked || false}
                />
              </div>
              <CommentSection
                memoryId={memory.id}
                isAdmin={false}
                isDarkMode={isDarkMode}
              />
            </div>
          ))}
        </div>
        )}

        {/* Loading indicator for loading more memories */}
        {isLoadingMore && (
          <div className="text-center py-8">
            <div className={`inline-block animate-spin rounded-full h-6 w-6 border-b-2 ${
              isDarkMode ? 'border-blue-400' : 'border-blue-600'
            }`}></div>
            <p className={`mt-2 text-sm ${
              isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Loading more memories...
            </p>
          </div>
        )}

        {/* No more memories message */}
        {!isLoading && !hasMore && Array.isArray(shuffledMemories) && shuffledMemories.length > 0 && (
          <div className="text-center py-8">
            <p className={`text-lg ${
              isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`}>
              You&apos;ve seen all current memories! 🎉
            </p>
          </div>
        )}
      </main>

      {/* Memorial Video Section */}
      <section className="max-w-4xl mx-auto mt-16 mb-8">
        <div className={`rounded-lg shadow-lg overflow-hidden ${
          isDarkMode ? 'bg-gray-800' : 'bg-white'
        }`}>
          <div className="p-6 text-center">
            <h3 className={`text-2xl font-serif font-bold mb-4 ${
              isDarkMode ? 'text-gray-100' : 'text-gray-800'
            }`}>A Tribute to Neil</h3>
            {/* <p className="text-gray-600 mb-6">Watch this special video tribute remembering Neil's life and legacy.</p> */}
          </div>
          <div className="aspect-video">
            <iframe
              // src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&mute=1&controls=1&modestbranding=1&rel=0&loop=1&playlist=dQw4w9WgXcQ"
              src={"https://www.youtube.com/embed/"+YT_VIDEO+"?autoplay=1&mute=1&controls=1&modestbranding=1&rel=0&loop=1&playlist="+YT_VIDEO}
              title="Memorial Video Tribute"
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
            <div className="text-center">COMING SOON</div>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={closeLightbox}
        >
          <div className="relative max-w-4xl max-h-full">
            <RotatableImage
              src={lightboxImage}
              alt={lightboxAlt}
              width={800}
              height={600}
              rotation={lightboxMemory?.rotation}
              className="max-w-full max-h-full object-contain rounded-lg"
              onClick={(e) => e?.stopPropagation()}
            />
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 bg-white hover:bg-gray-100 rounded-full p-2 shadow-lg transition-colors"
              aria-label="Close lightbox"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 6L6 18M6 6L18 18" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Slideshow Modal */}
      {isSlideshowActive && Array.isArray(shuffledMemories) && shuffledMemories.length > 0 && (
        <div className={`fixed inset-0 flex items-center justify-center z-50 ${
          isDarkMode 
            ? 'bg-black bg-opacity-90' 
            : 'bg-white bg-opacity-95'
        }`}>
          <div className="relative w-full h-full flex items-center justify-center p-4">
            {/* Close button */}
            <button
              onClick={closeSlideshow}
              className={`absolute top-4 right-4 rounded-full p-3 shadow-lg transition-colors z-10 ${
                isDarkMode 
                  ? 'bg-white hover:bg-gray-100' 
                  : 'bg-gray-800 hover:bg-gray-700'
              }`}
              aria-label="Close slideshow"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 6L6 18M6 6L18 18" stroke={isDarkMode ? "black" : "white"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>

            {/* Navigation buttons */}
            <button
              onClick={prevSlide}
              className={`absolute left-4 top-1/2 transform -translate-y-1/2 rounded-full p-4 shadow-lg transition-colors z-10 ${
                isDarkMode 
                  ? 'bg-white hover:bg-gray-100' 
                  : 'bg-gray-800 hover:bg-gray-700'
              }`}
              aria-label="Previous slide"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M15 18L9 12L15 6" stroke={isDarkMode ? "black" : "white"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button
              onClick={nextSlide}
              className={`absolute right-4 top-1/2 transform -translate-y-1/2 rounded-full p-4 shadow-lg transition-colors z-10 ${
                isDarkMode 
                  ? 'bg-white hover:bg-gray-100' 
                  : 'bg-gray-800 hover:bg-gray-700'
              }`}
              aria-label="Next slide"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 18L15 12L9 6" stroke={isDarkMode ? "black" : "white"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>

            {/* Current memory content */}
            <div className="max-w-4xl max-h-full flex flex-col items-center justify-center text-center">
              {shuffledMemories[slideshowIndex].photo && (
                <div className="mb-6">
                  <RotatableImage
                    src={shuffledMemories[slideshowIndex].photo!}
                    alt="Memory photo"
                    width={600}
                    height={400}
                    rotation={shuffledMemories[slideshowIndex].rotation}
                    className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-2xl"
                  />
                </div>
              )}

              {shuffledMemories[slideshowIndex].youtubeUrl && (
                <div className="mb-6 w-full max-w-2xl">
                  <div className="relative" style={{ paddingBottom: '56.25%' }}>
                    <iframe
                      src={`https://www.youtube.com/embed/${getYouTubeVideoId(shuffledMemories[slideshowIndex].youtubeUrl!)}?autoplay=1&controls=1&modestbranding=1&rel=0`}
                      title="Memory YouTube video"
                      className="absolute top-0 left-0 w-full h-full rounded-lg shadow-2xl"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {shuffledMemories[slideshowIndex].text && (
                <div className={`backdrop-blur-sm rounded-lg p-6 mb-4 max-w-2xl ${
                  isDarkMode 
                    ? 'bg-white bg-opacity-10' 
                    : 'bg-black bg-opacity-20'
                }`}>
                  <p className={`text-lg leading-relaxed ${
                    isDarkMode ? 'text-gray-900' : 'text-white'
                  }`}>
                    {shuffledMemories[slideshowIndex].text}
                  </p>
                </div>
              )}

              <div className={`text-sm opacity-75 ${
                isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>
                {new Date(shuffledMemories[slideshowIndex].createdAt).toLocaleDateString()}
              </div>

              {/* Progress indicator */}
              <div className={`mt-6 text-sm opacity-75 ${
                isDarkMode ? 'text-white' : 'text-gray-900'
              }`}>
                {slideshowIndex + 1} of {Array.isArray(shuffledMemories) ? shuffledMemories.length : 0}
              </div>
            </div>

            {/* Instructions */}
            <div className={`absolute bottom-4 left-1/2 transform -translate-x-1/2 text-sm opacity-60 text-center ${
              isDarkMode ? 'text-white' : 'text-gray-900'
            }`}>
              Use arrow keys or click buttons to navigate • Press ESC to exit
            </div>
          </div>
        </div>
      )}

      <footer className={`text-center mt-16 py-8 border-t ${
        isDarkMode ? 'border-gray-600' : 'border-gray-300'
      }`}>
        <p className={`font-medium mb-2 ${
          isDarkMode ? 'text-gray-300' : 'text-gray-600'
        }`}>In loving memory of Neil Martin Tranmer</p>
        <p className={`text-sm mb-4 ${
          isDarkMode ? 'text-gray-400' : 'text-gray-500'
        }`}>September 10th, 2025</p>
        <Link href="/admin" className={`text-sm underline ${
          isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'
        }`}>
          Admin
        </Link>
      </footer>
    </div>
  );
}
