const path = require("path");
const fs = require("fs");
const { uploadFileToS3, deleteFileFromS3 } = require("../utils/s3");

/**
 * Upload file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */

// const uploadFile = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({
//         status: "error",
//         message: "No file uploaded",
//       });
//     }
//     console.log(config.baseUrl);
//     // Generate public URL
//     const fileUrl = `${config.baseUrl}/uploads/${req.file.filename}`;

//     res.json({
//       status: "success",
//       data: {
//         url: fileUrl,
//         filename: req.file.filename,
//       },
//     });
//   } catch (error) {
//     res.status(500).json({
//       status: "error",
//       message: error.message,
//     });
//   }
// };

/**
 * Remove file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */

// const removeFile = async (req, res) => {
//   try {
//     const { filename } = req.params;
    
//     if (!filename) {
//       return res.status(400).json({
//         status: "error",
//         message: "Filename is required",
//       });
//     }

//     const filePath = path.join(__dirname, '../../public/uploads', filename);
    
//     // Check if file exists
//     if (!fs.existsSync(filePath)) {
//       return res.status(404).json({
//         status: "error",
//         message: "File not found",
//       });
//     }

//     // Remove file
//     fs.unlinkSync(filePath);

//     res.json({
//       status: "success",
//       message: "File removed successfully",
//       data: {
//         filename: filename,
//       },
//     });
//   } catch (error) {
//     res.status(500).json({
//       status: "error",
//       message: error.message,
//     });
//   }
// };


const uploadFile = async (req, res) => {
	try {
		const file = req.file;
		if (!file) {
			return res.status(400).json({
				status: "error",
				message: "No file uploaded",
			});
		}
		// Generate a unique S3 key (folder/filename)
		const s3Key = `uploads/${Date.now()}-${Math.random().toString(36).substring(2)}${path.extname(file.originalname)}`;

		// Upload to S3
		const s3Url = await uploadFileToS3(file.path, s3Key, file.mimetype);
		console.log(s3Url);

		// Optionally, delete the local file after upload
		fs.unlinkSync(file.path);

		return res.status(200).json({
			status: "success",  
			data: {
				url: s3Url,
			},
		});
	} catch (error) {
		return res.status(500).json({
			status: "error",
			message: error.message,
		});
	}
};

const deleteFile = async (req, res) => {
	try {
		const { fileUrl } = req.params;
		if (!fileUrl) {
			return res.status(400).json({
				status: "error",
				message: "Filename is required",
			});
		}
		const decodedFileUrl = decodeURIComponent(fileUrl);
		const deleteResult = await deleteFileFromS3(decodedFileUrl);
		if (!deleteResult.success) {
			return res.status(400).json({
				status: "error",
				message: "Failed to delete file",
			});
		}
		return res.status(200).json({
			status: "success",
			message: "File deleted successfully",
		});

	} catch (error) {
		return res.status(500).json({
			status: "error",
			message: error.message,
		});
	}
};

module.exports = {
	uploadFile,
	deleteFile,
  };
  