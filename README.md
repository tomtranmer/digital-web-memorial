# 🌹 Digital Memorial Site

A beautiful, modern web application for creating digital memorials to honor loved ones. Built with Next.js 15, featuring image uploads, admin moderation, real-time likes, comments, and optimized performance.

## ✨ Features

### 🎯 Core Functionality
- **Memory Submissions**: Submit memories with text, photos, or YouTube videos
- **Image Processing**: Automatic image compression and optimization (Sharp library)
- **Image Rotation**: Admin panel for rotating uploaded images
- **Real-time Likes**: Like/unlike memories with IP-based tracking
- **Comments System**: Add comments to memories (admin moderated)
- **Responsive Design**: Mobile-first design with dark mode support

### 🔧 Admin Features
- **Admin Dashboard**: Moderate memories and comments
- **Image Rotation**: Rotate images with live preview
- **Visibility Control**: Hide/show memories and comments
- **Statistics**: View memory and comment counts

### 🚀 Performance & Security
- **Optimized Logging**: Production-ready logging with configurable levels
- **Database Retry Logic**: Automatic retry for database operations
- **Image Compression**: Automatic image resizing and quality optimization
- **Type Safety**: Full TypeScript implementation
- **Serverless Ready**: Optimized for Vercel deployment

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM
- **Image Processing**: Sharp library
- **Deployment**: Vercel
- **Development**: Turbopack

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/tomtranmer/digital-memorial.git
   cd digital-memorial-site
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/memorial_db"
   LOG_LEVEL=info  # debug, info, warn, error
   NODE_ENV=development
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npx prisma generate

   # Run migrations
   npx prisma migrate dev

   # (Optional) Seed with sample data
   npx prisma db seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   - Main site: [http://localhost:3000](http://localhost:3000)
   - Admin panel: [http://localhost:3000/admin](http://localhost:3000/admin)

## 📁 Project Structure

```
web-memorial/
├── app/                          # Next.js App Router
│   ├── admin/                    # Admin dashboard
│   ├── api/                      # API routes
│   │   ├── memories/             # Memory CRUD operations
│   │   └── comments/             # Comment management
│   ├── submit/                   # Memory submission form
│   └── globals.css               # Global styles
├── components/                   # React components
│   ├── LikeButton.tsx           # Like functionality
│   ├── CommentSection.tsx       # Comments display
│   └── RotatableImage.tsx       # Image rotation component
├── lib/                         # Utility libraries
│   ├── database.ts              # Database connection & retry logic
│   └── logger.ts                # Centralized logging utility
├── prisma/                      # Database schema & migrations
│   ├── schema.prisma            # Database schema
│   └── migrations/              # Database migrations
├── public/                      # Static assets
├── scripts/                     # Utility scripts
└── utils/                       # Helper functions
```

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default | Production |
|----------|-------------|---------|------------|
| `DATABASE_URL` | PostgreSQL connection string | Required | Required |
| `LOG_LEVEL` | Logging verbosity | `info` | `error` |
| `NODE_ENV` | Environment mode | `development` | `production` |

### Logging Configuration

The application uses a sophisticated logging system optimized for production:

```bash
# Production (minimal logging)
LOG_LEVEL=error

# Development (verbose logging)
LOG_LEVEL=debug

# Balanced logging
LOG_LEVEL=info
```

**Runtime Configuration:**
```typescript
import { logger } from './lib/logger';

// Check current config
console.log(logger.getConfig());

// Temporarily enable debug
logger.enableDebug();

// Reset to defaults
logger.resetToDefaults();
```

## 📡 API Reference

### Memories API

#### GET `/api/memories`
Fetch paginated memories for public display.

**Query Parameters:**
- `limit` (number): Number of memories per page (max: 50)
- `offset` (number): Pagination offset

**Response:**
```json
{
  "memories": [
    {
      "id": 1,
      "text": "Beautiful memory...",
      "photo": "data:image/jpeg;base64,...",
      "youtubeUrl": "https://youtube.com/watch?v=...",
      "createdAt": "2024-01-01T00:00:00Z",
      "likeCount": 5,
      "hasLiked": false
    }
  ],
  "pagination": {
    "total": 25,
    "limit": 5,
    "offset": 0,
    "hasMore": true
  }
}
```

#### POST `/api/memories`
Create a new memory.

**Request Body (FormData):**
- `text` (string): Memory text content
- `photo` (File): Image file (max 20MB, auto-compressed to 5MB)
- `youtubeUrl` (string): YouTube video URL

#### GET `/api/memories/admin`
Fetch all memories for admin dashboard (includes hidden ones).

### Admin API

#### PATCH `/api/memories/[id]`
Toggle memory visibility.

#### DELETE `/api/memories/[id]`
Permanently delete a memory.

#### PUT `/api/memories/[id]/rotate`
Rotate an image by specified degrees.

## 🚀 Deployment

### Vercel Deployment

1. **Connect Repository**
   - Import your GitHub repository to Vercel
   - Configure build settings

2. **Environment Variables**
   ```bash
   DATABASE_URL=your_production_database_url
   LOG_LEVEL=error
   ```

3. **Build Configuration**
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Node Version: `18.x`

### Database Setup

For production, use a managed PostgreSQL service:
- **Vercel Postgres** (recommended)
- **DigitalOcean**
- **AWS RDS**

## 🔧 Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

### Database Management

```bash
# Generate Prisma client
npx prisma generate

# Create and run migrations
npx prisma migrate dev

# View database in browser
npx prisma studio

# Reset database (development only)
npx prisma migrate reset
```

### Image Processing

Images are automatically processed on upload:
- **Resize**: Images > 1920px width are resized
- **Compression**: Quality reduction to keep under 5MB
- **Format**: Converted to JPEG for consistency
- **Storage**: Base64 encoded in database

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Use the centralized logging utility
- Test image processing thoroughly
- Ensure mobile responsiveness
- Follow existing code patterns

## 📊 Performance Optimizations

- **Image Compression**: Automatic resizing and quality optimization
- **Lazy Loading**: Efficient memory loading with pagination
- **Database Indexing**: Optimized queries with proper indexing
- **Logging Optimization**: Production-ready logging with minimal overhead
- **Bundle Optimization**: Tree-shaking and code splitting

## 🔒 Security Considerations

- **Input Validation**: All user inputs are validated
- **File Upload Security**: Image type and size validation
- **Database Security**: Parameterized queries via Prisma
- **Rate Limiting**: Consider implementing rate limiting for production
- **Environment Variables**: Never commit sensitive data

## 📝 License

This project is private and intended for personal use.

## 🙏 Acknowledgments

Built with love to honor and remember those we've lost. Special thanks to the Next.js community and all contributors.

Tom - tranmer.ca

---

**Need Help?** Check `GUIDELINES.md` for detailed development plans.
