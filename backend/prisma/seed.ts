import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@eventflow.io';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const userEmail = process.env.SEED_USER_EMAIL || 'alex@eventflow.io';
  const userPassword = process.env.SEED_USER_PASSWORD || 'User@12345';

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const userHash = await bcrypt.hash(userPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'EventFlow Admin',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: userEmail },
    update: {},
    create: {
      name: 'Alex Rivera',
      email: userEmail,
      passwordHash: userHash,
      role: 'USER',
    },
  });

  const now = Date.now();
  const days = (n: number) => new Date(now + n * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'MUM-CONC-01',
      name: 'Arijit Singh — One Night Only',
      description:
        'Experience an unforgettable evening of soul-stirring Bollywood classics and acoustic unplugged sessions under the Mumbai skyline.',
      venue: 'Jio World Garden, BKC',
      city: 'Mumbai',
      category: 'concert',
      language: 'Hindi',
      rating: 4.9,
      dateTime: days(5),
      ticketPrice: 2499,
      availableSeats: 180,
      imageUrl:
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'BLR-COMD-02',
      name: 'Zakir Khan: Tathastu Tour',
      description:
        'India’s favourite storyteller returns to Bengaluru with brand-new observational comedy, poetry, and classic Sakht Launda wit.',
      venue: 'Good Shepherd Auditorium, Residency Rd',
      city: 'Bengaluru',
      category: 'comedy',
      language: 'Hindi',
      rating: 4.9,
      dateTime: days(8),
      ticketPrice: 999,
      availableSeats: 95,
      imageUrl:
        'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'DEL-SPRT-03',
      name: 'T20 Premier Clash: Delhi vs Mumbai',
      description:
        'High-voltage floodlit T20 cricket showdown with fan zones, live DJ sets, and electric stadium atmosphere.',
      venue: 'Arun Jaitley Stadium',
      city: 'Delhi NCR',
      category: 'sports',
      language: 'Hindi / English',
      rating: 4.8,
      dateTime: days(12),
      ticketPrice: 1750,
      availableSeats: 420,
      imageUrl:
        'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'MUM-THTR-04',
      name: 'Mughal-e-Azam: The Grand Musical',
      description:
        'Broadway-style theatrical spectacle featuring live classical singing, Kathak choreography, and opulent period costumes.',
      venue: 'NCPA Tata Theatre, Nariman Point',
      city: 'Mumbai',
      category: 'theatre',
      language: 'Hindi / Urdu',
      rating: 4.8,
      dateTime: days(15),
      ticketPrice: 1500,
      availableSeats: 72,
      imageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'BLR-CONF-05',
      name: 'India SaaS & AI Builders Summit',
      description:
        'Full-day engineering & product conference covering distributed systems, LLM production patterns, and fintech scale.',
      venue: 'KTPO Convention Centre, Whitefield',
      city: 'Bengaluru',
      category: 'conference',
      language: 'English',
      rating: 4.7,
      dateTime: days(20),
      ticketPrice: 3499,
      availableSeats: 260,
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'HYD-CONC-06',
      name: 'Prateek Kuhad — Silhouettes Tour',
      description:
        'Intimate indie-folk and acoustic live concert with full band arrangement and ambient stage lighting.',
      venue: 'Hitex Exhibition Centre',
      city: 'Hyderabad',
      category: 'concert',
      language: 'English / Hindi',
      rating: 4.8,
      dateTime: days(24),
      ticketPrice: 1299,
      availableSeats: 150,
      imageUrl:
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'PUN-COMD-07',
      name: 'Abhishek Upmanyu — Toxic Live',
      description:
        'Sharp, fast-paced stand-up comedy special on modern relationships, corporate life, and everyday absurdities.',
      venue: 'Balgandharva Rangmandir',
      city: 'Pune',
      category: 'comedy',
      language: 'Hindi',
      rating: 4.7,
      dateTime: days(29),
      ticketPrice: 799,
      availableSeats: 110,
      imageUrl:
        'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'CHE-SPRT-08',
      name: 'Chennai Super League Derby',
      description:
        'Prime-time football derby under the lights featuring top Indian and international strikers.',
      venue: 'Jawaharlal Nehru Stadium',
      city: 'Chennai',
      category: 'sports',
      language: 'Tamil / English',
      rating: 4.6,
      dateTime: days(34),
      ticketPrice: 650,
      availableSeats: 500,
      imageUrl:
        'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  // Clear old non-Indian sample events if re-seeding cleanly
  await prisma.event.deleteMany({
    where: {
      eventCode: {
        in: [
          'CONC-2026-01',
          'CONF-2026-02',
          'THTR-2026-03',
          'SPRT-2026-04',
          'CONC-2026-05',
          'CONF-2026-06',
        ],
      },
    },
  });

  for (const evt of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: evt,
      create: evt,
    });
  }

  console.log('Seeded admin, user, and 8 Indian-mode upcoming events.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
