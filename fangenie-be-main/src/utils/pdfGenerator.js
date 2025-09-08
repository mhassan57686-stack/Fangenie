const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const config = require("@config");
const moment = require("moment-timezone");

class PDFGenerator {
  static async generateTicketPDF(booking, event, transaction = null) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: "A4",
          margin: 50,
          backgroundColor: "#FFFFFF",
          autoFirstPage: true,
          bufferPages: true,
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        // Helper function to add header and event details
        const addHeaderAndEventDetails = () => {
          doc.rect(0, 0, doc.page.width, doc.page.height).fill("#FFFFFF");

          // Header bar - more minimal
          doc.rect(50, 50, doc.page.width - 100, 60).fill("#F8F9FA");

          // Title - smaller and more minimal
          doc
            .fontSize(24)
            .font("Helvetica")
            .fill("#000000")
            .text("FanGenie", 50, 65, {
              align: "center",
              width: doc.page.width - 100,
            });

          // Event detail box
          doc.rect(50, 130, doc.page.width - 100, 150).fill("#F8F9FA");

          doc
            .fontSize(24)
            .font("Helvetica")
            .fill("#000000")
            .text(event.name, 50, 150, {
              align: "center",
              width: doc.page.width - 100,
            });

          doc
            .fontSize(14)
            .font("Helvetica")
            .fill("#333333")
            .text(`Date & Time: ${booking.userTime}`, 70, 200)
            .text(`Venue: ${event?.venueId?.name || "N/A"}`, 70, 220)
            .text(
              `Address: ${event.address}, ${event.city}, ${event.state}`,
              70,
              240
            );
        };

        // Helper function to add payment summary
        const addPaymentSummary = () => {
          if (!transaction) return;

          const pricingY = 300;
          const pricingHeight =
            transaction.walletDeduction && transaction.walletDeduction > 0
              ? 140
              : 120;

          doc
            .rect(50, pricingY, doc.page.width - 100, pricingHeight)
            .fill("#F8F9FA");

          doc
            .fontSize(18)
            .font("Helvetica")
            .fill("#000000")
            .text("Payment Summary", 50, pricingY + 10, {
              align: "center",
              width: doc.page.width - 100,
            });

          // Calculate base price (seats only)
          const basePrice = booking.selectedSeats.reduce(
            (sum, seat) => sum + seat.blockPrice,
            0
          );

          // Calculate fees
          const fees = transaction.totalFees || 0;

          // Base price - aligned left and right
          doc
            .fontSize(12)
            .font("Helvetica")
            .fill("#333333")
            .text("Base Price (Seats):", 70, pricingY + 35);
          doc
            .fontSize(12)
            .font("Helvetica")
            .fill("#333333")
            .text(
              `$${basePrice.toFixed(2)}`,
              doc.page.width - 170,
              pricingY + 35,
              {
                align: "right",
                width: 100,
              }
            );

          // Fees (if any) - aligned left and right
          if (fees > 0) {
            doc
              .fontSize(12)
              .font("Helvetica")
              .fill("#333333")
              .text("Event Fees:", 70, pricingY + 50);
            doc
              .fontSize(12)
              .font("Helvetica")
              .fill("#333333")
              .text(
                `$${fees.toFixed(2)}`,
                doc.page.width - 170,
                pricingY + 50,
                {
                  align: "right",
                  width: 100,
                }
              );
          }

          // Subtotal - aligned left and right
          const subtotal = basePrice + fees;
          doc
            .fontSize(12)
            .font("Helvetica")
            .fill("#333333")
            .text("Subtotal:", 70, pricingY + 65);
          doc
            .fontSize(12)
            .font("Helvetica")
            .fill("#333333")
            .text(
              `$${subtotal.toFixed(2)}`,
              doc.page.width - 170,
              pricingY + 65,
              {
                align: "right",
                width: 100,
              }
            );

          // Discount (if applied) - aligned left and right
          if (transaction.discountedAmount > 0) {
            doc
              .fontSize(12)
              .font("Helvetica")
              .fill("#4CAF50")
              .text("Discount:", 70, pricingY + 80);
            doc
              .fontSize(12)
              .font("Helvetica")
              .fill("#4CAF50")
              .text(
                `-$${transaction.discountedAmount.toFixed(2)}`,
                doc.page.width - 170,
                pricingY + 80,
                {
                  align: "right",
                  width: 100,
                }
              );
          }

          // Wallet deduction (if applied) - aligned left and right
          if (transaction.walletDeduction && transaction.walletDeduction > 0) {
            doc
              .fontSize(12)
              .font("Helvetica")
              .fill("#FF6B35")
              .text("Wallet Deduction:", 70, pricingY + 95);
            doc
              .fontSize(12)
              .font("Helvetica")
              .fill("#FF6B35")
              .text(
                `-$${transaction.walletDeduction.toFixed(2)}`,
                doc.page.width - 170,
                pricingY + 95,
                {
                  align: "right",
                  width: 100,
                }
              );
          }

          // Final amount paid - aligned left and right
          doc
            .fontSize(14)
            .font("Helvetica")
            .fill("#000000")
            .text(
              "Total Paid:",
              70,
              pricingY +
                (transaction.walletDeduction && transaction.walletDeduction > 0
                  ? 115
                  : 100)
            );
          doc
            .fontSize(14)
            .font("Helvetica")
            .fill("#000000")
            .text(
              `$${transaction.paidAmount.toFixed(2)}`,
              doc.page.width - 170,
              pricingY +
                (transaction.walletDeduction && transaction.walletDeduction > 0
                  ? 115
                  : 100),
              {
                align: "right",
                width: 100,
              }
            );
        };

