import "server-only";
import { count } from "drizzle-orm";
import { db } from "@/db";
import { items, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";

let done: Promise<void> | null = null;

/**
 * First-run bootstrap: when the users table is empty, create an admin, a demo
 * user and a few demo posts. Disable with SEED_DEMO=false.
 */
export function ensureSeed(): Promise<void> {
  if (process.env.SEED_DEMO === "false") return Promise.resolve();
  if (!done) done = run().catch((e) => {
    done = null;
    console.error("seed failed", e);
  });
  return done;
}

const day = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

async function run() {
  const [{ n }] = await db.select({ n: count() }).from(users);
  if (n > 0) return;

  const [admin] = await db
    .insert(users)
    .values({
      name: "ReFind Admin",
      email: process.env.ADMIN_EMAIL ?? "admin@refind.app",
      passwordHash: await hashPassword(process.env.ADMIN_PASSWORD ?? "Admin@12345"),
      role: "admin",
    })
    .returning();
  const [demo] = await db
    .insert(users)
    .values({
      name: "Demo User",
      email: "demo@refind.app",
      passwordHash: await hashPassword("Demo@12345"),
      phone: "01700000000",
    })
    .returning();

  const base = { division: "Dhaka", district: "Dhaka" };
  await db.insert(items).values([
    { userId: demo.id, type: "lost", title: "Black leather wallet", category: "wallets", description: "Black leather bifold wallet with student ID card, some cash and a bKash card. Lost while walking near the lake.", ...base, area: "Dhanmondi", specificLocation: "Dhanmondi Lake, Road 8A", lat: 23.7461, lng: 90.3742, eventDate: day(3) },
    { userId: admin.id, type: "found", title: "Brown leather wallet with cards", category: "wallets", description: "Found a leather wallet containing a student ID card and several bank cards on a bench near Dhanmondi lake.", ...base, area: "Dhanmondi", specificLocation: "Dhanmondi Lake, near Road 7", lat: 23.7455, lng: 90.3755, eventDate: day(2), verificationQuestion: "What name is printed on the ID card inside?" },
    { userId: demo.id, type: "lost", title: "Blue iPhone 13", category: "phones", description: "Blue iPhone 13 with a transparent case and a cracked corner. Left in a rickshaw.", ...base, area: "Gulshan", specificLocation: "Gulshan 2 circle", lat: 23.7925, lng: 90.4078, eventDate: day(5) },
    { userId: admin.id, type: "found", title: "Blue smartphone iPhone", category: "phones", description: "Found an iPhone in a clear case with a cracked corner, locked screen.", ...base, area: "Banani", specificLocation: "Banani road 11", lat: 23.7937, lng: 90.4066, eventDate: day(4), verificationQuestion: "What is the wallpaper on the lock screen?" },
    { userId: admin.id, type: "lost", title: "House keys with red keychain", category: "keys", description: "Bunch of four keys on a red keychain with a small football charm.", ...base, area: "Uttara", specificLocation: "Sector 7 park", lat: 23.8759, lng: 90.3795, eventDate: day(1) },
    { userId: demo.id, type: "found", title: "Keys with red tag and football charm", category: "keys", description: "Found a set of keys with a red keychain and football charm near the Uttara park.", ...base, area: "Uttara", specificLocation: "Sector 7 park gate", lat: 23.8765, lng: 90.3801, eventDate: day(1), verificationQuestion: "How many keys are on the ring?" },
    { userId: demo.id, type: "lost", title: "Navy blue student backpack", category: "bags", description: "Navy blue backpack with laptop compartment, contains notebooks and a water bottle.", division: "Chattogram", district: "Chattogram", area: "GEC Circle", specificLocation: "Bus stop at GEC Circle", lat: 22.3594, lng: 91.8212, eventDate: day(6) },
    { userId: admin.id, type: "found", title: "Golden wrist watch", category: "jewelry", description: "Found an analog gold coloured wrist watch with a leather strap.", division: "Sylhet", district: "Sylhet", area: "Zindabazar", specificLocation: "Outside the main market", lat: 24.8967, lng: 91.8704, eventDate: day(2), verificationQuestion: "What brand is printed on the dial?" },
  ]);
}
