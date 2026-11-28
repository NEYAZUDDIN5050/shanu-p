import 'dotenv/config';
import mongoose from 'mongoose';
import { Appointment } from './src/models/Appointment.js';

const day = (n) => new Date(Date.now() + n * 86400000);

await mongoose.connect(process.env.MONGODB_URI);
await Appointment.insertMany([
  { name: 'Rahul Sharma', phone: '9876543210', email: 'rahul@test.com', date: day(0), time: '10:00 AM', therapyType: 'Sports Injury Rehab', message: 'Knee pain after football.', status: 'pending' },
  { name: 'Priya Verma', phone: '9123456780', email: 'priya@test.com', date: day(1), time: '12:30 PM', therapyType: 'Back & Neck Pain', status: 'confirmed' },
  { name: 'Amit Khan', phone: '9988776655', date: day(-2), time: '04:00 PM', therapyType: 'Post-Surgery Recovery', status: 'completed' },
  { name: 'Sana Ali', phone: '9001122334', email: 'sana@test.com', date: day(3), time: '11:15 AM', therapyType: 'Neurological Physiotherapy', status: 'cancelled' },
  ...Array.from({ length: 8 }, (_, i) => ({
    name: `Test Patient ${i + 1}`, phone: `90000000${i}${i}`, date: day(i),
    time: '09:00 AM', therapyType: 'General consultation', status: 'pending',
  })),
]);
console.log('Seeded 12 appointments');
await mongoose.disconnect();