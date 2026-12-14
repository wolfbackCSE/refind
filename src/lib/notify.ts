import "server-only";
import { db } from "@/db";
import { notifications } from "@/db/schema";

export async function notify(userId: number, type: string, title: string, body: string, link?: string) {
  await db.insert(notifications).values({ userId, type, title, body, link: link ?? null });
}
