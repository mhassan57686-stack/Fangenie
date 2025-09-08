require('module-alias/register');
require('dotenv').config({ path: process.env.DOTENV_PATH || '.env' });

const mongoose = require('mongoose');
const config = require('@config');
const User = require('@models/User');

const dropDatabase = async () => {
  try {
    // Connect to MongoDB if not already connected
    if (!mongoose.connection.readyState) {
      await mongoose.connect(config.mongoUri);
      console.log('Connected to MongoDB for dropping database');
    }
    
    await mongoose.connection.db.dropDatabase();
    console.log('Database dropped successfully');
  } catch (error) {
    console.error('Error dropping database:', error);
  }
};

const seedSuperAdmin = async () => {
  try {
    // Check if already connected
    if (!mongoose.connection.readyState) {
      await mongoose.connect(config.mongoUri);
      console.log('Connected to MongoDB for seeding');
    }

    // Check if super admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@fangenie.com' });
    
    if (existingAdmin) {
      console.log('Super admin already exists');
      await mongoose.disconnect();
      return;
    }

    // Create super admin
    const superAdmin = new User({
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin@fangenie.com',
      password: 'password',
      role: 'superAdmin',
      status: 'active',
      otp: null,
      otpExpires: null,
      otpPurpose: null,
      passwordResetToken: null,
      passwordResetExpires: null
    });

    await superAdmin.save();
    console.log('Super admin created successfully');

    // Disconnect from MongoDB
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  } catch (error) {
    console.error('Error seeding super admin:', error);
    process.exit(1);
  }
};

const runSeeders = async () => {
  await dropDatabase();
  await seedSuperAdmin();
};

runSeeders();