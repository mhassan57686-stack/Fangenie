const Event = require("../models/Event");
const User = require("../models/User");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const Venue = require("../models/Venue");
const DiscountCode = require("../models/DiscountCode");
const RefundRequest = require("../models/RefundRequest");
const PDFGenerator = require("@utils/pdfGenerator");

//get total registered users
exports.getTotalRegisteredUsers = async (req, res) => {
  const totalRegisteredUsers = await User.countDocuments({});
  res.status(200).json({
    status: "success",
    data: totalRegisteredUsers,
  });
};
//get total events
exports.getTotalEvents = async (req, res) => {
  const totalEvents = await Event.countDocuments({ isDeleted: false });
  res.status(200).json({
    status: "success",
    data: totalEvents,
  });
};

// get number of tickets sold
exports.getTotalTicketsSold = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      { $match: { status: "completed" } },
      {
        $group: {
          _id: null,
          totalTicketsSold: { $sum: { $size: "$selectedSeats" } },
        },
      },
    ]);

    const total = result[0]?.totalTicketsSold || 0;

    res.status(200).json({
      success: true,
      data: { totalTicketsSold: total },
    });
  } catch (error) {
    console.error("Error getting total tickets sold:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
//get total sales from all transactions
exports.getTotalSales = async (req, res) => {
  try {
    const result = await Transaction.aggregate([
      {
        $match: { status: "succeeded" },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$paidAmount" },
        },
      },
    ]);

    const total = result[0]?.totalSales || 0;

    res.status(200).json({
      success: true,
      data: { totalSales: total },
    });
  } catch (error) {
    console.error("Error fetching total sales:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
//get tickets sales monthly (count)
exports.getMonthlyTicketSales = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $match: {
          status: "completed",
          createdAt: { $exists: true },
        },
      },
      {
        $project: {
          yearMonth: {
            $dateToString: { format: "%Y-%m", date: "$createdAt" },
          },
          ticketsSold: { $size: "$selectedSeats" },
        },
      },
      {
        $group: {
          _id: "$yearMonth",
          ticketsSold: { $sum: "$ticketsSold" },
        },
      },
      {
        $sort: { _id: 1 }, // sort by month ascending
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          ticketsSold: 1,
        },
      },
    ]);

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    console.error("Error fetching monthly ticket sales:", err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
//get top performing events
exports.getTopPerformingEvents = async (req, res) => {
  try {
    const topEvents = await Booking.aggregate([
      {
        $match: {
          status: "completed",
        },
      },
      {
        $group: {
          _id: "$eventId",
          ticketsSold: { $sum: { $size: "$selectedSeats" } },
          totalSales: { $sum: "$price" },
        },
      },
      {
        $addFields: {
          avgTicketPrice: {
            $cond: [
              { $eq: ["$ticketsSold", 0] },
              0,
              { $divide: ["$totalSales", "$ticketsSold"] },
            ],
          },
        },
      },
      {
        $sort: { ticketsSold: -1, totalSales: -1 },
      },
      { $limit: 8 },
      {
        $lookup: {
          from: "events",
          localField: "_id",
          foreignField: "_id",
          as: "event",
        },
      },
      {
        $unwind: "$event",
      },
      {
        $project: {
          _id: 0,
          eventId: "$_id",
          eventName: "$event.name",
          ticketsSold: 1,
          totalSales: 1,
          avgTicketPrice: { $round: ["$avgTicketPrice", 2] },
        },
      },
    ]);

    res.status(200).json({ success: true, data: topEvents });
  } catch (error) {
    console.error("Error in getTopPerformingEvents:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
//get top 1 trending event only by number of tickets sold and total sales
exports.getTopTrendingEvent = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $match: {
          status: "completed",
        },
      },
      {
        $group: {
          _id: "$eventId",
          ticketsSold: {
            $sum: {
              $cond: [
                { $isArray: "$selectedSeats" },
                { $size: "$selectedSeats" },
                0,
              ],
            },
          },
          totalSales: { $sum: "$price" },
        },
      },
      {
        $sort: {
          ticketsSold: -1,
          totalSales: -1,
        },
      },
      {
        $limit: 1,
      },
      {
        $lookup: {
          from: "events", 
          localField: "_id",        
          foreignField: "_id",
          as: "event",
        },
      },
      {
        $unwind: {
          path: "$event",
          preserveNullAndEmptyArrays: true, 
        },
      },
      {
        $project: {
          _id: 0,
          eventName: "$event.name",
          ticketsSold: 1,
          totalSales: 1,
        },
      },
    ]);

    const topEvent = result[0] || null;

    res.status(200).json({
      success: true,
      data: topEvent,
    });
  } catch (error) {
    console.error("Error fetching top trending event:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


//get all events for filtering in CSV exports
exports.getAllEvents = async (req, res) => {
  try {
    const events = await Event.find({}, { _id: 1, name: 1, date: 1, address: 1 })
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: events
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
  

// ============= CSV REPORT CONTROLLERS =============

// Helper function to convert JSON to CSV
const convertToCSV = (data, fields) => {
  const header = fields.join(',');
  const rows = data.map(item => 
    fields.map(field => {
      let value = field.split('.').reduce((obj, key) => obj?.[key], item);
      // Handle null/undefined values
      if (value === null || value === undefined) value = '';
      // Escape commas and quotes in CSV
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        value = `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(',')
  );
  return [header, ...rows].join('\n');
};

// 1. Events Performance Report CSV
exports.getEventsReportCSV = async (req, res) => {
  try {   
    let matchFilter = {}; 
    const eventsReport = await Event.aggregate([
      { $match: matchFilter },

      // Bookings lookup
      {
        $lookup: {
          from: "bookings",
          let: { eventId: "$_id" },
          pipeline: [
            {
              $match: { 
                $expr: { $eq: ["$eventId", "$$eventId"] },
                status: "completed"
              }
            },
          ],
          as: "bookings"
        }
      },

      // Transactions lookup
      {
        $lookup: {
          from: "transactions",
          let: { eventId: "$_id" },
          pipeline: [
            {
              $lookup: {
                from: "bookings",
                localField: "bookingId",
                foreignField: "_id",
                as: "booking"
              }
            },
            { $unwind: "$booking" },
            {
              $match: { 
                $expr: { $eq: ["$booking.eventId", "$$eventId"] },
                status: "succeeded"
              }
            },
          ],
          as: "transactions"
        }
      },

      // Venue lookup
      {
        $lookup: {
          from: "venues",
          localField: "venueId",
          foreignField: "_id",
          as: "venue"
        }
      },

      // Category lookup (NEW)
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryDetails"
        }
      },

      // Calculated fields
      {
        $addFields: {
          totalTicketsSold: {
            $sum: {
              $map: {
                input: "$bookings",
                as: "booking",
                in: { $size: "$$booking.selectedSeats" }
              }
            }
          },
          totalSales: { $sum: "$transactions.paidAmount" },
          venueName: { $arrayElemAt: ["$venue.name", 0] },
          categoryNames: {
            $map: {
              input: "$categoryDetails",
              as: "cat",
              in: "$$cat.name"
            }
          }
        }
      },

      // Avg ticket price
      {
        $addFields: {
          avgTicketPrice: {
            $cond: [
              { $eq: ["$totalTicketsSold", 0] },
              0,
              { $divide: ["$totalSales", "$totalTicketsSold"] }
            ]
          }
        }
      },

      // Final projection
      {
        $project: {
          eventName: "$name",
          eventDate: "$date",
          categoryNames: 1,
          venueName: 1,
          city: "$city",
          state: "$state",
          totalTicketsSold: 1,
          totalSales: { $round: ["$totalSales", 2] },
          avgTicketPrice: { $round: ["$avgTicketPrice", 2] },
          isFeatured: 1,
          isHero: 1,
          createdAt: 1
        }
      },
      { $sort: { totalSales: -1 } }
    ]);

    // CSV fields
    const fields = [
      'eventName', 'eventDate', 'categoryNames', 'venueName', 'city', 'state',
      'totalTicketsSold', 'totalSales', 'avgTicketPrice', 'isFeatured', 'isHero', 'createdAt'
    ];

    const csv = convertToCSV(eventsReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="events-report-${new Date().toISOString().split('T')[0]}.csv"`
    );
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating events report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// 2. User Demographics Report CSV
exports.getUserDemographicsReportCSV = async (req, res) => {
  try {
    
    let matchFilter = {};

    const userReport = await User.aggregate([
      { $match: matchFilter },
      {
        $lookup: {
          from: "bookings",
          let: { userId: "$_id" },
          pipeline: [
            { $match: { 
              $expr: { $eq: ["$userId", "$$userId"] },
              status: "completed"
            }},
          ],
          as: "bookings"
        }
      },
      {
        $lookup: {
          from: "transactions",
          localField: "_id",
          foreignField: "userId",
          pipeline: [
            { $match: { status: "succeeded" } }
          ],
          as: "transactions"
        }
      },
      {
        $addFields: {
          totalBookings: { $size: "$bookings" },
          totalSpend: {
            $sum: {
              $map: {
                input: "$transactions",
                as: "txn",
                in: { $ifNull: ["$$txn.paidAmount", 0] }
              }
            }
          },
          totalTicketsPurchased: {
            $sum: {
              $map: {
                input: "$bookings",
                as: "booking",
                in: { $size: "$$booking.selectedSeats" }
              }
            }
          }
        }
      },
      {
        $addFields: {
          avgTicketPrice: {
            $cond: [
              { $eq: ["$totalTicketsPurchased", 0] },
              0,
              { $divide: ["$totalSpend", "$totalTicketsPurchased"] }
            ]
          },
          avgOrderValue: {
            $cond: [
              { $eq: ["$totalBookings", 0] },
              0,
              { $divide: ["$totalSpend", "$totalBookings"] }
            ]
          }
        }
      },
      {
        $project: {
          userEmail: "$email",
          firstName: 1,
          lastName: 1,
          role: 1,
          status: 1,
          totalBookings: 1,
          totalTicketsPurchased: 1,
          totalSpend: { $round: ["$totalSpend", 2] },
          avgTicketPrice: { $round: ["$avgTicketPrice", 2] },
          avgOrderValue: { $round: ["$avgOrderValue", 2] },
          registrationDate: "$createdAt",
          lastActivity: "$updatedAt"
        }
      },
      { $sort: { totalSpend: -1 } }
    ]);

    const fields = [
      'userEmail', 'firstName', 'lastName', 'role', 'status',
      'totalBookings', 'totalTicketsPurchased', 'totalSpend', 
      'avgTicketPrice', 'avgOrderValue', 'registrationDate', 'lastActivity'
    ];

    const csv = convertToCSV(userReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="user-demographics-report-${new Date().toISOString().split('T')[0]}.csv"`);
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating user demographics report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// 3. Transactions Report CSV
exports.getTransactionsReportCSV = async (req, res) => {
  try {

    let matchFilter = {};

    const transactionsReport = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $lookup: {
          from: "bookings",
          localField: "bookingId",
          foreignField: "_id",
          as: "booking"
        }
      },
      { $unwind: "$booking" },
      {
        $lookup: {
          from: "events",
          localField: "booking.eventId",
          foreignField: "_id",
          as: "event"
        }
      },
      { $unwind: "$event" },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $lookup: {
          from: "discountcodes",
          localField: "booking.discountId",
          foreignField: "_id",
          as: "discount"
        }
      },
      {
        $project: {
          transactionId: "$_id",
          userEmail: "$customerEmail",
          userName: { $concat: ["$user.firstName", " ", "$user.lastName"] },
          eventName: "$event.name",
          eventDate: "$event.date",
          paymentMethod: 1,
          status: 1,
          originalAmount: { $round: [{ $ifNull: ["$originalAmount", 0] }, 2] },
          discountedAmount: { $round: [{ $ifNull: ["$discountedAmount", 0] }, 2] },
          totalFees: { $round: [{ $ifNull: ["$totalFees", 0] }, 2] },
          walletDeduction: { $round: [{ $ifNull: ["$walletDeduction", 0] }, 2] },
          paidAmount: { $round: [{ $ifNull: ["$paidAmount", 0] }, 2] },
          discountCode: { $arrayElemAt: ["$discount.code", 0] },
          currency: 1,
          stripePaymentIntentId: 1,
          receiptUrl: 1,
          transactionDate: "$createdAt"
        }
      },
      { $sort: { createdAt: -1 } }
    ]);

    const fields = [
      'transactionId', 'userEmail', 'userName', 'eventName', 'eventDate',
      'paymentMethod', 'status', 'originalAmount', 'discountedAmount',
      'totalFees', 'walletDeduction', 'paidAmount', 'discountCode',
      'currency', 'stripePaymentIntentId', 'receiptUrl', 'transactionDate'
    ];

    const csv = convertToCSV(transactionsReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="transactions-report-${new Date().toISOString().split('T')[0]}.csv"`
    );
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating transactions report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


// 4. Venues Performance Report CSV
exports.getVenuesReportCSV = async (req, res) => {
  try {
    let matchFilter = {};

    const venuesReport = await Venue.aggregate([
      { $match: matchFilter },
      {
        $lookup: {
          from: "events",
          localField: "_id",
          foreignField: "venueId",
          as: "events"
        }
      },
      {
        $lookup: {
          from: "bookings",
          let: { venueId: "$_id" },
          pipeline: [
            {
              $lookup: {
                from: "events",
                localField: "eventId",
                foreignField: "_id",
                as: "event"
              }
            },
            { $unwind: "$event" },
            { $match: { 
              $expr: { $eq: ["$event.venueId", "$$venueId"] },
              status: "completed"
            }},
          ],
          as: "bookings"
        }
      },
      {
        $lookup: {
          from: "transactions",
          let: { venueId: "$_id" },
          pipeline: [
            {
              $lookup: {
                from: "bookings",
                localField: "bookingId",
                foreignField: "_id",
                as: "booking"
              }
            },
            { $unwind: "$booking" },
            {
              $lookup: {
                from: "events",
                localField: "booking.eventId",
                foreignField: "_id",
                as: "event"
              }
            },
            { $unwind: "$event" },
            { $match: { 
              $expr: { $eq: ["$event.venueId", "$$venueId"] },
              status: "succeeded"
            }},
          ],
          as: "transactions"
        }
      },
      {
        $addFields: {
          totalEvents: { $size: "$events" },
          totalTicketsSold: {
            $sum: {
              $map: {
                input: "$bookings",
                as: "booking",
                in: { $size: "$$booking.selectedSeats" }
              }
            }
          },
          totalRevenue: { $sum: "$transactions.paidAmount" },
          totalBookings: { $size: "$bookings" }
        }
      },
      {
        $addFields: {
          avgRevenuePerEvent: {
            $cond: [
              { $eq: ["$totalEvents", 0] },
              0,
              { $divide: ["$totalRevenue", "$totalEvents"] }
            ]
          },
          avgTicketsPerEvent: {
            $cond: [
              { $eq: ["$totalEvents", 0] },
              0,
              { $divide: ["$totalTicketsSold", "$totalEvents"] }
            ]
          }
        }
      },
      {
        $project: {
          venueName: "$name",
          address: 1,
          city: 1,
          state: 1,
          zipcode: 1,
          phone: 1,
          website: 1,
          totalEvents: 1,
          totalBookings: 1,
          totalTicketsSold: 1,
          totalRevenue: { $round: ["$totalRevenue", 2] },
          avgRevenuePerEvent: { $round: ["$avgRevenuePerEvent", 2] },
          avgTicketsPerEvent: { $round: ["$avgTicketsPerEvent", 1] },
          createdAt: 1
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    const fields = [
      'venueName', 'address', 'city', 'state', 'zipcode', 'phone', 'website',
      'totalEvents', 'totalBookings', 'totalTicketsSold', 'totalRevenue',
      'avgRevenuePerEvent', 'avgTicketsPerEvent', 'createdAt'
    ];

    const csv = convertToCSV(venuesReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="venues-report-${new Date().toISOString().split('T')[0]}.csv"`);
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating venues report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// 5. Discount Codes Report CSV
exports.getDiscountCodesReportCSV = async (req, res) => {
  try {

    let matchFilter = {};

    const discountReport = await DiscountCode.aggregate([
      { $match: matchFilter },
      {
        $lookup: {
          from: "transactions",
          localField: "_id",
          foreignField: "discountId",
          pipeline: [
            { $match: { status: "succeeded" } }
          ],
          as: "transactions"
        }
      },
      {
        $addFields: {
          totalUsage: {
            $sum: {
              $map: {
                input: { $ifNull: ["$usedBy", []] }, // ensure usedBy is at least an empty array
                as: "usage",
                in: { $ifNull: ["$$usage.usageCount", 0] } // default to 0 if null/missing
              }
            }
          }
        }
      },
      {
        $project: {
          discountCode: "$code",
          type: 1,
          value: 1,
          isActive: 1,
          validFrom: 1,
          validUntil: 1,
          usageLimitPerUser: 1,
          totalUsageLimit: 1,
          totalUsage: 1,
        }
      },
      { $sort: { totalUsage: -1 } }
    ]);

    const fields = [
      'discountCode', 'type', 'value', 'isActive', 'validFrom', 'validUntil',
      'usageLimitPerUser', 'totalUsageLimit', 'totalUsage'
    ];

    const csv = convertToCSV(discountReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="discount-codes-report-${new Date().toISOString().split('T')[0]}.csv"`
    );
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating discount codes report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// 6. Refunds Report CSV
exports.getRefundsReportCSV = async (req, res) => {
  try {
    
    let matchFilter = {};
    const refundsReport = await RefundRequest.aggregate([
      { $match: matchFilter },
      {
        $lookup: {
          from: "users",
          localField: "requestedBy",
          foreignField: "_id",
          as: "requester"
        }
      },
      { $unwind: "$requester" },
      {
        $lookup: {
          from: "users",
          localField: "processedBy",
          foreignField: "_id",
          as: "processor"
        }
      },
      {
        $project: {
          refundId: "$_id",
          requesterEmail: "$requester.email",
          requesterName: { $concat: ["$requester.firstName", " ", "$requester.lastName"] },
          eventName: 1,
          eventDate: 1,
          seatName: 1,
          blockName: 1,
          refundMethod: 1,
          refundAmount: { $round: ["$refundAmount", 2] },
          status: 1,
          rejectionReason: 1,
          processorEmail: { $arrayElemAt: ["$processor.email", 0] },
          requestDate: "$createdAt",
          processedAt: 1
        }
      },
      { $sort: { createdAt: -1 } }
    ]);

    const fields = [
      'refundId', 'requesterEmail', 'requesterName', 'eventName', 'eventDate',
      'seatName', 'blockName', 'refundMethod', 'refundAmount', 'status',
      'rejectionReason', 'processorEmail', 'requestDate', 'processedAt'
    ];

    const csv = convertToCSV(refundsReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="refunds-report-${new Date().toISOString().split('T')[0]}.csv"`);
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating refunds report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// 7. Daily Sales Summary Report CSV
exports.getDailySalesReportCSV = async (req, res) => {
  try {  
    let matchFilter = { status: "succeeded" };
    const dailySalesReport = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          totalTransactions: { $sum: 1 },
          totalRevenue: { $sum: { $ifNull: ["$paidAmount", 0] } },
          totalFees: { $sum: { $ifNull: ["$totalFees", 0] } },
          totalDiscounts: { $sum: { $ifNull: ["$discountedAmount", 0] } },
          totalWalletDeductions: { $sum: { $ifNull: ["$walletDeduction", 0] } },
          avgTransactionValue: { $avg: { $ifNull: ["$paidAmount", 0] } }
        }
      },
      {
        $project: {
          date: "$_id",
          totalTransactions: 1,
          totalRevenue: { $round: ["$totalRevenue", 2] },
          totalFees: { $round: ["$totalFees", 2] },
          totalDiscounts: { $round: ["$totalDiscounts", 2] },
          totalWalletDeductions: { $round: ["$totalWalletDeductions", 2] },
          avgTransactionValue: { $round: ["$avgTransactionValue", 2] }
        }
      },
      { $sort: { date: 1 } }
    ]);

    const fields = [
      'date', 'totalTransactions', 'totalRevenue', 'totalFees',
      'totalDiscounts', 'totalWalletDeductions', 'avgTransactionValue'
    ];

    const csv = convertToCSV(dailySalesReport, fields);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="daily-sales-report-${new Date().toISOString().split('T')[0]}.csv"`
    );
    res.status(200).send(csv);

  } catch (error) {
    console.error("Error generating daily sales report CSV:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


