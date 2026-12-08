require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Joshi',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
  },
];

async function seedDatabase() {
  await connectDB();

  for (const doc of SEED_DOCTORS) {
    await Doctor.findOneAndUpdate(
      { name: doc.name },
      { $setOnInsert: doc },
      { upsert: true, new: true }
    );
  }

  console.log('Seeded doctors collection (4 doctors, 1 unavailable).');
  await mongoose.disconnect();
  console.log('Seed complete.');
}

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
