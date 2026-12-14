"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { items, reports, sessions, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { int, str } from "@/lib/validation";

export async function moderateItemAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "itemId");
  const action = str(fd, "action", 10);
  if (!id || (action !== "hide" && action !== "restore")) return;
  const [item] = await db
    .update(items)
    .set({ moderation: action === "hide" ? "hidden" : "active" })
    .where(eq(items.id, id))
    .returning();
  if (item && action === "hide")
    await notify(item.userId, "moderation", "Your post was hidden", `"${item.title}" was hidden by a moderator for review.`, `/items/${item.id}`);
  revalidatePath("/admin/items");
  revalidatePath("/");
}

export async function setUserStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = int(fd, "userId");
  const status = str(fd, "status", 10);
  if (!id || id === admin.id || (status !== "active" && status !== "banned")) return;
  await db.update(users).set({ status }).where(eq(users.id, id));
  if (status === "banned") await db.delete(sessions).where(eq(sessions.userId, id));
  revalidatePath("/admin/users");
}

/** decision: dismiss | hide (hide post + resolve) | resolve (mark handled) */
export async function resolveReportAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "reportId");
  const decision = str(fd, "decision", 10);
  if (!id || !["dismiss", "hide", "resolve"].includes(decision)) return;
  const [report] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  if (!report) return;
  if (decision === "hide") {
    const [item] = await db.update(items).set({ moderation: "hidden" }).where(eq(items.id, report.itemId)).returning();
    if (item)
      await notify(item.userId, "moderation", "Your post was hidden", `"${item.title}" was hidden after a report (${report.reason}).`, `/items/${item.id}`);
  }
  await db
    .update(reports)
    .set({ status: decision === "dismiss" ? "dismissed" : "resolved" })
    .where(eq(reports.id, id));
  revalidatePath("/admin");
  revalidatePath("/admin/items");
}
