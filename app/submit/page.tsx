'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type SubmissionType = 'text-photo' | 'youtube';

export default function Submit() {
  const [submissionType, setSubmissionType] = useState<SubmissionType>('text-photo');
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const router = useRouter();

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (submissionType === 'text-photo') {
      // Check file size (increased limit since we auto-compress)
      if (photo && photo.size > 20 * 1024 * 1024) {
        errors.push('Photo file size must be less than 20MB (will be automatically compressed to under 5MB)');
      } else if (photo && photo.size > 10 * 1024 * 1024) {
        // Warn about large files that might cause issues
        console.warn('Large file detected:', (photo.size / 1024 / 1024).toFixed(2) + 'MB');
      }

      // Check file type
      if (photo && !photo.type.startsWith('image/')) {
        errors.push('Please select a valid image file');
      }
    } else if (submissionType === 'youtube') {
      // Validate YouTube URL
      if (!youtubeUrl.trim()) {
        errors.push('Please provide a YouTube video URL');
      } else {
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/;
        if (!youtubeRegex.test(youtubeUrl.trim())) {
          errors.push('Please provide a valid YouTube video URL');
        }
      }
    }

    // Check text length
    if (text.trim().length > 1000) {
      errors.push('Memory text must be less than 1000 characters');
    }

    // Check name length
    if (name.trim().length > 100) {
      errors.push('Name must be less than 100 characters');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus({ type: null, message: '' });
    setValidationErrors([]);
    
    // Validate form
    if (!validateForm()) {
      return;
    }
    
    // Check if at least text or appropriate media is provided
    if (submissionType === 'text-photo') {
      if (!text.trim() && !photo) {
        setValidationErrors(['Please provide either a memory text or photo (or both)']);
        return;
      }
    } else if (submissionType === 'youtube') {
      if (!text.trim() && !youtubeUrl.trim()) {
        setValidationErrors(['Please provide either a memory text or YouTube video URL (or both)']);
        return;
      }
    }
    
    setIsSubmitting(true);
    
    try {
      // Combine name and text if name is provided
      let finalText = text.trim();
      if (name.trim()) {
        finalText = `${name.trim()}: ${finalText}`;
      }
      
      const formData = new FormData();
      if (finalText) formData.append('text', finalText);
      if (submissionType === 'text-photo' && photo) formData.append('photo', photo);
      if (submissionType === 'youtube' && youtubeUrl.trim()) formData.append('youtubeUrl', youtubeUrl.trim());

      console.log('Submitting memory:', {
        type: submissionType,
        hasText: !!finalText,
        hasPhoto: submissionType === 'text-photo' && !!photo,
        hasYoutube: submissionType === 'youtube' && !!youtubeUrl.trim(),
        photoSize: photo?.size,
        photoType: photo?.type
      });

      const res = await fetch('/api/memories', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const result = await res.json();
        console.log('Memory submitted successfully:', result);
        setSubmitStatus({
          type: 'success',
          message: 'Your memory has been shared successfully!'
        });
        
        // Redirect after a short delay to show success message
        setTimeout(() => {
          router.push('/');
        }, 2000);
      } else {
        // Handle different error status codes
        let errorMessage = 'Failed to submit memory. ';

        if (res.status === 413) {
          errorMessage = 'File is too large. Please choose a smaller image (under 5MB) or compress it first.';
        } else if (res.status === 415) {
          errorMessage = 'Invalid file type. Only images are allowed.';
        } else if (res.status === 429) {
          errorMessage = 'Too many requests. Please wait a moment and try again.';
        } else if (res.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        } else {
          // Try to parse error response
          try {
            const errorData = await res.json();
            console.error('Submission failed:', errorData);
            errorMessage += errorData.error || 'Please check your input and try again.';
          } catch (parseError) {
            console.error('Failed to parse error response:', parseError);
            errorMessage += 'Please check your input and try again.';
          }
        }

        setSubmitStatus({
          type: 'error',
          message: errorMessage
        });
      }
    } catch (error) {
      console.error('Network error during submission:', error);
      setSubmitStatus({
        type: 'error',
        message: 'Network error. Please check your connection and try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-8">
      <header className="text-center mb-12">
        <h1 className="text-4xl font-serif font-bold text-gray-800 mb-4">Share a Memory</h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Honor Neil&apos;s memory by sharing your thoughts, photos, or both. Every memory is shared with those who loved him and helps to keep his spirit alive for us all.
        </p>
      </header>
      <form onSubmit={handleSubmit} className="max-w-lg mx-auto bg-white p-8 rounded-lg shadow-lg">
        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="flex border-b border-gray-200">
            <button
              type="button"
              onClick={() => setSubmissionType('text-photo')}
              className={`flex-1 py-3 px-4 text-center font-medium text-sm border-b-2 transition-colors ${
                submissionType === 'text-photo'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📝 Text & Photo
            </button>
            <button
              type="button"
              onClick={() => setSubmissionType('youtube')}
              className={`flex-1 py-3 px-4 text-center font-medium text-sm border-b-2 transition-colors ${
                submissionType === 'youtube'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              🎥 YouTube Video
            </button>
          </div>
        </div>
        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded">
            <h3 className="text-red-800 font-semibold mb-2">Please fix the following issues:</h3>
            <ul className="text-red-700 text-sm">
              {validationErrors.map((error, index) => (
                <li key={index}>• {error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Status Messages */}
        {submitStatus.type && (
          <div className={`mb-6 p-4 border-l-4 rounded ${
            submitStatus.type === 'success'
              ? 'bg-green-50 border-green-500'
              : 'bg-red-50 border-red-500'
          }`}>
            <p className={`text-sm ${
              submitStatus.type === 'success' ? 'text-green-800' : 'text-red-800'
            }`}>
              {submitStatus.message}
            </p>
          </div>
        )}

        <div className="mb-6">
          <label className="block text-gray-700 font-semibold mb-2">Your Name (Optional)</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name (optional)"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isSubmitting}
            maxLength={100}
          />
        </div>
        <div className="mb-6">
          <label className="block text-gray-700 font-semibold mb-2">Your Memory (Text)</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your thoughts, stories, or memories..."
            className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical"
            rows={5}
            disabled={isSubmitting}
            maxLength={1000}
          />
          <p className="text-sm text-gray-500 mt-1">{text.length}/1000 characters</p>
        </div>

        {submissionType === 'text-photo' ? (
          <div className="mb-6">
            <label className="block text-gray-700 font-semibold mb-2">Photo (Optional)</label>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                id="photo-upload"
                disabled={isSubmitting}
              />
              <label
                htmlFor="photo-upload"
                className={`block w-full p-4 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${
                  photo ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                } ${isSubmitting ? 'cursor-not-allowed opacity-50' : ''}`}
              >
                <span className="text-gray-600">
                  {photo ? `Selected: ${photo.name} (${(photo.size / 1024 / 1024).toFixed(2)} MB)` : 'Click to upload a photo'}
                </span>
              </label>
            </div>
            <p className="text-sm text-gray-500 mt-1">Maximum file size: 20MB. Images will be automatically compressed to under 5MB. Supported formats: JPG, PNG, GIF, WebP</p>
          </div>
        ) : (
          <div className="mb-6">
            <label className="block text-gray-700 font-semibold mb-2">YouTube Video URL</label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=VIDEO_ID or https://youtu.be/VIDEO_ID"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isSubmitting}
            />
            <p className="text-sm text-gray-500 mt-1">Paste a YouTube video URL. The video will be embedded in the memorial.</p>
          </div>
        )}

        <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> {submissionType === 'text-photo'
              ? 'You can submit just text, just a photo, or both. At least one is required.'
              : 'You can submit just text, just a YouTube video, or both. At least one is required.'
            } Your name is optional and will be displayed with your memory if provided.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSubmitting || (submissionType === 'text-photo' ? (!text.trim() && !photo) : (!text.trim() && !youtubeUrl.trim()))}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 disabled:transform-none disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Sharing Memory...
            </span>
          ) : (
            'Share Memory'
          )}
        </button>
      </form>
      <div className="text-center mt-8">
        <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium">
          ← Back to Memorial
        </Link>
      </div>
    </div>
  );
}
