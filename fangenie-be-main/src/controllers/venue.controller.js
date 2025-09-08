const Venue = require("@models/Venue");
const Event = require("@/models/Event");
const config = require("@config");
const { generateSlug } = require("@/utils/url");

exports.addVenue = async (req, res) => {
  try {
    const { name, description, address, images, zipcode, city, state, phone } =
      req.body;

    if (
      !name ||
      !description ||
      !address ||
      !images ||
      !zipcode ||
      !city ||
      !state ||
      !phone
    ) {
      return res.status(400).json({
        status: "error",
        message: "All fields are required",
      });
    }

    const newVenue = new Venue({
      name,
      description,
      address,
      images,
      zipcode,
      city,
      state,
      phone,
    });

    await newVenue.save();
    const website = `${config.FRONTEND_URL}/venue/${generateSlug(
      newVenue.name
    )}/${newVenue.slug}`;
    await Venue.findByIdAndUpdate(newVenue._id, { website });

    res.status(201).json({
      status: "success",
      message: "Venue created successfully",
      data: newVenue,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.deleteVenue = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "VenueId is a required field.",
      });
    }
    //check if the venue has any events
    const events = await Event.find({ venueId: id });
    if (events.length > 0) {
      return res.status(400).json({
        status: "error",
        message: "Venue has events, cannot delete.",
      });
    }
    const venue = await Venue.findByIdAndDelete(id);
    if (!venue) {
      return res.status(400).json({
        status: "error",
        message: "No venue with the given ID found.",
      });
    }
    res.status(201).json({
      status: "success",
      message: "Venue deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.updateVenue = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      address,
      images,
      seatmaps,
      city,
      state,
      phone,
      zipcode,
    } = req.body;

    const venue = await Venue.findByIdAndUpdate(
      id,
      {
        name,
        description,
        address,
        images,
        zipcode,
        seatmaps,
        city,
        state,
        phone,
      },
      { new: true }
    );

    if (!venue) {
      return res
        .status(404)
        .json({ status: "error", message: "Venue not found" });
    }

    res
      .status(200)
      .json({ status: "success", message: "Venue updated", data: venue });
  } catch (err) {
    console.log(err);
    res.status(500).json({ status: "error", message: err.message });
  }
};

exports.getVenueById = async (req, res) => {
  try {
    const { id } = req.params;
    const venue = await Venue.findById(id).lean();
    if (!venue)
      return res
        .status(404)
        .json({ status: "error", message: "Venue not found" });

    res.status(200).json({
      status: "success",
      data: venue,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getVenueBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const venue = await Venue.findOne({ slug }).lean();
    if (!venue)
      return res
        .status(404)
        .json({ status: "error", message: "Venue not found" });

    res.status(200).json({
      status: "success",
      data: venue,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

exports.getAllVenues = async (req, res) => {
  try {
    const { search, location, page = 1, limit = 12 } = req.query.params;

    // Build the query object
    const query = {};

    // Add search condition if search parameter exists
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
    // Add location condition if location parameter exists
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

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalVenues = await Venue.countDocuments(query);

    // Get venues with pagination
    const venues = await Venue.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .select("name address zipcode seatmaps slug images city state phone")
      .lean();

    res.status(200).json({
      status: "success",
      venues,
      totalPages: Math.ceil(totalVenues / limit),
      currentPage: parseInt(page),
      totalVenues,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error", message: err.message });
  }
};

exports.getVenueEvents = async (req, res) => {
  try {
    const { id } = req.params;
    const events = await Event.find({
      venueId: id,
      date: { $gte: new Date() },
    }).populate("venueId");
    res.status(200).json({
      status: "success",
      events,
      total: events.length,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};
