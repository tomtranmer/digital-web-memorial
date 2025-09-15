# Digital Memorial Site - Complete Implementation Guide

## Overview
This is a production-ready Next.js application with PostgreSQL and Prisma for creating digital memorial sites. The application allows users to submit memories via text, photos, or YouTube videos, with full admin moderation capabilities.

## Current Features (Complete Implementation)
- ✅ Home page displaying submitted memories with slideshow
- ✅ Submit page for adding new memories (text, photo, YouTube)
- ✅ Admin dashboard for moderation and management
- ✅ Image processing and optimization with Sharp
- ✅ Real-time likes and comments system
- ✅ Dark mode support
- ✅ Responsive design
- ✅ API routes for CRUD operations
- ✅ Database schema with proper relationships
- ✅ Production-ready logging system
- ✅ Vercel deployment configuration

## Architecture Overview

### Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM
- **Image Processing**: Sharp library
- **Deployment**: Vercel (serverless)
- **Development**: Turbopack for fast builds

### Database Schema
- **Memory**: Main content model with text, photos, YouTube URLs
- **Like**: IP-based like tracking
- **Comment**: Comment system with moderation
- **Relationships**: Proper foreign keys and cascading deletes

### Key Components
- **Home Page**: Memory display with slideshow and filtering
- **Submit Page**: Multi-format memory submission
- **Admin Dashboard**: Complete moderation interface
- **API Routes**: RESTful endpoints with proper error handling
- Add input validation and sanitization
- Implement rate limiting
- Optimize images and database queries
- Add HTTPS and security headers

### 8. Testing
- Write unit tests for components and API routes
- Add integration tests
- Set up testing framework (e.g., Jest, Cypress)

## File Structure
- `app/page.tsx` - Home page
- `app/submit/page.tsx` - Submit memory page
- `app/api/memories/route.ts` - API for memories
- `prisma/schema.prisma` - Database schema
- `public/uploads/` - Uploaded photos

## Commands
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npx prisma studio` - Open Prisma Studio for database management
- `npx prisma migrate dev` - Run migrations in development

## Dependencies
- Next.js
- Prisma
- Tailwind CSS
- TypeScript

Continue building by following the next steps in order of priority based on your needs.

---

## Component Audit & Suggestions

### Main Components
- **CommentSection.tsx**: Displays and manages comments for a memory. Handles fetching, posting, and updating comments. Suggestions: Add user-facing error messages, improve accessibility, extract fetch logic to custom hooks, and ensure consistent styling.
- **LikeButton.tsx**: Allows users to like/unlike a memory. Optimistically updates UI. Suggestions: Add error feedback, ensure accessibility, and consider rate limiting.
- **RotatableImage.tsx**: Displays images with optional rotation and editing preview. Suggestions: Improve accessibility, add focus indicators, and document editing mode behavior.

### General Component Suggestions
- Use consistent error handling and user feedback (e.g., toast notifications).
- Ensure accessibility for all interactive elements.
- Extract repeated logic into reusable hooks/components.
- Use Suspense or SWR/React Query for data fetching.
- Standardize styling and support dark mode.

## API Route Audit & Suggestions

### Main API Routes
- `/api/memories/route.ts`: Handles memory creation and image processing. Suggestions: Standardize error responses, validate payloads, and centralize logging.
- `/api/memories/[id]/route.ts`: DELETE/PATCH for a specific memory. Suggestions: Use validation libraries, pool Prisma clients, and improve error handling.
- `/api/memories/[id]/comments/route.ts`: GET/POST for comments. Suggestions: Add input validation, sanitize user input, and rate limit comment submissions.
- `/api/memories/[id]/comments/[commentId]/route.ts`: DELETE/PATCH for comments (admin only). Suggestions: Add authentication checks and document admin actions.
- `/api/memories/[id]/likes/route.ts`: GET/POST for likes. Suggestions: Use caching for like counts and add rate limiting.
- `/api/memories/[id]/rotate/route.ts`: POST to rotate images. Suggestions: Add fallback for image processing failures and document rotation logic.
- `/api/memories/admin/route.ts`: GET for admin memory view. Suggestions: Add authentication and document response shape.
- `/api/memories/download/route.ts`: GET to download images as ZIP. Suggestions: Handle large downloads efficiently and document filename conventions.

### General API Suggestions
- Standardize error handling and response formats.
- Use validation libraries for all inputs.
- Add authentication/authorization for admin routes.
- Centralize logging and add granular logs for key actions.
- Implement rate limiting for sensitive endpoints.
- Document all API routes and expected request/response shapes.
- Add unit and integration tests for all API routes.
