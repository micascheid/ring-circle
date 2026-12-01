import { integer, sqliteTable, text, primaryKey } from 'drizzle-orm/sqlite-core';
export const rings=sqliteTable('rings',{id:text('id').primaryKey(),title:text('title').notNull(),url:text('url').notNull(),image:text('image').notNull(),note:text('note').notNull(),author:text('author').notNull(),created:integer('created').notNull()});
export const ratings=sqliteTable('ratings',{ring:text('ring').notNull(),person:text('person').notNull(),score:integer('score').notNull()},t=>[primaryKey({columns:[t.ring,t.person]})]);
export const comments=sqliteTable('comments',{id:text('id').primaryKey(),ring:text('ring').notNull(),person:text('person').notNull(),body:text('body').notNull(),created:integer('created').notNull()});
