require("module-alias/register");
const mongoose = require("mongoose");
const axios = require("axios");
const User = require("@models/User");

//47 E-4
// Configuration
const BASE_URL = "http://localhost:8000/api/v1";
const MONGODB_URI = process.env.MONGODB_URI;
const NUM_USERS = 100;
const EVENT_ID = "68ad82cd7059a1441a4a5add";
const SEAT_ID = [
  "seat-1755870169555-1-0",
  "seat-1755870169555-1-1",
  "seat-1755870169555-1-2",
  "seat-1755870169555-1-3",
  "seat-1755870169555-1-4",
  "seat-1755870169555-1-5",
  "seat-1755870169555-1-6",
  "seat-1755870169555-1-7",
  "seat-1755870169555-1-8",
  "seat-1755870169555-1-9",
  "seat-1755870169555-1-10",
];
// Test results tracking
const results = {
  totalUsers: 0,
  successfulLogins: 0,
  successfulBookings: 0,
  failedBookings: 0,
  errors: [],
  bookingDetails: [],
};

// Helper function to generate random user data
const generateUserData = (index) => ({
  firstName: `TestUser${index}`,
  lastName: `LastName${index}`,
  email: `testuser${index}@concurrenttest.com`,
  password: "TestPassword123!",
  status: "active",
});

// Helper function to create a user
const createUser = async (userData) => {
  try {
    let user = await User.findOne({ email: userData.email });

    if (!user) {
      user = new User(userData);
      await user.save();
    }

    return user;
  } catch (error) {
    throw error;
  }
};

// Helper function to login user and get token
const loginUser = async (email, password) => {
  try {
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      email,
      password,
    });

    if (response.data.status === "success") {
      return response.data.data.token;
    } else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    throw error;
  }
};

