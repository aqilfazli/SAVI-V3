import admin from "firebase-admin";

const serviceAccount = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? undefined
  : {
      type: "service_account",
      project_id: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || "savi-v3",
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") || undefined,
    };

if (!admin.apps.length) {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    // Let the SDK load the credentials from the file path
    admin.initializeApp();
  } else {
    if (!serviceAccount || !serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error(
        "Firebase Admin SDK requires service account credentials. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY and FIREBASE_PROJECT_ID."
      );
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      projectId: serviceAccount.project_id,
    });
  }
}

export const firebaseAuth = admin.auth();
export const firebaseDB = admin.firestore();

export async function verifyIdToken(token: string) {
  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token);
    return decodedToken;
  } catch (error) {
    throw error;
  }
}

export async function createUserInFirebase(email: string, password: string) {
  try {
    const userRecord = await firebaseAuth.createUser({
      email,
      password,
      displayName: email.split("@")[0],
    });
    return userRecord;
  } catch (error) {
    throw error;
  }
}

export async function setUserCustomClaims(uid: string, claims: Record<string, any>) {
  try {
    await firebaseAuth.setCustomUserClaims(uid, claims);
  } catch (error) {
    throw error;
  }
}
