import admin from "firebase-admin";

const firebaseConfig = {
  projectId: "savi-v3",
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || "firebase-adminsdk@savi-v3.iam.gserviceaccount.com",
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") || "",
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(firebaseConfig as admin.ServiceAccount),
    projectId: "savi-v3",
  });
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
