const Booking = require("@/models/Booking");
const Cart = require("../models/Cart");
const Event = require("../models/Event");
const User = require("../models/User");
const Venue = require("../models/Venue");
const Category = require("../models/Category");
const redisService = require("../services/redis.service");
const Favourite = require("../models/Favourite");
const {
  scheduleEventOnSaleNotification,
  cancelEventOnSaleNotification,
} = require("../services/eventOnSaleScheduler.js");

exports.addEvent = async (req, res) => {
  try {
    const {
      name,
      phone,
      date,
      onSaleDate,
      address,
      city,
      state,
      zipcode,
      description,
      galleryImages,
      artists,
      category,
      venueId,
      isFeatured,
      fees,
      taxes,
      video,
      commissionRate,
    } = req.body;

    if (
      !name ||
      !phone ||
      !date ||
      !address ||
      !city ||
      !state ||
      !zipcode ||
      !description ||
      !galleryImages ||
      !category
    ) {
      return res.status(400).json({
        status: "error",
        message: "All fields are required.",
      });
    }
    // if there is no hero event, set the new event as hero
    const heroEvent = await Event.findOne({
      isHero: true,
      date: { $gte: new Date() },
      isDeleted: false,
    });
    const isHero = heroEvent ? false : true;

    //get seatmaps from venueId
    const venue = await Venue.findById(venueId);
    const seatmaps = venue.seatmaps;

    const newEvent = new Event({
      name,
      phone,
      date,
      onSaleDate,
      address,
      city,
      state,
      zipcode,
      description,
      galleryImages,
      video,
      artists,
      seatmaps,
      category,
      venueId,
      isFeatured,
      isHero,
      fees,
      taxes,
      commissionRate,
    });

    await newEvent.save();
    // const venue = await Venue.findById(venueId);
    // const website = `${config.FRONTEND_URL}/${venue.name
    //   .toLowerCase()
    //   .replace(/ /g, "-")}/${name.toLowerCase().replace(/ /g, "-")}/${
    //   newEvent._id
    // }`;
    // await Event.findByIdAndUpdate(newEvent._id, { website });

    res.status(201).json({
      status: "success",
      message: "Event created successfully",
      event: newEvent,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "EventId is a required field.",
      });
    }

    //if this event is hero , pass isHero to other one event

    const event = await Event.findById(id);
    if (event.isHero) {
      return res.status(400).json({
        status: "error",
        message: "Event is hero. Cannot delete.",
      });
    }
    //check if event has bookings
    const bookings = await Booking.find({ eventId: id });
    if (bookings.length > 0) {
      return res.status(400).json({
        status: "error",
        message: "Event has bookings. Cannot delete.",
      });
    }
    //hard delete the event
    const deletedEvent = await Event.findByIdAndDelete(id);
    if (!deletedEvent) {
      return res.status(400).json({
        status: "error",
        message: "No Event with the given ID found.",
      });
    }
    //  Delete associated bookings
    // await Booking.deleteMany({ eventId: id });

    res.status(201).json({
      status: "success",
      message: "Event deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      phone,
      date,
      onSaleDate,
      address,
      city,
      state,
      zipcode,
      description,
      galleryImages,
      video,
      artists,
      schedule,
      category,
      venueId,
      selectedSeatMap,
      isFeatured,
      fees,
      taxes,
      commissionRate,
    } = req.body;

    if (
      !name ||
      !phone ||
      !date ||
      !address ||
      !city ||
      !state ||
      !zipcode ||
      !description ||
      !galleryImages ||
      !category
    ) {
      return res.status(400).json({
        status: "error",
        message: "All fields are required.",
      });
    }

    //get seatmaps from venueId
    const venue = await Venue.findById(venueId);
    const seatmaps = venue.seatmaps;

    const event = await Event.findByIdAndUpdate(
      id,
      {
        name,
        phone,
        date,
        onSaleDate,
        address,
        city,
        state,
        zipcode,
        description,
        galleryImages,
        video,
        schedule,
        seatmaps,
        artists,
        category,
        venueId,
        selectedSeatMap,
        isFeatured,
        fees,
        taxes,
        commissionRate,
      },
      { new: true }
    );

    if (!event) {
      return res
        .status(404)
        .json({ status: "error", message: "Event not found" });
    }

    res
      .status(200)
      .json({ status: "success", message: "Event updated", data: event });
  } catch (err) {
    console.log(err);
    res.status(500).json({ status: "error", message: err.message });
  }
};

