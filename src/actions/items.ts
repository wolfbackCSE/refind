"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { itemImages, items, reports, users } from "@/db/schema";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { CATEGORY_SLUGS, REPORT_REASONS } from "@/lib/constants";
import { isValidDivisionDistrict } from "@/lib/locations";
import { MATCH_NOTIFY_SCORE } from "@/lib/matching";
import { notify } from "@/lib/notify";
import { findMatches } from "@/lib/queries";
import { saveImages } from "@/lib/uploads";
import { int, str, validDate, type ActionState } from "@/lib/validation";

export async function createItemAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();

  const type = str(fd, "type", 10);
  if (type !== "lost" && type !== "found") return { error: "Invalid post type." };

  const title = str(fd, "title", 120);
  const category = str(fd, "category", 30);
  const description = str(fd, "description", 2000);
  const division = str(fd, "division", 40);
  const district = str(fd, "district", 40);
  const area = str(fd, "area", 80);
  const specificLocation = str(fd, "specificLocation", 160);
  const eventDate = str(fd, "eventDate", 10);
  const question = str(fd, "verificationQuestion", 200);
  const latRaw = str(fd, "lat", 20);
  const lngRaw = str(fd, "lng", 20);

  if (title.length < 3) return { error: "Please enter an item name (at least 3 characters)." };
  if (!CATEGORY_SLUGS.includes(category)) return { error: "Please choose a category." };
  if (description.length < 10) return { error: "Please describe the item in at least 10 characters." };
  if (!isValidDivisionDistrict(division, district)) return { error: "Please choose a valid division and district." };
  if (area.length < 2) return { error: "Please enter or choose an area." };
  if (!validDate(eventDate)) return { error: "Please choose a valid date." };
  const today = new Date().toISOString().slice(0, 10);
  const earliest = new Date(Date.now() - 730 * 86400000).toISOString().slice(0, 10);
  if (eventDate > today) return { error: "The date cannot be in the future." };
  if (eventDate < earliest) return { error: "The date cannot be more than two years ago." };
  if (type === "found" && question.length < 5)
    return { error: "Add a verification question only the real owner could answer (e.g. a detail inside the item)." };

  let lat: number | null = null;
  let lng: number | null = null;
  if (latRaw && lngRaw) {
    lat = Number(latRaw);
    lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return { error: "Invalid map coordinates." };
  }

  const upload = await saveImages(fd.getAll("images"));
  if (upload.error) return { error: upload.error };

  const [item] = await db
    .insert(items)
    .values({
      userId: user.id,
      type,
      title,
      category,
      description,
      division,
      district,
      area,
      specificLocation: specificLocation || null,
      lat,
      lng,
      eventDate,
      verificationQuestion: type === "found" ? question : null,
    })
    .returning();
  if (upload.files.length) {
    await db.insert(itemImages).values(upload.files.map((filename) => ({ itemId: item.id, filename })));
  }

  // Smart matching: tell both parties about strong matches.
  const strong = await findMatches(item, 5, MATCH_NOTIFY_SCORE);
  for (const m of strong) {
    const label = item.type === "lost" ? "found" : "lost";
    await notify(
      item.userId,
      "match",
      `${m.score}% possible match`,
      `A ${label} post "${m.item.title}" looks similar to your "${item.title}".`,
      `/items/${m.item.id}`,
    );
    await notify(
      m.item.userId,
      "match",
      `${m.score}% possible match`,
      `A new ${item.type} post "${item.title}" looks similar to your "${m.item.title}".`,
      `/items/${item.id}`,
    );
  }

  revalidatePath("/");
  redirect(`/items/${item.id}`);
}

export async function setItemStatusAction(fd: FormData) {
  const user = await requireUser();
  const id = int(fd, "itemId");
  const status = str(fd, "status", 10);
  if (!id || (status !== "open" && status !== "resolved")) return;
  await db.update(items).set({ status }).where(and(eq(items.id, id), eq(items.userId, user.id)));
  revalidatePath(`/items/${id}`);
  revalidatePath("/dashboard");
}

export async function deleteItemAction(fd: FormData) {
  const user = await requireUser();
  const id = int(fd, "itemId");
  if (!id) return;
  const [item] = await db.select().from(items).where(eq(items.id, id)).limit(1);
  if (!item || (item.userId !== user.id && user.role !== "admin")) return;
  await db.delete(items).where(eq(items.id, id));
  revalidatePath("/");
  redirect(user.role === "admin" && item.userId !== user.id ? "/admin/items" : "/dashboard");
}

export async function reportItemAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in to report a post." };
  const id = int(fd, "itemId");
  const reason = str(fd, "reason", 60);
  const details = str(fd, "details", 500);
  if (!id) return { error: "Invalid post." };
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) return { error: "Please choose a reason." };

  const [item] = await db.select({ id: items.id, userId: items.userId }).from(items).where(eq(items.id, id)).limit(1);
  if (!item) return { error: "Post not found." };
  if (item.userId === user.id) return { error: "You cannot report your own post." };
  const dup = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.itemId, id), eq(reports.reporterId, user.id), eq(reports.status, "open")))
    .limit(1);
  if (dup.length) return { error: "You have already reported this post. Our team will review it." };

  await db.insert(reports).values({ itemId: id, reporterId: user.id, reason, details: details || null });
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  for (const a of admins) await notify(a.id, "moderation", "New post report", `Post #${id} was reported: ${reason}`, "/admin");
  return { success: "Thanks — your report was sent to our moderators." };
}
