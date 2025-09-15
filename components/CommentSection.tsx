'use client';

import { useState, useEffect, useCallback } from 'react';

interface Comment {
  id: number;
  author: string | null;
  content: string;
  createdAt: string;
}

interface CommentSectionProps {
  memoryId: number;
  isAdmin?: boolean;
  isDarkMode?: boolean;
  onCommentUpdate?: () => void;
}

export default function CommentSection({ memoryId, isAdmin = false, isDarkMode = false, onCommentUpdate }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [author, setAuthor] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const fetchComments = useCallback(async () => {
    try {
      const response = await fetch(`/api/memories/${memoryId}/comments`);
      if (response.ok) {
        const data = await response.json();
        setComments(data);
      }
    } catch (err) {
      console.error('Failed to fetch comments:', err);
    } finally {
      setIsLoading(false);
    }
  }, [memoryId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`/api/memories/${memoryId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          author: author.trim() || null,
          content: newComment.trim(),
        }),
      });

      if (response.ok) {
        const comment = await response.json();
        setComments(prev => [...prev, comment]);
        setNewComment('');
        setAuthor('');
        onCommentUpdate?.();
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        setError(errorData.error || 'Failed to add comment');
      }
    } catch (err) {
      console.error('Failed to add comment:', err);
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const response = await fetch(`/api/memories/${memoryId}/comments/${commentId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setComments(prev => prev.filter(comment => comment.id !== commentId));
        onCommentUpdate?.();
      } else {
        alert('Failed to delete comment');
      }
    } catch (err) {
      console.error('Failed to delete comment:', err);
      alert('Failed to delete comment');
    }
  };

  if (isLoading) {
    return (
      <div className={`mt-4 p-4 rounded-lg ${
        isDarkMode ? 'bg-gray-800' : 'bg-gray-50'
      }`}>
        <div className="animate-pulse">
          <div className={`h-4 rounded w-1/4 mb-2 ${
            isDarkMode ? 'bg-gray-700' : 'bg-gray-200'
          }`}></div>
          <div className={`h-3 rounded w-3/4 ${
            isDarkMode ? 'bg-gray-700' : 'bg-gray-200'
          }`}></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`mt-4 pt-4 ${
      isDarkMode ? 'border-gray-600' : 'border-gray-200'
    } border-t`}>
      {/* Collapsible Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-full text-left flex items-center justify-between p-3 rounded-lg transition-colors ${
          isDarkMode 
            ? 'hover:bg-gray-800 text-gray-100' 
            : 'hover:bg-gray-50 text-gray-800'
        }`}
      >
        <h4 className="text-lg font-semibold flex items-center gap-2">
          💬 Responses ({comments.length})
        </h4>
        <span className={`transform transition-transform duration-200 ${
          isExpanded ? 'rotate-180' : ''
        }`}>
          ▼
        </span>
      </button>

      {/* Collapsible Content */}
      {isExpanded && (
        <div className="mt-3">
          {/* Responses List */}
          {comments.length > 0 ? (
            <div className="space-y-3 mb-4">
              {comments.map(comment => (
                <div key={comment.id} className={`p-3 rounded-lg ${
                  isDarkMode ? 'bg-gray-800' : 'bg-gray-50'
                }`}>
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${
                        isDarkMode ? 'text-gray-200' : 'text-gray-800'
                      }`}>
                        {comment.author || 'Anonymous'}
                      </span>
                      <span className={`text-sm ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}>
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className={`text-sm hover:text-red-400 transition-colors ${
                          isDarkMode ? 'text-red-400' : 'text-red-500'
                        }`}
                        title="Delete response"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                  <p className={`whitespace-pre-wrap ${
                    isDarkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>{comment.content}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className={`text-sm mb-4 ${
              isDarkMode ? 'text-gray-400' : 'text-gray-500'
            }`}>No responses yet. Be the first to share your thoughts!</p>
          )}

          {/* Add Response Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Your name (optional)"
                className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm ${
                  isDarkMode 
                    ? 'bg-gray-800 border-gray-600 text-gray-200 placeholder-gray-400 focus:ring-blue-400' 
                    : 'border-gray-300 text-gray-800 placeholder-gray-500'
                }`}
                maxLength={100}
              />
            </div>
            <div>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your thoughts..."
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical ${
                  isDarkMode 
                    ? 'bg-gray-800 border-gray-600 text-gray-200 placeholder-gray-400 focus:ring-blue-400' 
                    : 'border-gray-300 text-gray-800 placeholder-gray-500'
                }`}
                rows={3}
                maxLength={1000}
                required
              />
              <p className={`text-xs mt-1 ${
                isDarkMode ? 'text-gray-400' : 'text-gray-500'
              }`}>{newComment.length}/1000 characters</p>
            </div>

            {error && (
              <div className={`p-2 border rounded-lg ${
                isDarkMode 
                  ? 'bg-red-900 border-red-700' 
                  : 'bg-red-50 border-red-200'
              }`}>
                <p className={`text-sm ${
                  isDarkMode ? 'text-red-300' : 'text-red-600'
                }`}>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !newComment.trim()}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isSubmitting || !newComment.trim()
                  ? (isDarkMode ? 'bg-gray-600 text-gray-400' : 'bg-gray-400 text-gray-600')
                  : (isDarkMode 
                      ? 'bg-blue-700 hover:bg-blue-600 text-blue-100' 
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                    )
              }`}
            >
              {isSubmitting ? 'Posting...' : '💬 Post Response'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}