require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
    email: 'doctor@medislot.com',
    phone: '9876543210',
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
    email: 'priya@medislot.com',
    phone: '9876543211',
  },
  {
    name: 'Dr. Rohan Desai',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: true,
    email: 'rohan@medislot.com',
    phone: '9876543212',
  },
  {
    name: 'Dr. Kavita Joshi',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
    email: 'kavita@medislot.com',
    phone: '9876543213',
  },
];

async function seedDatabase() {
  await connectDB();
  const hashedPassword = await bcrypt.hash('Doctor@123', 10);

  for (const item of SEED_DOCTORS) {
    const doctor = await Doctor.findOneAndUpdate(
      { name: item.name },
      {
        $setOnInsert: {
          name: item.name,
          specialization: item.specialization,
          consultationFee: item.consultationFee,
          isAvailable: item.isAvailable,
        },
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: item.email },
      {
        name: item.name,
        email: item.email,
        password: hashedPassword,
        phone: item.phone,
        role: 'doctor',
        doctorId: doctor._id,
      },
      { upsert: true, new: true }
    );
  }

  console.log('Seeded 4 doctors and linked doctor login credentials (password: Doctor@123).');
  await mongoose.disconnect();
  console.log('Seed complete.');
}

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
