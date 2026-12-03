import { desc, eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { comments, ratings, rings } from '../../../db/schema';
import { isAuthenticated } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

const people = ['Oliviah', 'Taylor', 'Olivia', 'Mica', 'Tahna'];

export async function GET() {
  if (!(await isAuthenticated())) {
    return Response.json(
      { error: 'Please enter the circle password first.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const db = getDb();
    const [r, v, c] = await Promise.all([
      db.select().from(rings).orderBy(desc(rings.created)),
      db.select().from(ratings),
      db.select().from(comments).orderBy(comments.created),
    ]);
    return Response.json(
      { rings: r, ratings: v, comments: c },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return Response.json(
      { error: 'Could not load the board. Please try again.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAuthenticated())) {
    return Response.json(
      { error: 'Please enter the circle password first.' },
      { status: 401 }
    );
  }

  try {
    const b = (await req.json()) as {
      person: string;
      action: string;
      title?: string;
      url?: string;
      image?: string;
      note?: string;
      ring: string;
      score: number;
      body?: string;
    };

    if (!people.includes(b.person)) throw Error('Choose your name first.');

    const db = getDb();

    if (b.action === 'add') {
      const title = String(b.title || '').trim().slice(0, 120);
      if (!title) throw Error('Add a ring name.');

      const url = String(b.url || '').trim();
      if (url && !/^https?:\/\//i.test(url)) {
        throw Error('Use an http or https link.');
      }

      const image = String(b.image || '').trim();
      if (image && !/^https?:\/\//i.test(image)) {
        throw Error('Invalid photo.');
      }

      await db.insert(rings).values({
        id: crypto.randomUUID(),
        title,
        url,
        image,
        note: String(b.note || '').slice(0, 2000),
        author: b.person,
        created: Date.now(),
      });
    } else {
      const found = await db.select().from(rings).where(eq(rings.id, b.ring));
      if (!found.length) throw Error('Ring not found.');

      if (b.action === 'rate') {
        if (!Number.isInteger(b.score) || b.score < 1 || b.score > 5) {
          throw Error('Choose 1 to 5.');
        }
        await db
          .insert(ratings)
          .values({ ring: b.ring, person: b.person, score: b.score })
          .onConflictDoUpdate({
            target: [ratings.ring, ratings.person],
            set: { score: b.score },
          });
      } else if (b.action === 'comment') {
        const body = String(b.body || '').trim().slice(0, 2000);
        if (!body) throw Error('Write a comment first.');
        await db.insert(comments).values({
          id: crypto.randomUUID(),
          ring: b.ring,
          person: b.person,
          body,
          created: Date.now(),
        });
      } else {
        throw Error('Unknown action.');
      }
    }

    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : 'Unable to save.' },
      { status: 400 }
    );
  }
}