        const addFooter = () => {
          const footerHeight = 60;
          const footerY = doc.page.height - 50 - footerHeight;

          doc
            .rect(50, footerY, doc.page.width - 100, footerHeight)
            .fill("#F8F9FA");

          doc
            .fontSize(12)
            .font("Helvetica")
            .fill("#333333")
            .text("Thank you for choosing FanGenie!", 50, footerY + 15, {
              align: "center",
              width: doc.page.width - 100,
            });

          doc.text(
            "Please show this ticket at the venue entrance.",
            50,
            footerY + 35,
            {
              align: "center",
              width: doc.page.width - 100,
            }
          );
        };

        // Add first page with event details and payment summary only
        addHeaderAndEventDetails();
        addPaymentSummary();
        addFooter();

        // Create separate pages for each ticket
        for (let i = 0; i < booking.selectedSeats.length; i++) {
          const seat = booking.selectedSeats[i];

          // Add new page for each ticket
          doc.addPage({
            size: "A4",
            margin: 50,
            backgroundColor: "#FFFFFF",
          });

          // Add header and event details (without payment summary)
          addHeaderAndEventDetails();

          // Add ticket details box
          const ticketY = 300;
          doc.rect(50, ticketY, doc.page.width - 100, 120).fill("#F8F9FA");

          doc
            .fontSize(14)
            .font("Helvetica")
            .fill("#000000")
            .text(`Block: ${seat.blockName}`, 70, ticketY + 20)
            .text(
              `${
                seat.blockType === "general-admission" ? "Seat" : seat.seatName
              }`,
              70,
              ticketY + 40
            )
            .text(`Price: $${seat.blockPrice}`, 70, ticketY + 60);

          // Generate QR code for this specific ticket
          const verificationUrl = `${config.FRONTEND_URL}/verify-ticket/${booking._id}/${seat.id}`;
          const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl);

          doc.image(qrCodeDataUrl, {
            fit: [100, 100],
            align: "right",
            x: doc.page.width - 170,
            y: ticketY + 10,
          });

