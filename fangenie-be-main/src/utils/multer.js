const multer = require("multer");
const path = require("path");
const fs = require("fs");

const filePath = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(filePath)) {
  fs.mkdirSync(filePath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, filePath);
  },
  filename: function (req, file, cb) {
    cb(
      null,
      file.fieldname +
        "-" +
        Date.now() +
        "-" +
        Math.random() * 100 +
        path.extname(file.originalname)
    );
  },
});

//file extension checking
function checkFileExtension(file, cd) {
  const allowedExts = ["png", "jpeg", "svg", "jpg"];
  const allowedMimes = [
    "image/png",
    "image/jpeg",
    "image/svg+xml",
    "image/jpg",
  ];
  const ext = path.extname(file.originalname).toLowerCase().replace(".", "");
  const extname = allowedExts.includes(ext);
  const mimetype = allowedMimes.includes(file.mimetype);

  if (mimetype && extname) {
    return cd(null, true);
  } else {
    return cd("Error: File type not supported!");
  }
}

// Configure multer
imageUploader = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: function (req, file, cd) {
    checkFileExtension(file, cd);
  },
});

module.exports = imageUploader;
