"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { messages, notifications, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { int, str, type ActionState } from "@/lib/validation";

export async function sendMessageAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const toId = int(fd, "toUserId");
  const itemId = int(fd, "itemId");
  const body = str(fd, "body", 1000);
  if (!toId || toId === user.id) return { error: "Invalid recipient." };
  if (!body) return { error: "Write a message first." };

  const [to] = await db.select({ id: users.id, status: users.status }).from(users).where(eq(users.id, toId)).limit(1);
  if (!to || to.status !== "active") return { error: "This user is unavailable." };

  await db.insert(messages).values({ senderId: user.id, recipientId: toId, itemId, body });
  await notify(toId, "message", `New message from ${user.name}`, body.slice(0, 120), `/messages/${user.id}${itemId ? `?item=${itemId}` : ""}`);
  revalidatePath("/messages");
  revalidatePath(`/messages/${toId}`);
  return { success: "sent" };
}

export async function markAllReadAction() {
  const user = await requireUser();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  revalidatePath("/notifications");
}