          addFooter();
        }

        doc.end();
      } catch (error) {
        console.log("error", error);
        reject(error);
      }
    });
  }

  static async generatePassPDF(pass, email, event = null) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: "A4",
          margin: 50,
          backgroundColor: "#FFFFFF",
          autoFirstPage: true,
          bufferPages: true,
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        // Header bar
        doc.rect(50, 50, doc.page.width - 100, 50).fill("#F8F9FA");

        // FanGenie Logo/Title
        doc
          .fontSize(18)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text("FanGenie Digital Pass", 50, 65, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Pass details section
        doc.rect(50, 120, doc.page.width - 100, 80).fill("#F8F9FA");

        // Pass name
        doc
          .fontSize(16)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text(pass.name, 50, 135, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Pass type
        doc
          .fontSize(11)
          .font("Helvetica")
          .fill("#666666")
          .text(`Type: ${pass.type.toUpperCase()}`, 50, 160, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Pass description
        if (pass.description) {
          doc
            .fontSize(10)
            .font("Helvetica")
            .fill("#666666")
            .text(pass.description, 50, 180, {
              align: "center",
              width: doc.page.width - 100,
            });
        }

        // Event details (if event data is provided)
        let currentY = 220;
        if (event) {
          doc.rect(50, currentY, doc.page.width - 100, 60).fill("#F8F9FA");

          doc
            .fontSize(12)
            .font("Helvetica-Bold")
            .fill("#000000")
            .text("Event Details", 50, currentY + 10, {
              align: "center",
              width: doc.page.width - 100,
            });

          doc
            .fontSize(10)
            .font("Helvetica")
            .fill("#666666")
            .text(`${event.title || event.name}`, 50, currentY + 30, {
              align: "center",
              width: doc.page.width - 100,
            });

          if (event.date) {
            const eventMoment = moment(event.date);
            doc
              .fontSize(10)
              .font("Helvetica")
              .fill("#666666")
              .text(
                eventMoment.format("hh:mm A ddd DD MMM, YYYY"),
                50,
                currentY + 45,
                {
                  align: "center",
                  width: doc.page.width - 100,
                }
              );
          }
          currentY += 80;
        }

        // Pass validity section
        doc.rect(50, currentY, doc.page.width - 100, 60).fill("#F8F9FA");

        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text("Pass Validity", 50, currentY + 10, {
            align: "center",
            width: doc.page.width - 100,
          });

        doc
          .fontSize(10)
          .font("Helvetica")
          .fill("#666666")
          .text(
            `Valid From: ${new Date(pass.validFrom).toLocaleDateString(
              "en-US"
            )} ${new Date(pass.validFrom).toLocaleTimeString("en-US")}`,
            50,
            currentY + 30,
            {
              align: "center",
              width: doc.page.width - 100,
            }
          );

        doc
          .fontSize(10)
          .font("Helvetica")
          .fill("#666666")
          .text(
            `Valid Until: ${new Date(pass.validUntil).toLocaleDateString(
              "en-US"
            )} ${new Date(pass.validUntil).toLocaleTimeString("en-US")}`,
            50,
            currentY + 45,
            {
              align: "center",
              width: doc.page.width - 100,
            }
          );

        currentY += 80;

        // Permissions section
        if (pass.permissions && pass.permissions.length > 0) {
          doc.rect(50, currentY, doc.page.width - 100, 50).fill("#F8F9FA");

          doc
            .fontSize(12)
            .font("Helvetica-Bold")
            .fill("#000000")
            .text("Permissions & Access", 50, currentY + 10, {
              align: "center",
              width: doc.page.width - 100,
            });

          const permissionText = pass.permissions
            .map((perm) =>
              perm.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
            )
            .join(", ");

          doc
            .fontSize(10)
            .font("Helvetica")
            .fill("#666666")
            .text(permissionText, 50, currentY + 30, {
              align: "center",
              width: doc.page.width - 100,
            });

          currentY += 70;
        }

        // QR Code section
        doc.rect(50, currentY, doc.page.width - 100, 180).fill("#F8F9FA");

        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text("Verification Code", 50, currentY + 10, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Generate QR code with eventId and email
        const qrData = JSON.stringify({
          email: email,
          passId: pass._id,
        });

        const qrCodeDataUrl = await QRCode.toDataURL(qrData);

        // Add QR code image - much larger now
        doc.image(qrCodeDataUrl, {
          fit: [140, 140],
          align: "center",
          x: (doc.page.width - 140) / 2,
          y: currentY + 25,
        });

        // Holder email
        doc
          .fontSize(10)
          .font("Helvetica")
          .fill("#666666")
          .text(`Pass Holder: ${email}`, 50, currentY + 170, {
            align: "center",
            width: doc.page.width - 100,
          });

        currentY += 200;
        //footer
        const footerHeight = 60;
        const footerY = doc.page.height - 50 - footerHeight;

        doc
          .rect(50, footerY, doc.page.width - 100, footerHeight)
          .fill("#F8F9FA");

        doc
          .fontSize(12)
          .font("Helvetica")
          .fill("#333333")
          .text("Thank you for choosing FanGenie!", 50, footerY + 15, {
            align: "center",
            width: doc.page.width - 100,
          });

        doc.text(
          "Please show this pass at the venue entrance.",
          50,
          footerY + 35,
          {
            align: "center",
            width: doc.page.width - 100,
          }
        );

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  static async generateReferralPDF(event, referralLink, qrCode) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: "A4",
          margin: 50,
          backgroundColor: "#FFFFFF",
          autoFirstPage: true,
          bufferPages: true,
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        // Header bar
        doc.rect(50, 50, doc.page.width - 100, 50).fill("#F8F9FA");

        // FanGenie Logo/Title
        doc
          .fontSize(18)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text("FanGenie Event Referral", 50, 65, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Event details section
        doc.rect(50, 120, doc.page.width - 100, 100).fill("#F8F9FA");

        // Event name
        doc
          .fontSize(16)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text(event.name, 50, 135, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Event date and location
        const eventMoment = moment(event.date);
        doc
          .fontSize(11)
          .font("Helvetica")
          .fill("#666666")
          .text(`Date & Time: ${eventMoment.format("hh:mm A ddd DD MMM, YYYY")}`, 50, 165, {
            align: "center",
            width: doc.page.width - 100,
          });

        doc
          .fontSize(11)
          .font("Helvetica")
          .fill("#666666")
          .text(
            `Location: ${event.address}, ${event.city}, ${event.state}`,
            50,
            185,
            {
              align: "center",
              width: doc.page.width - 100,
            }
          );

        // Referral Link section
        doc.rect(50, 240, doc.page.width - 100, 60).fill("#F8F9FA");

        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text("Your Referral Link", 50, 255, {
            align: "center",
            width: doc.page.width - 100,
          });

        doc
          .fontSize(10)
          .font("Helvetica")
          .fill("#666666")
          .text(referralLink, 50, 275, {
            align: "center",
            width: doc.page.width - 100,
          });

        // QR Code section
        doc.rect(50, 320, doc.page.width - 100, 180).fill("#F8F9FA");

        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .fill("#000000")
          .text("Scan QR Code", 50, 335, {
            align: "center",
            width: doc.page.width - 100,
          });

        // Add QR code image
        doc.image(qrCode, {
          fit: [140, 140],
          align: "center",
          x: (doc.page.width - 140) / 2,
          y: 365,
        });

        // Footer
        const footerHeight = 60;
        const footerY = doc.page.height - 50 - footerHeight;

        doc
          .rect(50, footerY, doc.page.width - 100, footerHeight)
          .fill("#F8F9FA");

        doc
          .fontSize(12)
          .font("Helvetica")
          .fill("#333333")
          .text(
            "Share this link with your friends and earn rewards!",
            50,
            footerY + 15,
            {
              align: "center",
              width: doc.page.width - 100,
            }
          );

        doc.text(
          "Thank you for being part of the FanGenie community!",
          50,
          footerY + 35,
          {
            align: "center",
            width: doc.page.width - 100,
          }
        );

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}

module.exports = PDFGenerator;