// Helper function to attempt booking
const attemptBooking = async (token, userId, eventId, seatIds) => {
  try {
    const response = await axios.post(
      `${BASE_URL}/event/${eventId}/check-and-lock-seats`,
      {
        seatIds: seatIds,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    // Check if the API response indicates success or failure
    if (response.data.success === false) {
      return {
        userId,
        success: false,
        error: response.data, // Store the full error response
        timestamp: new Date().toISOString(),
      };
    }

    return {
      userId,
      success: true,
      data: response.data,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      userId,
      success: false,
      error: error.response?.data || error.message,
      timestamp: new Date().toISOString(),
    };
  }
};

// Main function to run the concurrent booking test
const runConcurrentBookingTest = async () => {
  console.log("🚀 Starting Concurrent Booking Test...");
  console.log(`Testing ${NUM_USERS} users booking seat in event ${EVENT_ID}`);
  console.log("=====================================");

  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Create users
    console.log(`📝 Creating ${NUM_USERS} test users...`);
    const users = [];
    for (let i = 1; i <= NUM_USERS; i++) {
      const userData = generateUserData(i);
      const user = await createUser(userData);
      users.push(user);
    }
    results.totalUsers = users.length;
    console.log(`✅ Created ${users.length} users`);

    // Login all users
    console.log("🔐 Logging in users...");
    const userTokens = [];
    for (const user of users) {
      try {
        const token = await loginUser(user.email, "TestPassword123!");
        userTokens.push({ userId: user._id, email: user.email, token });
        results.successfulLogins++;
      } catch (error) {
        results.errors.push(`Login failed for ${user.email}: ${error.message}`);
      }
    }
    console.log(`✅ Successfully logged in ${results.successfulLogins} users`);

    // Perform concurrent booking attempts
    console.log("🎫 Starting concurrent booking attempts...");

    const bookingPromises = userTokens.map(({ userId, email, token }) =>
      attemptBooking(token, userId, EVENT_ID, SEAT_ID)
    );

    // Wait for all booking attempts to complete
    const bookingResults = await Promise.all(bookingPromises);

    // Process results
    for (const result of bookingResults) {
      console.log("result", result);
      if (result.success) {
        results.successfulBookings++;
        results.bookingDetails.push({
          userId: result.userId,
          bookingId: result.data.bookingId,
          timestamp: result.timestamp,
        });
      } else {
        results.failedBookings++;
        // Log the specific failure reason
        if (result.error.message === "Some seats are no longer available") {
          console.log(`❌ User ${result.userId} failed: Seat already taken`);
        } else {
          console.log(
            `❌ User ${result.userId} failed: ${
              result.error.message || "Unknown error"
            }`
          );
        }
      }
    }

    // Print results
    console.log("\n📊 Test Results:");
    console.log("================");
    console.log(`Total Users: ${results.totalUsers}`);
    console.log(`Successful Logins: ${results.successfulLogins}`);
    console.log(`Successful Bookings: ${results.successfulBookings}`);
    console.log(`Failed Bookings: ${results.failedBookings}`);
    console.log(
      `Success Rate: ${(
        (results.successfulBookings / results.successfulLogins) *
        100
      ).toFixed(2)}%`
    );

    if (results.successfulBookings > 1) {
      console.log("\n⚠️  RACE CONDITION DETECTED!");
      console.log("Multiple users were able to book the same seat.");
      console.log("This indicates a concurrency issue in the booking system.");
    } else if (results.successfulBookings === 1) {
      console.log("\n✅ No race condition detected.");
      console.log(
        "Only one user was able to book the seat, which is correct behavior."
      );
    } else {
      console.log("\n❌ No successful bookings occurred.");
      console.log(
        "This might indicate an issue with the test setup or the booking system."
      );
    }

    // Show booking details
    if (results.bookingDetails.length > 0) {
      console.log("\n📋 Successful Booking Details:");
      results.bookingDetails.forEach((detail, index) => {
        console.log(
          `${index + 1}. User: ${detail.userId}, Booking: ${
            detail.bookingId
          }, Time: ${detail.timestamp}`
        );
      });
    }
  } catch (error) {
    console.error("❌ Test failed:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("🏁 Test completed");
  }
};

// Function to clean up test data
const cleanupTestData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("🧹 Cleaning up test data...");

    // First, get the test user IDs
    const testUsers = await User.find({
      email: { $regex: /@concurrenttest\.com$/ },
    }).select("_id");

    const testUserIds = testUsers.map((user) => user._id);

    if (testUserIds.length > 0) {
      // Delete test bookings first
      const Booking = require("@models/Booking");
      const bookingDeleteResult = await Booking.deleteMany({
        userId: { $in: testUserIds },
      });
      console.log(`Deleted ${bookingDeleteResult.deletedCount} test bookings`);

      // Then delete test users
      const userDeleteResult = await User.deleteMany({
        _id: { $in: testUserIds },
      });
      console.log(`Deleted ${userDeleteResult.deletedCount} test users`);
    } else {
      console.log("No test users found to clean up");
    }

    await mongoose.disconnect();
    console.log("✅ Cleanup completed");
  } catch (error) {
    console.error("❌ Cleanup failed:", error.message);
  }
};

// Function to create test users only
const createTestUsers = async () => {
  console.log("🚀 Creating Test Users...");
  console.log(`Creating ${NUM_USERS} test users...`);
  console.log("=====================================");

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Create users
    console.log(`📝 Creating ${NUM_USERS} test users...`);
    const users = [];
    for (let i = 1; i <= NUM_USERS; i++) {
      const userData = generateUserData(i);
      const user = await createUser(userData);
      users.push(user);
    }
    console.log(`✅ Created ${users.length} users`);

    await mongoose.disconnect();
    console.log("🏁 User creation completed");
  } catch (error) {
    console.error("❌ User creation failed:", error.message);
  }
};

