import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('GOOGLE_APPLICATION_CREDENTIALS is required (service account JSON path).');
  process.exit(1);
}
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: 'souqyemen' });
const db = admin.firestore();
const data = JSON.parse(readFileSync(new URL('./seed-data.json', import.meta.url), 'utf8'));

async function seedCollection(name, docs) {
  const entries = Object.entries(docs || {});
  let n = 0;
  for (let i = 0; i < entries.length; i += 400) {
    const batch = db.batch();
    for (const [id, doc] of entries.slice(i, i + 400)) {
      batch.set(db.collection(name).doc(id), { ...doc, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      n++;
    }
    await batch.commit();
  }
  console.log(`  ${name}: ${n} docs`);
  return n;
}

const report = {};
for (const [name, docs] of Object.entries(data)) report[name] = await seedCollection(name, docs);

// Admin user (email/password). Set via secrets; defaults used only if absent.
const email = process.env.ADMIN_EMAIL || 'admin@souqyemen.app';
const password = process.env.ADMIN_PASSWORD || 'SouqYemen@2026';
const auth = admin.auth();
let user;
try {
  user = await auth.getUserByEmail(email);
} catch {
  user = await auth.createUser({ email, password, displayName: 'مشرف سوقنا اليمني' });
}
await auth.setCustomUserClaims(user.uid, { admin: true });
await db.collection('admins').doc(user.uid).set({ email, role: 'owner', updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
await db.collection('users').doc(user.uid).set({ name: 'مشرف الموقع', email, role: 'admin', updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
console.log(`  admin: ${email} (uid=${user.uid})`);
console.log('DONE', JSON.stringify(report));
process.exit(0);
