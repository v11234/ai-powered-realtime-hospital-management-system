import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { clerkClient } from "./lib/auth";

const DEFAULT_PASSWORD = "Password123!";

async function syncAllUsersToClerk() {
  if (!process.env.CLERK_SECRET_KEY) {
    console.error("❌ CLERK_SECRET_KEY is missing in backend/.env");
    process.exit(1);
  }

  try {
    console.log("🔄 Connecting to MongoDB...");
    await connectDB();

    const userCollection = mongoose.connection.collection("user");
    const users = await userCollection.find({}).toArray();

    console.log(`Found ${users.length} users in MongoDB. Syncing to Clerk...\n`);

    let created = 0;
    let linked = 0;
    let skipped = 0;
    let failed = 0;

    for (const user of users) {
      const email = String(user.email || "").trim().toLowerCase();
      if (!email) {
        console.warn(`⚠️ Skipping user ${user._id} (no email)`);
        skipped++;
        continue;
      }

      try {
        // 1. Check if already exists in Clerk by email
        const existingList = await clerkClient.users.getUserList({
          emailAddress: [email],
        });

        let clerkUser = existingList.data[0];

        if (clerkUser) {
          // Ensure role metadata is synced in Clerk
          if (clerkUser.publicMetadata?.role !== user.role) {
            clerkUser = await clerkClient.users.updateUserMetadata(
              clerkUser.id,
              {
                publicMetadata: {
                  ...clerkUser.publicMetadata,
                  role: user.role || "patient",
                },
              },
            );
          }

          await userCollection.updateOne(
            { _id: user._id },
            { $set: { clerkId: clerkUser.id, updatedAt: new Date() } },
          );
          console.log(`🔗 Linked existing Clerk user: ${email} (${user.role}) -> ${clerkUser.id}`);
          linked++;
        } else {
          // 2. Create user in Clerk
          const fullName = String(user.name || email.split("@")[0]).trim();
          const parts = fullName.split(/\s+/);
          const firstName = parts[0] || fullName;
          const lastName = parts.slice(1).join(" ") || undefined;

          clerkUser = await clerkClient.users.createUser({
            emailAddress: [email],
            password: DEFAULT_PASSWORD,
            firstName,
            lastName,
            publicMetadata: {
              role: user.role || "patient",
            },
            skipPasswordChecks: true,
          });

          await userCollection.updateOne(
            { _id: user._id },
            { $set: { clerkId: clerkUser.id, updatedAt: new Date() } },
          );
          console.log(`✅ Created in Clerk: ${email} (${user.role}) -> ${clerkUser.id}`);
          created++;
        }
      } catch (err: any) {
        const msg =
          err?.errors?.[0]?.longMessage ||
          err?.errors?.[0]?.message ||
          err?.message ||
          String(err);
        console.error(`❌ Failed for ${email}: ${msg}`);
        failed++;
      }
    }

    console.log("\n────────────────────────────────────────");
    console.log(
      `Done! Created: ${created} | Linked: ${linked} | Skipped: ${skipped} | Failed: ${failed}`,
    );
    console.log(`Default password for newly created Clerk users: ${DEFAULT_PASSWORD}`);
    console.log("────────────────────────────────────────");
  } catch (error) {
    console.error("❌ Sync failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
}

syncAllUsersToClerk();
