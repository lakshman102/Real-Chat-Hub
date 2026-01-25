import { users, messages, type Message, type InsertMessage, type User } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getMessages(): Promise<(Message & { user: User })[]>;
  createMessage(userId: string, message: InsertMessage): Promise<Message & { user: User }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getMessages(): Promise<(Message & { user: User })[]> {
    return await db
      .select({
        id: messages.id,
        content: messages.content,
        userId: messages.userId,
        createdAt: messages.createdAt,
        user: users,
      })
      .from(messages)
      .innerJoin(users, eq(messages.userId, users.id))
      .orderBy(desc(messages.createdAt));
  }

  async createMessage(userId: string, message: InsertMessage): Promise<Message & { user: User }> {
    const [newMessage] = await db
      .insert(messages)
      .values({
        ...message,
        userId,
      })
      .returning();

    const [user] = await db.select().from(users).where(eq(users.id, userId));

    return { ...newMessage, user };
  }
}

export const storage = new DatabaseStorage();
