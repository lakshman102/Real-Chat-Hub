import { pgTable, text, serial, timestamp, boolean, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";
import { relations } from "drizzle-orm";

// Export auth models so they are available
export * from "./models/auth";

// === TABLE DEFINITIONS ===
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  userId: varchar("user_id").notNull(), // References users.id (from auth schema)
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// === RELATIONS ===
export const messagesRelations = relations(messages, ({ one }) => ({
  user: one(users, {
    fields: [messages.userId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  messages: many(messages),
}));

// === BASE SCHEMAS ===
export const insertMessageSchema = createInsertSchema(messages).pick({
  content: true,
});

// === EXPLICIT API CONTRACT TYPES ===

// Base types
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type User = typeof users.$inferSelect;

// Request types
export type CreateMessageRequest = InsertMessage;

// Response types
// Message with User details for display
export type MessageWithUser = Message & {
  user: User;
};

export type MessagesListResponse = MessageWithUser[];
export type OnlineUsersResponse = User[];

// WebSocket types
export const WS_EVENTS = {
  MESSAGE: 'message',
  USER_JOIN: 'user-join',
  USER_LEAVE: 'user-leave',
} as const;

export interface WsMessage<T = unknown> {
  type: keyof typeof WS_EVENTS;
  payload: T;
}
