import { bigint, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

export const rings = pgTable('rings', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  image: text('image').notNull(),
  note: text('note').notNull(),
  author: text('author').notNull(),
  created: bigint('created', { mode: 'number' }).notNull(),
});

export const ratings = pgTable(
  'ratings',
  {
    ring: text('ring').notNull(),
    person: text('person').notNull(),
    score: integer('score').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ring, t.person] })]
);

export const comments = pgTable('comments', {
  id: text('id').primaryKey(),
  ring: text('ring').notNull(),
  person: text('person').notNull(),
  body: text('body').notNull(),
  created: bigint('created', { mode: 'number' }).notNull(),
});

export const learnings = pgTable('learnings', {
  id: text('id').primaryKey(),
  body: text('body').notNull(),
  created: bigint('created', { mode: 'number' }).notNull(),
  updated: bigint('updated', { mode: 'number' }).notNull(),
});
