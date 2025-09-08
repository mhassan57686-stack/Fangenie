 const generateSlug = (text) => {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
};
 const generateEventUrl = (venueName, eventName, eventSlug) => {
  const venueSlug = generateSlug(venueName);
  const eventNameSlug = generateSlug(eventName);
  return `/${venueSlug}/${eventNameSlug}/${eventSlug}`;
};
module.exports = { generateEventUrl, generateSlug };