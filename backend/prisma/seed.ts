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
      eventCode: 'CONC-2026-01',
      name: 'Midnight Philharmonic Symphony',
      description:
        'An intimate evening of neoclassical and contemporary orchestral works performed under warm acoustic lighting.',
      venue: 'Grand Symphony Hall, New York',
      category: 'concert',
      dateTime: days(7),
      ticketPrice: 95,
      availableSeats: 140,
      imageUrl:
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Design Systems & Engineering Summit',
      description:
        'A full-day gathering for product engineers and design leaders exploring architecture, accessibility, and craft.',
      venue: 'Moscone West Pavilion, San Francisco',
      category: 'conference',
      dateTime: days(14),
      ticketPrice: 249,
      availableSeats: 320,
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'THTR-2026-03',
      name: 'The Glass Horizon — Live Stage',
      description:
        'A critically acclaimed minimalist drama examining memory, architecture, and human connection.',
      venue: 'Lyric Theatre, London',
      category: 'theatre',
      dateTime: days(21),
      ticketPrice: 78,
      availableSeats: 65,
      imageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'SPRT-2026-04',
      name: 'Continental Tennis Invitational',
      description:
        'Championship quarterfinals featuring top-seeded singles players under the stadium lights.',
      venue: 'Arthur Ashe Stadium, Queens',
      category: 'sports',
      dateTime: days(28),
      ticketPrice: 135,
      availableSeats: 480,
      imageUrl:
        'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Nordic Ambient & Piano Session',
      description:
        'Solo felt-piano and analog synthesizer performance in a restored 19th-century conservatory.',
      venue: 'Elbphilharmonie Studio, Hamburg',
      category: 'concert',
      dateTime: days(35),
      ticketPrice: 62,
      availableSeats: 90,
      imageUrl:
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'AI & Distributed Systems Forum',
      description:
        'Deep-dive technical keynotes on resilient backend architectures, testing, and modern developer tooling.',
      venue: 'Austin Convention Center, Austin',
      category: 'conference',
      dateTime: days(42),
      ticketPrice: 189,
      availableSeats: 210,
      imageUrl:
        'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const evt of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: {},
      create: evt,
    });
  }

  console.log('Seeded admin, user, and 6 upcoming events.');
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
  console.log(`User login:  ${userEmail} / ${userPassword}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
