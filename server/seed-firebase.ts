import { firebaseAuth } from "./firebase";
import { storage } from "./storage";
import { randomUUID } from "crypto";

export async function seedFirebaseUsers() {
  const superadminEmail = "muhammadaqilfazli@gmail.com";
  const adminEmail = "farisalfajri17@gmail.com";
  const defaultPassword = "TempPassword@2024!";

  try {
    console.log("🔐 Seeding Firebase users...");

    // Create Superadmin
    console.log(`Creating superadmin: ${superadminEmail}`);
    const superadminUser = await firebaseAuth.createUser({
      email: superadminEmail,
      password: defaultPassword,
      displayName: "Super Administrator",
    });
    console.log(`✓ Superadmin created with UID: ${superadminUser.uid}`);

    // Create Admin
    console.log(`Creating admin: ${adminEmail}`);
    const adminUser = await firebaseAuth.createUser({
      email: adminEmail,
      password: defaultPassword,
      displayName: "Administrator",
    });
    console.log(`✓ Admin created with UID: ${adminUser.uid}`);

    // Save to database
    console.log("💾 Saving to database...");
    
    const superadminRecord = await storage.createUser({
      uid: superadminUser.uid,
      username: "superadmin",
      email: superadminEmail,
      role: "superadmin",
      fullName: "Super Administrator",
    });
    
    await storage.updateUser(superadminRecord.id, { status: "active" });

    const adminRecord = await storage.createUser({
      uid: adminUser.uid,
      username: "admin",
      email: adminEmail,
      role: "admin",
      fullName: "Administrator",
    });

    await storage.updateUser(adminRecord.id, { status: "active" });

    console.log("✓ Database records created");
    console.log("\n📋 Credentials:");
    console.log(`Superadmin Email: ${superadminEmail}`);
    console.log(`Admin Email: ${adminEmail}`);
    console.log(`Default Password: ${defaultPassword}`);
    console.log("\n⚠️  Users MUST change password after first login!\n");
  } catch (error: any) {
    if (error.code === "auth/email-already-exists") {
      console.log("ℹ️  Users already exist in Firebase");
    } else {
      console.error("Error seeding Firebase users:", error);
    }
  }
}

// Run if called directly
if (require.main === module) {
  seedFirebaseUsers().then(() => process.exit(0)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
