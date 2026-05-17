const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const crypto = require('crypto');

const connectDB = async () => {
  try {
    // Start an in-memory MongoDB instance
    const mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();

    const conn = await mongoose.connect(mongoUri);
    console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);

    // Seed data
    await seedMockData();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const seedMockData = async () => {
  try {
    const User = require('../models/User');
    const Evidence = require('../models/Evidence');

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[Seeder] Creating default demo user...');
      const demoUser = await User.create({
        name: 'Demo Inspector',
        email: 'demo@geovision.com',
        password: 'password123',
        role: 'admin',
        subscriptionPlan: 'premium',
        subscriptionStatus: 'active'
      });

      console.log('[Seeder] Seeding mock public evidence...');
      const mockIncidents = [
        {
          userId: demoUser._id,
          title: 'Hyderabad Street Pothole Hazard',
          description: 'A deep pothole in the middle of a busy street near Charminar posing immediate safety risks to local two-wheelers and auto-rickshaws.',
          mediaUrl: '/uploads/road_damage.png',
          mediaType: 'photo',
          originalFileName: 'road_damage.png',
          fileSize: 1048576,
          latitude: 17.3850,
          longitude: 78.4867,
          address: 'Near Charminar, Hyderabad, Telangana 500002, India',
          gpsAccuracy: 5,
          capturedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          evidenceId: 'EVD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
          hash: crypto.createHash('sha256').update('road_damage.png-mock-hash').digest('hex'),
          proofScore: 92,
          category: 'Road Damage',
          severity: 'High',
          visibility: 'public',
          locationPrivacy: 'exact',
          status: 'Submitted'
        },
        {
          userId: demoUser._id,
          title: 'Vijayawada Sidewalk Garbage Pile',
          description: 'Overflowing public bins with piles of plastic bags cluttering pedestrian pathways in Moghalrajapuram, presenting sanitation issues.',
          mediaUrl: '/uploads/garbage_accumulation.png',
          mediaType: 'photo',
          originalFileName: 'garbage_accumulation.png',
          fileSize: 1048576,
          latitude: 16.5062,
          longitude: 80.6480,
          address: 'Moghalrajapuram, Vijayawada, Andhra Pradesh 520010, India',
          gpsAccuracy: 5,
          capturedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
          evidenceId: 'EVD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
          hash: crypto.createHash('sha256').update('garbage_accumulation.png-mock-hash').digest('hex'),
          proofScore: 87,
          category: 'Garbage Issue',
          severity: 'Medium',
          visibility: 'public',
          locationPrivacy: 'exact',
          status: 'Submitted'
        },
        {
          userId: demoUser._id,
          title: 'Visakhapatnam Beach Road Collision',
          description: 'A minor auto-rickshaw and car collision near RK Beach Road, causing temporary traffic slowdowns.',
          mediaUrl: '/uploads/accident_scene.png',
          mediaType: 'photo',
          originalFileName: 'accident_scene.png',
          fileSize: 1048576,
          latitude: 17.6868,
          longitude: 83.2185,
          address: 'RK Beach Rd, Visakhapatnam, Andhra Pradesh 530003, India',
          gpsAccuracy: 5,
          capturedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000), // 12 days ago
          evidenceId: 'EVD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
          hash: crypto.createHash('sha256').update('accident_scene.png-mock-hash').digest('hex'),
          proofScore: 95,
          category: 'Road Accident',
          severity: 'High',
          visibility: 'public',
          locationPrivacy: 'exact',
          status: 'Submitted'
        },
        {
          userId: demoUser._id,
          title: 'NRI Tech Fest: AI & Robotics Seminar',
          description: 'Students attending the national level guest lecture and interactive technical seminar in the main seminar hall at NRI Institute of Technology.',
          mediaUrl: '/uploads/college_seminar.png',
          mediaType: 'photo',
          originalFileName: 'college_seminar.png',
          fileSize: 2048576,
          latitude: 16.6347,
          longitude: 80.7983,
          address: 'NRI Institute of Technology, Pothavarappadu, Agiripalli, Andhra Pradesh 521212, India',
          gpsAccuracy: 3,
          capturedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
          evidenceId: 'EVD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
          hash: crypto.createHash('sha256').update('college_seminar.png-mock-hash').digest('hex'),
          proofScore: 98,
          category: 'College',
          severity: 'Low',
          visibility: 'public',
          locationPrivacy: 'exact',
          status: 'Captured'
        },
        {
          userId: demoUser._id,
          title: 'NRI College Annual Cultural Day Celebration',
          description: 'Vibrant student groups celebrating and performing during the annual cultural fest on the campus grounds.',
          mediaUrl: '/uploads/college_cultural.png',
          mediaType: 'photo',
          originalFileName: 'college_cultural.png',
          fileSize: 2048576,
          latitude: 16.6340,
          longitude: 80.7990,
          address: 'NRI IT Main Grounds, Pothavarappadu, Agiripalli, Andhra Pradesh 521212, India',
          gpsAccuracy: 4,
          capturedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
          evidenceId: 'EVD-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
          hash: crypto.createHash('sha256').update('college_cultural.png-mock-hash').digest('hex'),
          proofScore: 99,
          category: 'Event',
          severity: 'Low',
          visibility: 'public',
          locationPrivacy: 'exact',
          status: 'Captured'
        }
      ];

      await Evidence.create(mockIncidents);
      console.log('[Seeder] Database successfully seeded with demo mock data!');
    }
  } catch (err) {
    console.error('[Seeder] Failed to seed database:', err);
  }
};

module.exports = connectDB;

