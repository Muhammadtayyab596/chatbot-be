import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User, hashPassword } from '../models/User';

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin12345';
  const name = process.env.ADMIN_NAME || 'Administrator';

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`Promoted existing user ${email} to admin.`);
    } else {
      console.log(`Admin already exists: ${email}`);
    }
  } else {
    const passwordHash = await hashPassword(password);
    await User.create({ email, passwordHash, name, role: 'admin' });
    console.log(`Created admin user: ${email}`);
    console.log(`Initial password: ${password} — change after first login.`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(err => {
  console.error('Admin seed failed:', err);
  process.exit(1);
});
