"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { claims, items } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { int, str, type ActionState } from "@/lib/validation";

export async function submitClaimAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const itemId = int(fd, "itemId");
  const message = str(fd, "message", 1000);
  const answer = str(fd, "verificationAnswer", 500);
  if (!itemId) return { error: "Invalid post." };

  const [item] = await db.select().from(items).where(eq(items.id, itemId)).limit(1);
  if (!item || item.moderation !== "active") return { error: "This post is not available." };
  if (item.status !== "open") return { error: "This post has already been resolved." };
  if (item.userId === user.id) return { error: "You cannot claim your own post." };
  if (message.length < 10) return { error: "Please explain why this item is yours (at least 10 characters)." };
  if (item.type === "found" && answer.length < 2) return { error: "Please answer the verification question." };

  const dup = await db
    .select({ id: claims.id })
    .from(claims)
    .where(and(eq(claims.itemId, itemId), eq(claims.claimantId, user.id), eq(claims.status, "pending")))
    .limit(1);
  if (dup.length) return { error: "You already have a pending request for this post." };

  await db.insert(claims).values({
    itemId,
    claimantId: user.id,
    message,
    verificationAnswer: item.type === "found" ? answer : null,
  });
  await notify(
    item.userId,
    "claim",
    item.type === "found" ? "New ownership claim" : "Someone says they found your item",
    `${user.name} sent a request for "${item.title}". Review it from your dashboard.`,
    `/items/${item.id}`,
  );
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/dashboard");
  return { success: "Request sent! The post owner has been notified and will review it." };
}

export async function decideClaimAction(fd: FormData) {
  const user = await requireUser();
  const claimId = int(fd, "claimId");
  const decision = str(fd, "decision", 10);
  if (!claimId || (decision !== "approve" && decision !== "reject")) return;

  const [row] = await db
    .select({ claim: claims, item: items })
    .from(claims)
    .innerJoin(items, eq(items.id, claims.itemId))
    .where(eq(claims.id, claimId))
    .limit(1);
  if (!row || row.item.userId !== user.id || row.claim.status !== "pending") return;

  const now = new Date();
  if (decision === "approve") {
    await db.update(claims).set({ status: "approved", resolvedAt: now }).where(eq(claims.id, claimId));
    await db.update(items).set({ status: "resolved" }).where(eq(items.id, row.item.id));
    const others = await db
      .update(claims)
      .set({ status: "rejected", resolvedAt: now })
      .where(and(eq(claims.itemId, row.item.id), eq(claims.status, "pending")))
      .returning();
    for (const o of others)
      await notify(o.claimantId, "claim", "Request closed", `"${row.item.title}" was returned to someone else.`, `/items/${row.item.id}`);
    await notify(
      row.claim.claimantId,
      "claim",
      "Your request was approved 🎉",
      `${user.name} approved your request for "${row.item.title}". Their contact details are now visible on the post — send a message to arrange the handover.`,
      `/items/${row.item.id}`,
    );
  } else {
    await db.update(claims).set({ status: "rejected", resolvedAt: now }).where(eq(claims.id, claimId));
    await notify(row.claim.claimantId, "claim", "Request declined", `Your request for "${row.item.title}" was declined.`, `/items/${row.item.id}`);
  }
  revalidatePath(`/items/${row.item.id}`);
  revalidatePath("/dashboard");
}
