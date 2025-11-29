#!/usr/bin/env node
import "dotenv/config";
import pkg from "pg";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import admin from "firebase-admin";

const { Pool } = pkg;

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set. Aborting seeding.");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

const SUPERADMIN_EMAIL =
  process.env.SUPERADMIN_EMAIL || "superadmin@example.com";
const SUPERADMIN_PASSWORD =
  process.env.SUPERADMIN_PASSWORD || "SuperAdmin@2024!";
const SUPERADMIN_FULLNAME =
  process.env.SUPERADMIN_FULLNAME || "Super Administrator";

// Initialize Firebase Admin SDK using env vars (either GOOGLE_APPLICATION_CREDENTIALS
// or explicit FIREBASE_* vars). This mirrors server/firebase.ts behavior.
const serviceAccount = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? undefined
  : {
      type: "service_account",
      project_id:
        process.env.FIREBASE_PROJECT_ID ||
        process.env.GOOGLE_CLOUD_PROJECT ||
        "savi-v3",
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key:
        process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") || undefined,
    };

if (!admin.apps.length) {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp();
  } else {
    if (
      !serviceAccount ||
      !serviceAccount.project_id ||
      !serviceAccount.client_email ||
      !serviceAccount.private_key
    ) {
      console.warn(
        "Firebase service account not fully configured. Firebase user creation will be skipped."
      );
    } else {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id,
      });
    }
  }
}

async function main() {
  const client = await pool.connect();
  try {
    // Ensure Firebase user exists (if Firebase initialized)
    let firebaseUid = null;
    if (admin.apps.length) {
      try {
        const existingFirebaseUser = await admin
          .auth()
          .getUserByEmail(SUPERADMIN_EMAIL)
          .catch(() => null);
        if (existingFirebaseUser) {
          firebaseUid = existingFirebaseUser.uid;
          console.log(
            `Found existing Firebase user: ${SUPERADMIN_EMAIL} (uid=${firebaseUid})`
          );
        } else {
          const created = await admin.auth().createUser({
            email: SUPERADMIN_EMAIL,
            password: SUPERADMIN_PASSWORD,
            displayName: SUPERADMIN_EMAIL.split("@")[0],
          });
          firebaseUid = created.uid;
          console.log(
            `Created Firebase user: ${SUPERADMIN_EMAIL} (uid=${firebaseUid})`
          );
        }

        // Set custom claims so client/server can use role
        try {
          await admin
            .auth()
            .setCustomUserClaims(firebaseUid, { role: "superadmin" });
          console.log("Set Firebase custom claims: role=superadmin");
        } catch (e) {
          console.warn("Failed to set custom claims on Firebase user:", e);
        }
      } catch (e) {
        console.warn(
          "Firebase user creation/check failed, continuing with Postgres only:",
          e?.message || e
        );
      }
    } else {
      console.warn(
        "Firebase Admin not initialized; skipping Firebase user creation."
      );
    }

    // Check if a user with this email already exists in Postgres
    const check = await client.query(
      "SELECT id, email, role, uid FROM users WHERE email = $1 LIMIT 1",
      [SUPERADMIN_EMAIL]
    );
    const username = "superadmin";
    const hashed = await bcrypt.hash(SUPERADMIN_PASSWORD, 10);

    if (check.rowCount > 0) {
      const existing = check.rows[0];
      console.log(
        `Superadmin already exists in Postgres: ${existing.email} (role=${existing.role})`
      );
      if (firebaseUid && (!existing.uid || existing.uid !== firebaseUid)) {
        await client.query(
          "UPDATE users SET uid = $1, updated_at = now() WHERE id = $2",
          [firebaseUid, existing.id]
        );
        console.log("Updated Postgres user with Firebase UID");
      }
      // Optionally update password to match provided seed password
      // await client.query('UPDATE users SET password = $1 WHERE id = $2', [hashed, existing.id]);
      return;
    }

    // Insert new Postgres user with Firebase UID (if available)
    const id = randomUUID();
    const uidToStore = firebaseUid || `firebase-${id}`;

    const insertSql = `INSERT INTO users (id, uid, username, email, password, role, status, full_name, refresh_token, avatar, phone, address, is_active, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,now(),now()) RETURNING *`;

    const values = [
      id,
      uidToStore,
      username,
      SUPERADMIN_EMAIL,
      hashed,
      "superadmin",
      "active",
      SUPERADMIN_FULLNAME,
      null,
      null,
      null,
      null,
      true,
    ];

    const res = await client.query(insertSql, values);
    console.log("Superadmin created in Postgres:", res.rows[0].email);
    console.log("Credentials:");
    console.log(`  email: ${SUPERADMIN_EMAIL}`);
    console.log(`  password: ${SUPERADMIN_PASSWORD}`);
    console.log("Please change the password after first login.");
  } catch (err) {
    console.error("Failed to seed superadmin:", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
