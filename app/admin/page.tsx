'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import CommentSection from '../../components/CommentSection';
import RotatableImage from '../../components/RotatableImage';

interface Memory {
  id: number;
  text: string | null;
  photo: string | null;
  photoType: string | null;
  youtubeUrl: string | null;
  isHidden: boolean;
  createdAt: string;
  likeCount?: number;
  rotation?: number;
}

const ADMIN_PASSWORD = 'memorial2025'; // TODO: Move to environment variable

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

export default function Admin() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [rotatingMemories, setRotatingMemories] = useState<Set<number>>(new Set());
  const [rotatedMemories, setRotatedMemories] = useState<Set<number>>(new Set());
  const [previewingMemories, setPreviewingMemories] = useState<Set<number>>(new Set());

  useEffect(() => {
    // Check if already authenticated (could use localStorage or session)
    const authStatus = localStorage.getItem('adminAuthenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      fetchMemories();
    }
  }, []);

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

  const fetchMemories = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/memories/admin');
      if (response.ok) {
        const data = await response.json();
        console.log('Admin API Response:', data[0]); // Debug first memory
        console.log('Rotation values:', data.map((m: Memory) => ({ id: m.id, rotation: m.rotation, type: typeof m.rotation })));
        setMemories(data);
      } else {
        setError('Failed to load memories');
      }
    } catch (err) {
      console.error('Failed to fetch memories:', err);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Simple password check
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      localStorage.setItem('adminAuthenticated', 'true');
      fetchMemories();
    } else {
      setError('Incorrect password');
    }

    setLoading(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setPassword('');
    localStorage.removeItem('adminAuthenticated');
  };

  const deleteMemory = async (id: number) => {
    if (!confirm('Are you sure you want to delete this memory?')) return;

    try {
      const response = await fetch(`/api/memories/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setMemories(memories.filter(memory => memory.id !== id));
      } else {
        alert('Failed to delete memory');
      }
    } catch (err) {
      console.error('Failed to delete memory:', err);
      alert('Failed to delete memory');
    }
  };

  const toggleHidden = async (id: number) => {
    try {
      const response = await fetch(`/api/memories/${id}`, {
        method: 'PATCH',
      });

      if (response.ok) {
        const result = await response.json();
        // Update the memory in the local state
        setMemories(memories.map(memory =>
          memory.id === id
            ? { ...memory, isHidden: result.isHidden }
            : memory
        ));
      } else {
        alert('Failed to toggle memory visibility');
      }
    } catch (err) {
      console.error('Failed to toggle memory visibility:', err);
      alert('Failed to toggle memory visibility');
    }
  };

  const rotateImage = async (id: number) => {
    // If already previewing this image, commit the rotation
    if (previewingMemories.has(id)) {
      await commitRotation(id);
      return;
    }

    // Start preview mode
    setPreviewingMemories(prev => new Set(prev).add(id));
  };

  const commitRotation = async (id: number) => {
    // Remove from preview mode and add to rotating
    setPreviewingMemories(prev => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
    setRotatingMemories(prev => new Set(prev).add(id));

    try {
      const response = await fetch(`/api/memories/${id}/rotate`, {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();

        // Update the specific memory in the local state with new rotation
        setMemories(memories.map(memory =>
          memory.id === id
            ? { ...memory, rotation: result.rotation }
            : memory
        ));

        // Add to rotated set for success feedback
        setRotatedMemories(prev => new Set(prev).add(id));

        // Clear success feedback after 2 seconds
        setTimeout(() => {
          setRotatedMemories(prev => {
            const newSet = new Set(prev);
            newSet.delete(id);
            return newSet;
          });
        }, 2000);

        console.log(`Rotation successful: ${result.message}`);
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));

        // Show more specific error messages
        if (errorData.details && errorData.details.includes('Sharp library')) {
          alert(`Rotation failed: Image processing is not available in the current environment. The rotation setting has been updated, but the image may not appear rotated.`);
        } else {
          alert(`Failed to rotate image: ${errorData.error}`);
        }
      }
    } catch (err) {
      console.error('Failed to rotate image:', err);
      alert('Network error. Please try again.');
    } finally {
      // Remove from rotating set
      setRotatingMemories(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const cancelRotationPreview = (id: number) => {
    setPreviewingMemories(prev => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
  };

  const downloadAllImages = async () => {
    try {
      setLoading(true);

      const response = await fetch('/api/memories/download');

      if (response.ok) {
        // Create a blob from the response
        const blob = await response.blob();

        // Create a download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;

        // Get filename from response headers
        const contentDisposition = response.headers.get('content-disposition');
        let filename = 'memorial_images.zip';
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="(.+)"/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
        }

        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the URL object
        window.URL.revokeObjectURL(url);

        alert(`Successfully downloaded ${filename}`);
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        alert(`Failed to download images: ${errorData.error}`);
      }
    } catch (err) {
      console.error('Failed to download images:', err);
      alert('Failed to download images');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-center justify-center p-8">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <h1 className="text-2xl font-bold text-center text-gray-800 mb-6">Admin Access</h1>

          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label htmlFor="password" className="block text-gray-700 font-medium mb-2">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter admin password"
                required
              />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 disabled:transform-none"
            >
              {loading ? 'Authenticating...' : 'Login'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-blue-600 hover:text-blue-800 text-sm">
              ← Back to Memorial
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-8">
      <header className="max-w-6xl mx-auto mb-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
          <div className="flex gap-4">
            <button
              onClick={downloadAllImages}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Downloading...
                </>
              ) : (
                <>
                  📥 Download All Images
                </>
              )}
            </button>
            <Link
              href="/"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              View Site
            </Link>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto">
        <div className={`rounded-lg shadow-lg p-6 mb-8 ${
          isDarkMode ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-xl font-semibold mb-4 ${
            isDarkMode ? 'text-gray-100' : 'text-gray-800'
          }`}>Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className={`p-4 rounded-lg ${
              isDarkMode ? 'bg-blue-900' : 'bg-blue-50'
            }`}>
              <h3 className={`text-2xl font-bold ${
                isDarkMode ? 'text-blue-300' : 'text-blue-600'
              }`}>{memories.length}</h3>
              <p className={`${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>Total Memories</p>
            </div>
            <div className={`p-4 rounded-lg ${
              isDarkMode ? 'bg-green-900' : 'bg-green-50'
            }`}>
              <h3 className={`text-2xl font-bold ${
                isDarkMode ? 'text-green-300' : 'text-green-600'
              }`}>
                {memories.filter(m => !m.isHidden).length}
              </h3>
              <p className={`${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>Visible</p>
            </div>
            <div className={`p-4 rounded-lg ${
              isDarkMode ? 'bg-yellow-900' : 'bg-yellow-50'
            }`}>
              <h3 className={`text-2xl font-bold ${
                isDarkMode ? 'text-yellow-300' : 'text-yellow-600'
              }`}>
                {memories.filter(m => m.isHidden).length}
              </h3>
              <p className={`${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>Hidden</p>
            </div>
            <div className={`p-4 rounded-lg ${
              isDarkMode ? 'bg-purple-900' : 'bg-purple-50'
            }`}>
              <h3 className={`text-2xl font-bold ${
                isDarkMode ? 'text-purple-300' : 'text-purple-600'
              }`}>
                {memories.filter(m => m.photo).length}
              </h3>
              <p className={`${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>With Photos</p>
            </div>
            <div className={`p-4 rounded-lg ${
              isDarkMode ? 'bg-red-900' : 'bg-red-50'
            }`}>
              <h3 className={`text-2xl font-bold ${
                isDarkMode ? 'text-red-300' : 'text-red-600'
              }`}>
                {memories.filter(m => m.youtubeUrl).length}
              </h3>
              <p className={`${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>With Videos</p>
            </div>
          </div>
        </div>

        <div className={`rounded-lg shadow-lg p-6 ${
          isDarkMode ? 'bg-gray-800' : 'bg-white'
        }`}>
          <h2 className={`text-xl font-semibold mb-4 ${
            isDarkMode ? 'text-gray-100' : 'text-gray-800'
          }`}>All Memories</h2>

          {/* Loading indicator */}
          {loading && (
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

          {/* Error message */}
          {error && !loading && (
            <div className={`p-4 rounded-lg mb-4 ${
              isDarkMode ? 'bg-red-900 border-red-700' : 'bg-red-50 border-red-200'
            } border`}>
              <p className={`text-sm ${
                isDarkMode ? 'text-red-300' : 'text-red-600'
              }`}>
                {error}
              </p>
              <button
                onClick={fetchMemories}
                className={`mt-2 px-4 py-2 rounded text-sm font-medium ${
                  isDarkMode
                    ? 'bg-red-800 hover:bg-red-700 text-red-100'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
              >
                Try Again
              </button>
            </div>
          )}

          {/* Memories list */}
          {!loading && !error && memories.length === 0 ? (
            <p className={`text-center py-8 ${
              isDarkMode ? 'text-gray-400' : 'text-gray-500'
            }`}>No memories submitted yet.</p>
          ) : !loading && !error && (
            <div className="space-y-4">
              {memories.map((memory, index) => (
                <div key={`${memory.id}-${index}`} className={`border rounded-lg p-4 ${
                  memory.isHidden
                    ? (isDarkMode ? 'border-yellow-600 bg-yellow-900' : 'border-yellow-300 bg-yellow-50')
                    : (isDarkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-200')
                }`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      {memory.isHidden && (
                        <span className={`inline-block text-xs px-2 py-1 rounded mb-2 ${
                          isDarkMode
                            ? 'bg-yellow-800 text-yellow-200'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          Hidden from public view
                        </span>
                      )}
                      {memory.text && (
                        <p className={`mb-2 ${
                          memory.isHidden
                            ? (isDarkMode ? 'text-gray-400' : 'text-gray-600')
                            : (isDarkMode ? 'text-gray-200' : 'text-gray-700')
                        }`}>{memory.text}</p>
                      )}
                      <p className={`text-sm ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        Submitted: {new Date(memory.createdAt).toLocaleString()}
                      </p>
                      <p className={`text-sm ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        ❤️ {memory.likeCount || 0} {memory.likeCount === 1 ? 'like' : 'likes'}
                      </p>
                    </div>
                    <div className="flex gap-2 ml-4">
                      {memory.photo && (
                        <button
                          onClick={() => rotateImage(memory.id)}
                          disabled={rotatingMemories.has(memory.id)}
                          className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                            rotatingMemories.has(memory.id)
                              ? (isDarkMode ? 'bg-gray-600 text-gray-400' : 'bg-gray-400 text-gray-600')
                              : rotatedMemories.has(memory.id)
                              ? (isDarkMode ? 'bg-green-600 text-green-100' : 'bg-green-500 text-white')
                              : (isDarkMode ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-500 hover:bg-blue-600 text-white')
                          }`}
                          title={
                            rotatingMemories.has(memory.id)
                              ? 'Rotating...'
                              : rotatedMemories.has(memory.id)
                              ? 'Rotated successfully!'
                              : 'Rotate image 90° clockwise'
                          }
                        >
                          {rotatingMemories.has(memory.id) ? (
                            <span className="flex items-center gap-1">
                              <span className="inline-block animate-spin h-3 w-3 border border-current border-t-transparent rounded-full"></span>
                              Rotating...
                            </span>
                          ) : rotatedMemories.has(memory.id) ? (
                            <span className="flex items-center gap-1">
                              ✅ Rotated
                            </span>
                          ) : (
                            '🔄 Rotate'
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => toggleHidden(memory.id)}
                        className={`px-3 py-1 rounded text-sm ${
                          memory.isHidden
                            ? 'bg-green-500 hover:bg-green-600 text-white'
                            : 'bg-yellow-500 hover:bg-yellow-600 text-white'
                        }`}
                      >
                        {memory.isHidden ? 'Unhide' : 'Hide'}
                      </button>
                      <button
                        onClick={() => deleteMemory(memory.id)}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {memory.photo && (
                    <div className="mt-3">
                      <RotatableImage
                        src={memory.photo}
                        alt="Memory photo"
                        width={200}
                        height={150}
                        rotation={memory.rotation || 0}
                        previewRotation={((memory.rotation || 0) + 90) % 360}
                        isEditing={previewingMemories.has(memory.id)}
                        className={`rounded-lg border ${memory.isHidden ? 'opacity-60' : ''}`}
                      />
                      {previewingMemories.has(memory.id) && (
                        <div className="mt-2 flex gap-2">
                          <button
                            onClick={() => commitRotation(memory.id)}
                            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs"
                          >
                            ✓ Apply Rotation
                          </button>
                          <button
                            onClick={() => cancelRotationPreview(memory.id)}
                            className="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-xs"
                          >
                            ✕ Cancel
                          </button>
                        </div>
                      )}
                      {!previewingMemories.has(memory.id) && memory.rotation && memory.rotation > 0 && (
                        <p className="text-xs text-gray-500 mt-1">Rotated: {memory.rotation}°</p>
                      )}
                      {previewingMemories.has(memory.id) && (
                        <p className="text-xs text-blue-600 mt-1 font-semibold">
                          Preview: Will rotate to {((memory.rotation || 0) + 90) % 360}°
                        </p>
                      )}
                    </div>
                  )}

                  {memory.youtubeUrl && (
                    <div className="mt-3">
                      <div className="relative w-48" style={{ paddingBottom: '56.25%' }}>
                        <iframe
                          src={`https://www.youtube.com/embed/${getYouTubeVideoId(memory.youtubeUrl)}`}
                          title="Memory YouTube video"
                          className={`absolute top-0 left-0 w-full h-full rounded-lg border ${memory.isHidden ? 'opacity-60' : ''}`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                      <p className={`text-xs mt-1 ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}>YouTube Video</p>
                    </div>
                  )}

                  <CommentSection
                    memoryId={memory.id}
                    isAdmin={true}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
