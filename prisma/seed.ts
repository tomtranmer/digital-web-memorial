import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database with sample data...')

  // Create sample memories
  const memory1 = await prisma.memory.create({
    data: {
      text: "This is a sample memory to demonstrate the memorial site functionality. You can replace this with real memories from loved ones.",
      isHidden: false,
      createdAt: new Date('2024-01-15T10:00:00Z'),
    },
  })

  const memory2 = await prisma.memory.create({
    data: {
      text: "Another beautiful memory shared with love and remembrance. The digital memorial site allows us to keep these precious moments alive forever.",
      isHidden: false,
      createdAt: new Date('2024-02-20T14:30:00Z'),
    },
  })

  const memory3 = await prisma.memory.create({
    data: {
      text: "Sample memory with a YouTube video. Replace this with meaningful content for your memorial site.",
      youtubeUrl: "dQw4w9WgXcQ", // Sample YouTube video ID
      isHidden: false,
      createdAt: new Date('2024-03-10T09:15:00Z'),
    },
  })

  // Create sample likes
  await prisma.like.create({
    data: {
      memoryId: memory1.id,
      ipAddress: "192.168.1.100",
    },
  })

  await prisma.like.create({
    data: {
      memoryId: memory2.id,
      ipAddress: "192.168.1.101",
    },
  })

  // Create sample comments
  await prisma.comment.create({
    data: {
      memoryId: memory1.id,
      author: "Anonymous",
      content: "This is a sample comment. Beautiful memory!",
      ipAddress: "192.168.1.100",
      isHidden: false,
    },
  })

  await prisma.comment.create({
    data: {
      memoryId: memory2.id,
      author: "Family Member",
      content: "Thank you for sharing this wonderful memory.",
      ipAddress: "192.168.1.102",
      isHidden: false,
    },
  })

  console.log('✅ Database seeded successfully!')
  console.log(`Created ${await prisma.memory.count()} memories`)
  console.log(`Created ${await prisma.like.count()} likes`)
  console.log(`Created ${await prisma.comment.count()} comments`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })