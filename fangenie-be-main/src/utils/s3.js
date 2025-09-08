const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const fs = require("fs");

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

async function uploadFileToS3(localFilePath, s3Key, mimetype) {
  const fileStream = fs.createReadStream(localFilePath);

  const uploadParams = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Key: s3Key,
    Body: fileStream,
    ContentType: mimetype,
  };

  await s3.send(new PutObjectCommand(uploadParams));
  // Construct the public URL
  return `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${s3Key}`;
}

const deleteFileFromS3 = async (fileUrl) => {
  try {
    if (!fileUrl) {
      return { success: false, error: "No file URL provided" };
    }

    const bucketName = process.env.AWS_S3_BUCKET_NAME;
    let key;
    if (fileUrl.includes(`${bucketName}/`)) {
      key = fileUrl.split(`${bucketName}/`)[1];
    } else if (fileUrl.includes(`${bucketName}.s3.`)) {
      // Handle full S3 URL format
      const urlParts = fileUrl.split(`${bucketName}.s3.`);
      if (urlParts.length > 1) {
        const pathPart = urlParts[1].split(".amazonaws.com/");
        if (pathPart.length > 1) {
          key = pathPart[1];
        }
      }
    } else {
      key = fileUrl;
    }
    if (!key) {
      return { success: false, error: "Invalid S3 URL format" };
    }

    const deleteParams = {
      Bucket: bucketName,
      Key: key,
    };

    const command = new DeleteObjectCommand(deleteParams);
    await s3.send(command);

    return { success: true };
  } catch (error) {
    console.error("Error deleting file from S3:", error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  uploadFileToS3,
  deleteFileFromS3,
};