exports.getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id)
      .lean()
      .populate("venueId")
      .populate("category")
      .lean();
    if (!event)
      return res
        .status(404)
        .json({ status: "error", message: "Event not found" });

    //check if event is past date
    // if (event.date < new Date()) {
    //   return res.status(400).json({
    //     status: "error",
    //     message: "Event is in the past",
    //   });
    // }

    res.status(200).json({
      status: "success",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getEventBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const event = await Event.findOne({ slug })
      .lean()
      .populate("venueId")
      .populate("category")
      .lean();

    if (!event)
      return res
        .status(404)
        .json({ status: "error", message: "Event not found" });

    //check if event is past date
    if (event.date < new Date()) {
      return res.status(400).json({
        status: "past",
        message: "Event is in the past",
      });
    }

    res.status(200).json({
      status: "success",
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getAffiliateEvents = async (req, res) => {
  try {
    let query = {
      date: { $gte: new Date() }, 
      isDeleted: false,
      commissionRate: { $gt: 0 },
    };
    const events = await Event.find(query);
    if(!events) {
      return res.status(404).json({
        status: "error",
        message: "No affiliate events found",
      });
    }
    res.status(200).json({
      status: "success",
      events
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// filtered out past and isDeleted:false
exports.getAllEvents = async (req, res) => {
  try {
    const {
      search,
      location,
      category,
      page = 1,
      limit = 12,
      featured = false,
      venueId,
    } = req.query.params;

    const skip = (page - 1) * limit;

    // Build query
    let query = {
      date: { $gte: new Date() }, // Filter out past events
      isDeleted: false,
    };

    // Search in name, description with flexible pattern matching
    if (search) {
      // Create flexible pattern: split characters and join with .* for partial matching
      const characters = search.split("").filter((char) => char.trim() !== "");
      const flexiblePattern =
        characters.length > 0 ? characters.join(".*") : search;

      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { name: { $regex: flexiblePattern, $options: "i" } },
        { description: { $regex: flexiblePattern, $options: "i" } },
      ];

      // Remove duplicates
      query.$or = query.$or.filter(
        (condition, index, self) =>
          index ===
          self.findIndex(
            (c) =>
              Object.keys(c)[0] === Object.keys(condition)[0] &&
              c[Object.keys(c)[0]].$regex ===
                condition[Object.keys(condition)[0]].$regex
          )
      );
    }

    // Filter by location (city or state or address) with flexible pattern matching
    if (location) {
      const locationCharacters = location
        .split("")
        .filter((char) => char.trim() !== "");
      const locationPattern =
        locationCharacters.length > 0
          ? locationCharacters.join(".*")
          : location;

      const locationConditions = [
        { city: { $regex: location, $options: "i" } },
        { state: { $regex: location, $options: "i" } },
        { address: { $regex: location, $options: "i" } },
        { city: { $regex: locationPattern, $options: "i" } },
        { state: { $regex: locationPattern, $options: "i" } },
        { address: { $regex: locationPattern, $options: "i" } },
      ];

      // If search conditions already exist, combine them
      if (query.$or) {
        query.$or = [...query.$or, ...locationConditions];
      } else {
        query.$or = locationConditions;
      }
    }

    // Filter by category
    if (category && category !== "all") {
      // Find category by slug first
      const categoryDoc = await Category.findOne({ slug: category });
      if (categoryDoc) {
        query.category = categoryDoc._id;
      }
    }

    // Filter by isFeatured
    if (featured === "true") {
      query.isFeatured = featured;
    }

    // Filter by venueId
    if (venueId) {
      query.venueId = venueId;
    }

    // Get total count for pagination
    const total = await Event.countDocuments(query);

    // Get events with pagination
    const events = await Event.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .select(
        "name slug description galleryImages date city state selectedSeatMap"
      )
      .sort({ date: 1 })
      .populate("venueId", "name");

    res.status(200).json({
      status: "success",
      events,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error fetching events",
      error: error.message,
    });
  }
};

// filtered out isDeleted:false
exports.getAllEventsForAdmin = async (req, res) => {
  try {
    const {
      search,
      location,
      category,
      page = 1,
      limit = 1,
      featured = false,
      past = false,
    } = req.query.params;

    const skip = (page - 1) * limit;

    // Build query (filter out deleted events)
    let query = {
      isDeleted: false,
    };

    // Search in name and description
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by location (city or state)
    if (location) {
      query.$or = [
        { city: { $regex: location, $options: "i" } },
        { state: { $regex: location, $options: "i" } },
      ];
    }

    // Filter by category
    if (category && category !== "all") {
      // Find category by slug first
      const categoryDoc = await Category.findOne({ slug: category });
      if (categoryDoc) {
        query.category = categoryDoc._id;
      }
    }

    // Filter by isFeatured
    if (featured === "true") {
      query.isFeatured = featured;
    }

    // Filter by past
    if (past === "true") {
      query.date = { $lte: new Date() };
    } else {
      query.date = { $gte: new Date() };
    }

    // Filter by past
    // Get total count for pagination
    const total = await Event.countDocuments(query);

    // Get events with pagination
    const events = await Event.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .select(
        "name description slug galleryImages date city state selectedSeatMap isHero commissionRate"
      )
      .sort({ date: 1 })
      .populate("venueId")
      .select("name");

    res.status(200).json({
      status: "success",
      events,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error fetching events",
      error: error.message,
    });
  }
};

//filtered out past and isDeleted:false
exports.updateHeroStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isHero } = req.body;

    // If setting as hero, first unset any existing hero events
    if (isHero) {
      await Event.updateMany({ _id: { $ne: id } }, { $set: { isHero: false } });
    } else {
      // If unsetting as hero, we need to set another event as hero
      // First, unset the current event
      await Event.findByIdAndUpdate(id, { $set: { isHero: false } });

      // Find another event to set as hero excluding the current one , it should be upcoming and not deleted
      const otherEvents = await Event.find({
        _id: { $ne: id },
        date: { $gte: new Date() },
        isDeleted: false,
      });

      if (otherEvents.length > 0) {
        // Set the first available event as hero
        await Event.findByIdAndUpdate(otherEvents[0]._id, {
          $set: { isHero: true },
        });
      } else {
        return res.status(400).json({
          status: "error",
          message: "No other events available to set as hero",
        });
      }
    }

    // Update the specified event's hero status
    const event = await Event.findByIdAndUpdate(
      id,
      { $set: { isHero } },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({
        status: "error",
        message: "Event not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: `Event ${
        isHero ? "marked as hero" : "unmarked as hero"
      } successfully`,
      data: event,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getFeaturedEvents = async (req, res) => {
  try {
    //should be upcoming events
    let query = {
      isDeleted: false,
      isFeatured: true,
      date: { $gte: new Date() },
    };
    const events = await Event.find(query)
      .select("name slug galleryImages")
      .populate("venueId", "name")
      .sort({ date: 1 });

    res.status(200).json({
      status: "success",
      events,
      total: events.length,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error fetching featured events",
      error: error.message,
    });
  }
};

exports.getHeroEvent = async (req, res) => {
  try {
    const heroEvent = await Event.findOne({
      isHero: true,
      isDeleted: false,
      date: { $gte: new Date() },
    })
      .populate("venueId", "name")
      .select("name description date slug galleryImages address city state");

    if (!heroEvent) {
      return res.status(404).json({
        status: "error",
        message: "No hero event found",
      });
    }
    res.status(200).json({
      status: "success",
      event: heroEvent,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// exports.checkAndLockSeats = async (req, res) => {
//   const { eventId } = req.params;
//   const { seatIds } = req.body;

//   try {
//     const event = await Event.findById(eventId);
//     if (!event) {
//       return res.status(404).json({
//         success: false,
//         message: "Event not found",
//       });
//     }

//     // Check if all seats are active
//     const allSeatsActive = seatIds.every((seatId) => {
//       const seat = event.selectedSeatMap.json.blocks
//         .flatMap((block) => block.seats)
//         .find((s) => s.id === seatId);
//       return seat && seat.status === "active";
//     });

//     if (!allSeatsActive) {
//       return res.json({
//         success: false,
//         message: "Some seats are no longer available",
//       });
//     }

//     // Update seat status to locked and store user ID
//     event.selectedSeatMap.json.blocks.forEach((block) => {
//       block.seats.forEach((seat) => {
//         if (seatIds.includes(seat.id)) {
//           //if block is hidden , then increment the utilizedSeats
//           if (block.isHidden) {
//             block.utilizedSeats++;
//           }
//           seat.status = "locked";
//         }
//       });
//     });

//     // Mark the selectedSeatMap as modified
//     event.markModified("selectedSeatMap");
//     event.markModified("selectedSeatMap.json");
//     event.markModified("selectedSeatMap.json.blocks");

//     const updatedEvent = await event.save();

//     // Get complete seat objects with block information
//     const selectedSeatsWithBlockInfo =
//       updatedEvent.selectedSeatMap.json.blocks.flatMap((block) =>
//         block.seats
//           .filter((seat) => seatIds.includes(seat.id))
//           .map((seat) => ({
//             ...seat,
//             blockName: block.name,
//             blockPrice: block.price,
//             blockColor: block.color,
//             blockType: block.type,
//           }))
//       );
//     //create booking
//     const booking = new Booking({
//       ...(req.user?.id && { userId: req.user.id }),
//       eventId: eventId,
//       selectedSeats: selectedSeatsWithBlockInfo,
//       price: updatedEvent.selectedSeatMap.json.blocks.reduce((total, block) => {
//         const selectedSeatsInBlock = block.seats.filter((seat) =>
//           seatIds.includes(seat.id)
//         ).length;
//         return total + selectedSeatsInBlock * block.price;
//       }, 0),
//       status: "pending",
//     });

//     const savedBooking = await booking.save();

//     // Store booking expiry in Redis instead of scheduled job
//     const bookingData = {
//       bookingId: savedBooking._id,
//       eventId: savedBooking.eventId,
//       userId: savedBooking.userId,
//       selectedSeats: savedBooking.selectedSeats,
//       price: savedBooking.price,
//       status: savedBooking.status,
//       stripeSessionId: savedBooking.stripeSessionId,
//       discountId: savedBooking.discountId,
//       createdAt: savedBooking.createdAt,
//     };

//     await redisService.setBookingExpiry(savedBooking._id, bookingData, 15);

//     const bookingData1 = {
//       ...savedBooking.toObject(),
//       eventName: event.name,
//       addedAt: Date.now(),
//       expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes from now
//     };

//     return res.json({
//       success: true,
//       message: "Seats locked successfully",
//       bookingId: savedBooking._id,
//       booking: bookingData1,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message: "Error processing seats",
//       error: error.message,
//     });
//   }
// };

exports.checkAndLockSeats = async (req, res) => {
  const { eventId } = req.params;
  const { seatIds, userTime } = req.body;

  try {
    // Separate regular seats from general admission requests
    const regularSeatIds = [];
    const generalAdmissionRequests = [];

    seatIds.forEach((seatId) => {
      if (seatId.startsWith("ga_")) {
        // Parse general admission request: ga_{areaId}_{count}
        const parts = seatId.split("_");
        if (parts.length === 3) {
          const areaId = parts[1];
          const count = parseInt(parts[2]);
          generalAdmissionRequests.push({ areaId, count });
        }
      } else {
        regularSeatIds.push(seatId);
      }
    });

    // Get the event first to validate and process all requests
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Validate general admission requests first
    for (const request of generalAdmissionRequests) {
      const { areaId, count } = request;

      // Find the block (hidden block has same ID as shape)
      const block = event.selectedSeatMap.json.blocks.find(
        (block) => block.id === areaId
      );

      if (!block) {
        return res.json({
          success: false,
          message: `General admission area not found`,
        });
      }

      // Check if enough seats are available
      const totalSeats = block.seats.length;
      const utilizedSeats = block.utilizedSeats || 0;
      const availableSeats = totalSeats - utilizedSeats;

      if (availableSeats < count) {
        return res.json({
          success: false,
          message: `Not enough seats available in general admission area`,
        });
      }

      // Find available seats in the block
      const availableSeatsInBlock = block.seats.filter(
        (seat) => seat.status === "active"
      );

      if (availableSeatsInBlock.length < count) {
        return res.json({
          success: false,
          message: `Not enough active seats available in general admission area`,
        });
      }
    }

    // Prepare all seat IDs for the atomic update (regular seats + general admission seats)
    const allSeatIds = [...regularSeatIds];
    const generalAdmissionSeatIds = [];

    // Get the actual seat IDs for general admission requests
    for (const request of generalAdmissionRequests) {
      const { areaId, count } = request;
      const block = event.selectedSeatMap.json.blocks.find(
        (block) => block.id === areaId
      );

      const availableSeatsInBlock = block.seats.filter(
        (seat) => seat.status === "active"
      );

      const selectedSeats = availableSeatsInBlock.slice(0, count);
      const selectedSeatIds = selectedSeats.map((seat) => seat.id);

      generalAdmissionSeatIds.push(...selectedSeatIds);
      allSeatIds.push(...selectedSeatIds);
    }

    // Perform atomic update for all seats (regular + general admission)
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        // all requested seats must exist AND be active
        "selectedSeatMap.json.blocks.seats": {
          $all: allSeatIds.map((seatId) => ({
            $elemMatch: { id: seatId, status: "active" },
          })),
        },
      },
      {
        $set: {
          "selectedSeatMap.json.blocks.$[block].seats.$[seat].status": "locked",
          "selectedSeatMap.json.blocks.$[block].seats.$[seat].lockedBy":
            req.user?.id || null,
        },
        // Increment utilizedSeats for hidden blocks that have general admission seats
        $inc: {
          "selectedSeatMap.json.blocks.$[gaBlock].utilizedSeats":
            generalAdmissionRequests.reduce((acc, req) => {
              return acc + req.count;
            }, 0),
        },
      },
      {
        arrayFilters: [
          { "block.seats.id": { $in: allSeatIds } },
          { "seat.id": { $in: allSeatIds }, "seat.status": "active" },
          {
            "gaBlock.id": {
              $in: generalAdmissionRequests.map((req) => req.areaId),
            },
          },
        ],
        new: true,
      }
    );

    if (!updatedEvent) {
      return res.json({
        success: false,
        message: "Some seats are no longer available",
      });
    }

    // Build seat details with block info for all seats
    const selectedSeatsWithBlockInfo =
      updatedEvent.selectedSeatMap.json.blocks.flatMap((block) =>
        block.seats
          .filter((seat) => allSeatIds.includes(seat.id))
          .map((seat) => ({
            ...seat,
            blockName: block.name,
            blockPrice: block.price,
            blockColor: block.color,
            blockType: block.type,
          }))
      );

    // Create booking document - this will be handled in the cart logic below
    const selectedSeatsPrice = selectedSeatsWithBlockInfo.reduce((total, seat) => {
      return total + seat.blockPrice;
    }, 0);

    // Handle cart creation/update
    const { cartId } = req.body;
    let cart;
    let savedBooking;

    if (cartId) {
      // Check if cart already has a booking for this event
      cart = await Cart.findById(cartId).populate('bookings');
      
      if (cart) {
        const existingBooking = cart.bookings.find(booking => 
          booking.eventId && booking.eventId.toString() === eventId
        );

        if (existingBooking) {
          console.log(`Updating existing booking ${existingBooking._id} with new seats for event ${eventId}`);
          // Update existing booking with new seats
          const updatedBooking = await Booking.findByIdAndUpdate(
            existingBooking._id,
            {
              $push: { selectedSeats: { $each: selectedSeatsWithBlockInfo } },
              $inc: { price: selectedSeatsPrice },
            },
            { new: true }
          );
          
          // Update cart total price
          cart = await Cart.findByIdAndUpdate(
            cartId,
            {
              $inc: { totalPrice: selectedSeatsPrice },
            },
            { new: true }
          );
          
          savedBooking = updatedBooking;
        } else {
          console.log(`Creating new booking for event ${eventId} in existing cart ${cartId}`);
          // Create new booking and add to cart
          const newBooking = new Booking({
            ...(req.user?.id && { userId: req.user.id }),
            eventId,
            userTime,
            selectedSeats: selectedSeatsWithBlockInfo,
            price: selectedSeatsPrice,
            status: "pending",
          });
          
          savedBooking = await newBooking.save();
          
          // Add new booking to cart
          cart = await Cart.findByIdAndUpdate(
            cartId,
            {
              $push: { bookings: savedBooking._id },
              $inc: { totalPrice: savedBooking.price },
            },
            { new: true }
          );
        }
      } else {
        // Cart not found, create new cart and booking
        const newBooking = new Booking({
          ...(req.user?.id && { userId: req.user.id }),
          eventId,
          userTime,
          selectedSeats: selectedSeatsWithBlockInfo,
          price: selectedSeatsPrice,
          status: "pending",
        });
        
        savedBooking = await newBooking.save();
        
        cart = new Cart({
          ...(req.user?.id && { userId: req.user.id }),
          bookings: [savedBooking._id],
          totalPrice: savedBooking.price,
          status: "pending",
        });
        await cart.save();

      }
    } else {
      // Create new cart and booking
      const newBooking = new Booking({
        ...(req.user?.id && { userId: req.user.id }),
        eventId,
        userTime,
        selectedSeats: selectedSeatsWithBlockInfo,
        price: selectedSeatsPrice,
        status: "pending",
      });
      
      savedBooking = await newBooking.save();
      
      cart = new Cart({
        ...(req.user?.id && { userId: req.user.id }),
        bookings: [savedBooking._id],
        totalPrice: savedBooking.price,
        status: "pending",
      });
      await cart.save();
    }

    // Ensure savedBooking and cart are not null
    if (!savedBooking) {
      return res.status(500).json({
        success: false,
        message: "Failed to create or update booking",
      });
    }

    if (!cart) {
      return res.status(500).json({
        success: false,
        message: "Failed to create or update cart",
      });
    }

    // Store booking expiry in Redis (15 min hold)
    const bookingData = {
      bookingId: savedBooking._id,
      eventId: savedBooking.eventId,
      userId: savedBooking.userId,
      selectedSeats: savedBooking.selectedSeats,
      price: savedBooking.price,
      status: savedBooking.status,
      stripeSessionId: savedBooking.stripeSessionId,
      discountId: savedBooking.discountId,
      createdAt: savedBooking.createdAt,
    };

    await redisService.setBookingExpiry(savedBooking._id, bookingData, 15);

    const bookingData1 = {
      ...savedBooking.toObject(),
      eventName: updatedEvent.name,
      addedAt: Date.now(),
      expiresAt: Date.now() + 15 * 60 * 1000,
    };

    return res.json({
      success: true,
      message: "Seats locked successfully",
      bookingId: savedBooking._id,
      slug: savedBooking.slug,
      cartId: cart._id,
      booking: bookingData1,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Error processing seats",
      error: error.message,
    });
  }
};

exports.toggleFavorite = async (req, res) => {
  try {
    const { id: eventId } = req.params;
    const userId = req.user.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        status: "error",
        message: "Event not found",
      });
    }
    const existingFavourite = await Favourite.findOne({ userId, eventId });

    if (existingFavourite) {
      await Favourite.findByIdAndDelete(existingFavourite._id);
      await cancelEventOnSaleNotification(userId, eventId);
      return res.status(200).json({
        status: "success",
        message: "Event removed from favorites",
        isFavorite: false,
      });
    } else {
      const newFavourite = new Favourite({ userId, eventId });
      await newFavourite.save();
      await scheduleEventOnSaleNotification(userId, event);

      return res.status(200).json({
        status: "success",
        message: "Event added to favorites",
        isFavorite: true,
      });
    }
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getFavoriteEvents = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }
    const favourites = await Favourite.find({ userId }).populate({
      path: "eventId",
      populate: {
        path: "venueId",
        select: "name",
      },
    });

    const events = favourites
      .map((fav) => fav.eventId)
      .filter((event) => event && event.date > new Date() && !event.isDeleted);
    res.status(200).json({
      status: "success",
      events,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getFavoriteEventById = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }
    const favourite = await Favourite.findOne({
      userId,
      eventId: req.params.id,
    }).populate({
      path: "eventId",
      populate: {
        path: "venueId",
        select: "name",
      },
    });
    if (!favourite) {
      return res.status(404).json({
        status: "error",
        message: "Event not found in favorites",
      });
    }
    res.status(200).json({
      status: "success",
      event: favourite._id,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getEventRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    // Get user's favorite events from Favourite collection
    const userFavourites = await Favourite.find({ userId: userId }).populate(
      "eventId"
    );

    // Get user's past bookings (completed bookings)
    const pastBookings = await Booking.find({
      userId: userId,
      status: "completed",
    }).populate("eventId");

    // Collect all events the user has interacted with (favorites + past bookings)
    let userEvents = [];

    // Add favorite events
    if (userFavourites && userFavourites.length > 0) {
      const favouriteEvents = userFavourites
        .map((favourite) => favourite.eventId)
        .filter(Boolean);
      userEvents.push(...favouriteEvents);
    }

    // Filter out deleted events
    userEvents = userEvents.filter((event) => !event.isDeleted);

    // Add events from past bookings
    if (pastBookings && pastBookings.length > 0) {
      const bookingEvents = pastBookings
        .map((booking) => booking.eventId)
        .filter(Boolean);
      userEvents.push(...bookingEvents);
    }

    // If user has no interaction history, return featured events
    if (userEvents.length === 0) {
      const featuredEvents = await Event.find({
        isFeatured: true,
        isDeleted: false,
        date: { $gte: new Date() },
      })
        .sort({ date: 1 })
        .populate("venueId", "name");

      return res.status(200).json({
        status: "success",
        message: "No interaction history found. Showing featured events.",
        events: featuredEvents,
        total: featuredEvents.length,
      });
    }

    // Extract recommendation criteria from user's events
    const categories = [
      ...new Set(userEvents.map((event) => event.category).filter(Boolean)),
    ];
    const states = [
      ...new Set(userEvents.map((event) => event.state).filter(Boolean)),
    ];
    const cities = [
      ...new Set(userEvents.map((event) => event.city).filter(Boolean)),
    ];
    const addresses = [
      ...new Set(userEvents.map((event) => event.address).filter(Boolean)),
    ];

    // Extract artist names from all events
    const artistNames = [];
    userEvents.forEach((event) => {
      if (event.artists && event.artists.length > 0) {
        event.artists.forEach((artist) => {
          if (artist.name) {
            artistNames.push(artist.name.toLowerCase());
          }
        });
      }
    });
    const uniqueArtistNames = [...new Set(artistNames)];

    // Build recommendation query
    const recommendationQuery = {
      date: { $gte: new Date() }, // Only upcoming events
      _id: { $nin: userEvents.map((event) => event._id) }, // Exclude events user already interacted with
    };

    // Build OR conditions for different criteria
    const orConditions = [];

    // Category matching
    if (categories.length > 0) {
      orConditions.push({ category: { $in: categories } });
    }

    // Location matching (state, city, address)
    if (states.length > 0) {
      orConditions.push({ state: { $in: states } });
    }
    if (cities.length > 0) {
      orConditions.push({ city: { $in: cities } });
    }
    if (addresses.length > 0) {
      orConditions.push({ address: { $in: addresses } });
    }

    // Artist matching
    if (uniqueArtistNames.length > 0) {
      orConditions.push({
        "artists.name": {
          $in: uniqueArtistNames.map((name) => new RegExp(name, "i")),
        },
      });
    }

    // If we have criteria, add OR conditions to query
    if (orConditions.length > 0) {
      recommendationQuery.$or = orConditions;
    }

    // Get recommended events
    let recommendedEvents = await Event.find(recommendationQuery)
      .sort({ date: 1 })
      .populate("venueId", "name");

    // If not enough recommendations, fill with featured events
    // if (recommendedEvents.length < 10) {
    //   const featuredEvents = await Event.find({
    //     isFeatured: true,
    //     date: { $gte: new Date() },
    //     _id: {
    //       $nin: [...userEvents.map(event => event._id), ...recommendedEvents.map(event => event._id)]
    //     }
    //   })
    //   .sort({ date: 1 })
    //   .populate("venueId");

    //   recommendedEvents = [...recommendedEvents, ...featuredEvents];
    // }

    // If still not enough, fill with any upcoming events
    // if (recommendedEvents.length < 10) {
    //   const upcomingEvents = await Event.find({
    //     date: { $gte: new Date() },
    //     _id: {
    //       $nin: [...userEvents.map(event => event._id), ...recommendedEvents.map(event => event._id)]
    //     }
    //   })
    //   .sort({ date: 1 })
    //   .populate("venueId");

    //   recommendedEvents = [...recommendedEvents, ...upcomingEvents];
    // }

    res.status(200).json({
      status: "success",
      message: "Event recommendations retrieved successfully",
      events: recommendedEvents,
      total: recommendedEvents.length,
      criteria: {
        categories,
        states,
        cities,
        artistNames: uniqueArtistNames,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error fetching event recommendations",
      error: error.message,
    });
  }
};

exports.addCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({
        status: "error",
        message: "Category name is required",
      });
    }
    const category = await Category.create({ name });
    res.status(201).json({
      status: "success",
      category,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.find();
    res.status(200).json({
      status: "success",
      categories,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const category = await Category.findByIdAndUpdate(
      id,
      { name },
      { new: true }
    );
    res.status(200).json({
      status: "success",
      category,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    //check if category is used in any event ( it is array of id)
    const event = await Event.findOne({ category: { $in: [id] } });
    if (event) {
      return res.status(400).json({
        status: "error",
        message: "Category is used in an event. Cannot delete.",
      });
    }
    await Category.findByIdAndDelete(id);
    res.status(200).json({
      status: "success",
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);
    res.status(200).json({
      status: "success",
      category,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};