// Function to run concurrent booking test (without creating users)
const runConcurrentBookingTestOnly = async () => {
  console.log("🚀 Starting Concurrent Booking Test...");
  console.log(
    `Testing ${NUM_USERS} users booking seat ${SEAT_ID} in event ${EVENT_ID}`
  );
  console.log("=====================================");

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Find existing test users
    console.log("🔍 Finding existing test users...");
    const users = await User.find({
      email: { $regex: /@concurrenttest\.com$/ },
    });

    if (users.length === 0) {
      console.log('❌ No test users found. Please run "create-users" first.');
      return;
    }

    console.log(`✅ Found ${users.length} existing test users`);

    // Login all users
    console.log("🔐 Logging in users...");
    const userTokens = [];
    for (const user of users) {
      try {
        const token = await loginUser(user.email, "TestPassword123!");
        userTokens.push({ userId: user._id, email: user.email, token });
        results.successfulLogins++;
      } catch (error) {
        results.errors.push(`Login failed for ${user.email}: ${error.message}`);
      }
    }
    console.log(`✅ Successfully logged in ${results.successfulLogins} users`);

    // Perform concurrent booking attempts
    console.log("🎫 Starting concurrent booking attempts...");

    const bookingPromises = userTokens.map(({ userId, email, token }) =>
      attemptBooking(token, userId, EVENT_ID, SEAT_ID)
    );

    // Wait for all booking attempts to complete
    const bookingResults = await Promise.all(bookingPromises);

    // Process results
    for (const result of bookingResults) {
      if (result.success) {
        results.successfulBookings++;
        results.bookingDetails.push({
          userId: result.userId,
          bookingId: result.data.bookingId,
          timestamp: result.timestamp,
        });
      } else {
        results.failedBookings++;
        // Log the specific failure reason
        if (result.error.message === "Some seats are no longer available") {
          console.log(`❌ User ${result.userId} failed: Seat already taken`);
        } else {
          console.log(
            `❌ User ${result.userId} failed: ${
              result.error.message || "Unknown error"
            }`
          );
        }
      }
    }

    // Print results
    console.log("\n📊 Test Results:");
    console.log("================");
    console.log(`Total Users: ${users.length}`);
    console.log(`Successful Logins: ${results.successfulLogins}`);
    console.log(`Successful Bookings: ${results.successfulBookings}`);
    console.log(`Failed Bookings: ${results.failedBookings}`);
    console.log(
      `Success Rate: ${(
        (results.successfulBookings / results.successfulLogins) *
        100
      ).toFixed(2)}%`
    );

    if (results.successfulBookings > 1) {
      console.log("\n⚠️  RACE CONDITION DETECTED!");
      console.log("Multiple users were able to book the same seat.");
      console.log("This indicates a concurrency issue in the booking system.");
    } else if (results.successfulBookings === 1) {
      console.log("\n✅ No race condition detected.");
      console.log(
        "Only one user was able to book the seat, which is correct behavior."
      );
    } else {
      console.log("\n❌ No successful bookings occurred.");
      console.log(
        "This might indicate an issue with the test setup or the booking system."
      );
    }

    // Show booking details
    if (results.bookingDetails.length > 0) {
      console.log("\n📋 Successful Booking Details:");
      results.bookingDetails.forEach((detail, index) => {
        console.log(
          `${index + 1}. User: ${detail.userId}, Booking: ${
            detail.bookingId
          }, Time: ${detail.timestamp}`
        );
      });
    }
  } catch (error) {
    console.error("❌ Test failed:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("🏁 Test completed");
  }
};

// Command line interface
const main = async () => {
  const command = process.argv[2];

  switch (command) {
    case "create-users":
      await createTestUsers();
      break;
    case "test":
      await runConcurrentBookingTestOnly();
      break;
    case "cleanup":
      await cleanupTestData();
      break;
    default:
      console.log("Usage:");
      console.log(
        "  node concurrent_booking_test.js create-users  - Create test users (run once)"
      );
      console.log(
        "  node concurrent_booking_test.js test           - Run the concurrent booking test"
      );
      console.log(
        "  node concurrent_booking_test.js cleanup        - Clean up test data"
      );
      break;
  }
};

// Run the script
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  runConcurrentBookingTest,
  cleanupTestData,
};
