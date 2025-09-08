const sgMail = require("@sendgrid/mail");
const config = require("@config");
const PDFGenerator = require("./pdfGenerator");
const Venue = require("../models/Venue");

sgMail.setApiKey(config.sendgrid.apiKey);
const { generateEventUrl } = require("./url");

/**
 * Send OTP email to user
 * @param {Object} user - User object
 * @param {String} otp - OTP code
 * @param {String} purpose - Purpose of OTP (email_verification/password_reset)
 */
const sendOTPEmail = async (user, otp, purpose) => {
  const subject =
    purpose === "email_verification"
      ? "Verify your email address"
      : "Reset your password";

  const text =
    purpose === "email_verification"
      ? `Your OTP for email verification is: ${otp}`
      : `Your OTP for password reset is: ${otp}`;

  const msg = {
    to: user.email,
    from: config.sendgrid.fromEmail,
    subject,
    text,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              line-height: 1.6;
              margin: 0;
              padding: 0;
              background-color: #f4f4f4;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .email-body {
              background-color: #1a1a1a;
              border-radius: 10px;
              padding: 30px;
              margin-top: 20px;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .logo {
              text-align: center;
              margin-bottom: 30px;
            }
            .logo img {
              max-width: 200px;
              height: auto;
            }
            .title {
              color: #ffffff;
              font-size: 24px;
              font-weight: bold;
              text-align: center;
              margin-bottom: 30px;
            }
            .otp-container {
              background-color: #2a2a2a;
              border-radius: 8px;
              padding: 20px;
              text-align: center;
              margin: 20px 0;
            }
            .otp-code {
              color: #F5A524;
              font-size: 36px;
              font-weight: bold;
              letter-spacing: 4px;
              margin: 10px 0;
            }
            .message {
              color: #ffffff;
              font-size: 16px;
              margin-bottom: 20px;
              text-align: center;
            }
            .footer {
              color: #888888;
              font-size: 14px;
              text-align: center;
              margin-top: 30px;
            }
            .expiry {
              color: #F5A524;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="email-body">
              <div class="logo">
                <img src="https://fangenie.s3.eu-north-1.amazonaws.com/uploads/Logo.png" alt="FanGenie Logo">
              </div>
              <div class="title">
                ${subject}
              </div>
              <div class="message">
                Hello ${user.firstName},
              </div>
              <div class="otp-container">
                <div class="message">Your verification code is:</div>
                <div class="otp-code">${otp}</div>
              </div>
              <div class="message">
                This code will expire in <span class="expiry">10 minutes</span>.
              </div>
              <div class="footer">
                If you didn't request this code, you can safely ignore this email.
              </div>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
};

/**
 * Send ticket PDF to customer
 * @param {Object} booking - Booking object
 * @param {Object} event - Event object
 * @param {String} customerEmail - Customer's email address
 * @param {Object} transaction - Transaction object (optional)
 */
const sendTicketEmail = async (
  booking,
  event,
  customerEmail,
  transaction = null
) => {
  try {
    // Generate PDF with transaction data
    const pdfBuffer = await PDFGenerator.generateTicketPDF(
      booking,
      event,
      transaction
    );

    const msg = {
      to: customerEmail,
      from: config.sendgrid.fromEmail,
      subject: `Your Tickets for ${event.name}`,
      text: `Thank you for your purchase! Please find your tickets attached for ${event.name}.`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Your Tickets</title>
            <style>
              body {
                font-family: 'Arial', sans-serif;
                line-height: 1.6;
                margin: 0;
                padding: 0;
                background-color: #f4f4f4;
              }
              .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .email-body {
                background-color: #1a1a1a;
                border-radius: 10px;
                padding: 30px;
                margin-top: 20px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              }
              .logo {
                text-align: center;
                margin-bottom: 20px;
              }
              .logo img {
                max-width: 200px;
                height: auto;
              }
              .event-image {
                text-align: center;
                margin-bottom: 30px;
              }
              .event-image img {
                max-width: 100%;
                height: auto;
                border-radius: 12px;
                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
                object-fit: cover;
              }
              .title {
                color: #ffffff;
                font-size: 24px;
                font-weight: bold;
                text-align: center;
                margin-bottom: 30px;
              }
              .message {
                color: #ffffff;
                font-size: 16px;
                margin-bottom: 20px;
                text-align: center;
              }
              .footer {
                color: #888888;
                font-size: 14px;
                text-align: center;
                margin-top: 30px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="email-body">
              <div class="logo">
                <img src="https://fangenie.s3.eu-north-1.amazonaws.com/uploads/Logo.png" alt="FanGenie Logo">
              </div>
                ${event.galleryImages && event.galleryImages[0] ? `
                <div class="event-image">
                  <img src="${event.galleryImages[0]}" alt="${event.name}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3); object-fit: cover;">
                </div>
                ` : ''}
                <div class="title">
                  Your Tickets Are Here! 🎉
                </div>
                <div class="message">
                  Thank you for your purchase! Please find your tickets attached for ${
                    event.name
                  }.
                </div>
                <div class="message">
                  Event Details:<br>  
                  Date & Time: ${booking.userTime}<br>
                  Venue: ${event.venueId.name}<br>
                  Location: ${event.address}, ${event.city}, ${event.state}
                </div>
                <div class="footer">
                  Please show your ticket at the venue entrance. Enjoy the event!
                </div>
              </div>
            </div>
          </body>
        </html>
      `,
      attachments: [
        {
          content: pdfBuffer.toString("base64"),
          filename: `tickets-${event.name}.pdf`,
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    };

    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error("Error sending ticket email:", error);
    throw error;
  }
};

/**
 * Send pass email to user
 * @param {String} email - Recipient email address
 * @param {Object} pass - Pass object
 * @param {Object} event - Event object
 * @param {String} qrCode - QR code string (optional)
 */
const sendPassEmail = async (email, pass, event, qrCode = null) => {
  try {
    //generate pdf
    const pdfBuffer = await PDFGenerator.generatePassPDF(pass, email, event);

    const subject = `Your ${pass.name} - ${event.name}`;

    const formatPermissions = (permissions) => {
      if (!permissions || permissions.length === 0)
        return "No special permissions";
      return permissions
        .map((permission) =>
          permission.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
        )
        .join(", ");
    };

    const formatPassType = (type) => {
      const typeMap = {
        vip: "VIP Pass",
        backstage: "Backstage Pass",
        staff: "Staff Pass",
        media: "Media Pass",
        vendor: "Vendor Pass",
        custom: "Custom Pass",
      };
      return typeMap[type] || type;
    };

    const msg = {
      to: email,
      from: config.sendgrid.fromEmail,
      subject,
      text: `Your ${pass.name} for ${event.name} is ready! Please show this pass at the venue.`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${subject}</title>
            <style>
              body {
                font-family: 'Arial', sans-serif;
                line-height: 1.6;
                margin: 0;
                padding: 0;
                background-color: #f4f4f4;
              }
              .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .email-body {
                background-color: #1a1a1a;
                border-radius: 10px;
                padding: 30px;
                margin-top: 20px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              }
              .logo {
                text-align: center;
                margin-bottom: 30px;
              }
              .logo img {
                max-width: 200px;
                height: auto;
              }
              .title {
                color: #ffffff;
                font-size: 24px;
                font-weight: bold;
                text-align: center;
                margin-bottom: 30px;
              }
              .pass-container {
                background: linear-gradient(135deg, #2563eb, #1d4ed8);
                border-radius: 12px;
                padding: 25px;
                margin: 25px 0;
                text-align: center;
                position: relative;
                overflow: hidden;
              }
              .pass-container::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 10px,
                  rgba(255,255,255,0.1) 10px,
                  rgba(255,255,255,0.1) 20px
                );
                pointer-events: none;
              }
              .pass-type {
                color: #F5A524;
                font-size: 18px;
                font-weight: bold;
                margin-bottom: 10px;
              }
              .pass-name {
                color: #ffffff;
                font-size: 28px;
                font-weight: bold;
                margin-bottom: 20px;
                position: relative;
                z-index: 1;
              }
              .qr-code {
                background-color: #ffffff;
                padding: 15px;
                border-radius: 8px;
                margin: 20px auto;
                max-width: 200px;
                text-align: center;
              }
              .qr-placeholder {
                background-color: #ffffff;
                color: #333333;
                padding: 20px;
                border-radius: 8px;
                margin: 20px auto;
                max-width: 200px;
                font-weight: bold;
              }
              .details-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin: 25px 0;
              }
              .detail-item {
                background-color: #2a2a2a;
                padding: 15px;
                border-radius: 8px;
                text-align: center;
              }
              .detail-label {
                color: #F5A524;
                font-size: 12px;
                font-weight: bold;
                text-transform: uppercase;
                margin-bottom: 5px;
              }
              .detail-value {
                color: #ffffff;
                font-size: 16px;
                font-weight: bold;
              }
              .permissions {
                background-color: #2a2a2a;
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
              }
              .permissions-title {
                color: #F5A524;
                font-size: 14px;
                font-weight: bold;
                margin-bottom: 10px;
              }
              .permissions-list {
                color: #ffffff;
                font-size: 14px;
              }
              .instructions {
                background-color: #2a2a2a;
                padding: 20px;
                border-radius: 8px;
                margin: 25px 0;
              }
              .instructions-title {
                color: #F5A524;
                font-size: 16px;
                font-weight: bold;
                margin-bottom: 10px;
              }
              .instructions-text {
                color: #ffffff;
                font-size: 14px;
                margin-bottom: 10px;
              }
              .footer {
                color: #888888;
                font-size: 14px;
                text-align: center;
                margin-top: 30px;
              }
              @media (max-width: 600px) {
                .details-grid {
                  grid-template-columns: 1fr;
                }
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="email-body">
                <div class="logo">
                  <img src="https://fangenie.s3.eu-north-1.amazonaws.com/uploads/Logo.png" alt="FanGenie Logo">
                </div>
                <div class="title">
                  Your Pass is Ready! 🎫
                </div>
                
                <div class="pass-container">
                  <div class="pass-type">${formatPassType(pass.type)}</div>
                  <div class="pass-name">${pass.name}</div>
                </div>

                <div class="details-grid">
                  <div class="detail-item">
                    <div class="detail-label">Event</div>
                    <div class="detail-value">${event.name}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Date</div>
                    <div class="detail-value">${new Date(
                      event.date
                    ).toLocaleDateString()}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Valid From</div>
                    <div class="detail-value">${new Date(
                      pass.validFrom
                    ).toLocaleDateString()}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Valid Until</div>
                    <div class="detail-value">${new Date(
                      pass.validUntil
                    ).toLocaleDateString()}</div>
                  </div>
                </div>

                <div class="permissions">
                  <div class="permissions-title">Pass Permissions</div>
                  <div class="permissions-list">${formatPermissions(
                    pass.permissions
                  )}</div>
                </div>

                <div class="instructions">
                  <div class="instructions-title">Important Instructions</div>
                  <div class="instructions-text">• Please arrive at the venue with a valid ID</div>
                  <div class="instructions-text">• Show this email or QR code at the entrance</div>
                  <div class="instructions-text">• Pass is valid only for the specified date and time</div>
                  <div class="instructions-text">• Contact support if you have any issues</div>
                </div>

                <div class="footer">
                  Thank you for choosing FanGenie! Enjoy the event! 🎉<br>
                  If you have any questions, please contact our support team.
                </div>
              </div>
            </div>
          </body>
        </html>
      `,
      attachments: [
        {
          content: pdfBuffer.toString("base64"),
          filename: `pass-${pass.name}.pdf`,
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    };

    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error("Error sending pass email:", error);
    throw error;
  }
};

/**
 * Send referral email to user
 * @param {String} email - Recipient email address
 * @param {Object} event - Event object
 * @param {String} referralLink - Referral link
 * @param {String} qrCode - QR code data URL
 */
const sendReferralEmail = async (email, event, referralLink, qrCode) => {
  try {
    // Generate PDF with referral data
    // const pdfBuffer = await PDFGenerator.generateReferralPDF(event, referralLink, qrCode);

    const msg = {
      to: email,
      from: config.sendgrid.fromEmail,
      subject: `Buy tickets for ${event.name}`,
      text: `Book tickets for ${event.name}. Share it with your friends!`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Buy tickets for ${event.name}</title>
            <style>
              body {
                font-family: 'Arial', sans-serif;
                line-height: 1.6;
                margin: 0;
                padding: 0;
                background-color: #f4f4f4;
              }
              .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .email-body {
                background-color: #1a1a1a;
                border-radius: 10px;
                padding: 30px;
                margin-top: 20px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              }
              .logo {
                text-align: center;
                margin-bottom: 20px;
              }
              .logo img {
                max-width: 200px;
                height: auto;
              }
              .event-image {
                text-align: center;
                margin-bottom: 30px;
              }
              .event-image img {
                max-width: 100%;
                height: auto;
                border-radius: 12px;
                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
                object-fit: cover;
              }
              .title {
                color: #ffffff;
                font-size: 24px;
                font-weight: bold;
                text-align: center;
                margin-bottom: 30px;
              }
              .referral-container {
                background-color: #2a2a2a;
                border-radius: 8px;
                padding: 20px;
                text-align: center;
                margin: 20px 0;
              }
              .referral-link {
                color: #F5A524;
                font-size: 16px;
                word-break: break-all;
                margin: 10px 0;
              }
              .qr-code {
                margin: 20px auto;
                max-width: 200px;
              }
              .qr-code img {
                width: 100%;
                height: auto;
              }
              .message {
                color: #ffffff;
                font-size: 16px;
                margin-bottom: 20px;
                text-align: center;
              }
              .event-details {
                background-color: #2a2a2a;
                border-radius: 8px;
                padding: 20px;
                margin: 20px 0;
              }
              .event-title {
                color: #F5A524;
                font-size: 18px;
                font-weight: bold;
                margin-bottom: 10px;
              }
              .event-info {
                color: #ffffff;
                font-size: 14px;
                margin: 5px 0;
              }
              .book-tickets-button {
                color: #ffffff !important;
                font-size: 16px;
                font-weight: bold;
                text-decoration: none !important;
                background-color: #F5A524 !important;
                padding: 12px 24px;
                border-radius: 8px;
                display: inline-block;
                border: none;
              }
              .footer {
                color: #888888;
                font-size: 14px;
                text-align: center;
                margin-top: 30px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="email-body">
                <div class="logo">
                  <img src="https://fangenie.s3.eu-north-1.amazonaws.com/uploads/Logo.png" alt="FanGenie Logo">
                </div>
                <div class="title">
                  Buy tickets for ${event.name}
                </div>
                ${event.galleryImages && event.galleryImages[0] ? `
                <div class="event-image">
                  <img src="${event.galleryImages[0]}" alt="${event.name}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3); object-fit: cover;">
                </div>
                ` : ''}
                
                <div class="message">
                  Book tickets for ${event.name}. Share it with your friends!
                </div>
                <div class="event-details">
                  <div class="event-title">${event.name}</div>
                  <div class="event-info">
                    Date & Time: ${booking.userTime}<br>
                    Location: ${event.address}, ${event.city}, ${event.state}
                  </div>
                </div>
                <div class="referral-container">
                   <a href="${referralLink}" class="book-tickets-button" style="color: #ffffff !important; text-decoration: none !important; background-color: #F5A524 !important; padding: 12px 24px; border-radius: 8px; display: inline-block; font-size: 16px; font-weight: bold; border: none;">Buy Tickets</a>
                </div>
                <div class="footer">
                  Thank you for being part of the FanGenie community!<br>
                </div>
              </div>
            </div>
          </body>
        </html>
      `,
      // attachments: [
      //   {
      //     content: pdfBuffer.toString("base64"),
      //     filename: `referral-${event.name}.pdf`,
      //     type: "application/pdf",
      //     disposition: "attachment",
      //   },
      // ],
    };

    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error("Error sending referral email:", error);
    throw error;
  }
};

const sendOnSaleEmail = async (email, event) => {
  try {
    const msg = {
      to: email,
      from: config.sendgrid.fromEmail,
      subject: `Tickets for ${event.name} are now on sale!`,
      text: `Tickets for ${event.name} are now on sale!`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Tickets for ${event.name} are now on sale!</title>
            <style>
              body {
                font-family: 'Arial', sans-serif;
                line-height: 1.6;
                margin: 0;
                padding: 0;
                background-color: #f4f4f4;
              }
              .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .email-body {
                background-color: #1a1a1a;
                border-radius: 10px;
                padding: 30px;
                margin-top: 20px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              }
              .logo {
                text-align: center;
                margin-bottom: 20px;
              }
              .logo img {
                max-width: 200px;
                height: auto;
              }
              .event-image {
                text-align: center;
                margin-bottom: 30px;
              }
              .event-image img {
                max-width: 100%;
                height: auto;
                border-radius: 12px;
                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
                object-fit: cover;
              }
              .title {
                color: #ffffff;
                font-size: 24px;
                font-weight: bold;
                text-align: center;
                margin-bottom: 30px;
              }
              .message {
                color: #ffffff;
                font-size: 16px;
                margin-bottom: 20px;
                text-align: center;
              }
              .event-link {
                text-align: center;
                margin-bottom: 30px;
              }
              .event-link a {
                color: #F5A524;
                font-size: 16px;
                font-weight: bold;
                text-decoration: none;
                background-color: #2a2a2a;
                padding: 12px 24px;
                border-radius: 8px;
                display: inline-block;
              }
              .event-details {
                background-color: #2a2a2a;
                border-radius: 8px;
                padding: 20px;
                margin: 20px 0;
              }
              .event-title {
                color: #F5A524;
                font-size: 18px;
                font-weight: bold;
                margin-bottom: 15px;
                text-align: center;
              }
              .event-info {
                color: #ffffff;
                font-size: 14px;
                line-height: 1.8;
                text-align: center;
              }
              .footer {
                color: #888888;
                font-size: 14px;
                text-align: center;
                margin-top: 30px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="email-body">
                <div class="logo">    
                  <img src="https://fangenie.s3.eu-north-1.amazonaws.com/uploads/Logo.png" alt="FanGenie Logo">
                </div>
                ${event.galleryImages && event.galleryImages[0] ? `
                <div class="event-image">
                  <img src="${event.galleryImages[0]}" alt="${event.name}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3); object-fit: cover;">
                </div>
                ` : ''}
                <div class="title">
                  Tickets for ${event.name} are now on sale!
                </div>
                <div class="message">
                  Great news! Tickets for this amazing event are now available for purchase.
                </div>
                <div class="event-link">
                  <a href="${config.FRONTEND_URL}${generateEventUrl(
        event.venueId.name,
        event.name,
        event.slug
      )}">View Event & Buy Tickets</a>
                </div>
                <div class="event-details">
                  <div class="event-title">${event.name}</div>
                  <div class="event-info">
                    <strong>Date:</strong> ${new Date(
                      event.date
                    ).toLocaleDateString()}<br>
                    <strong>Venue:</strong> ${event.venueId.name}<br>
                    <strong>Location:</strong> ${event.address}, ${
        event.city
      }, ${event.state}
                  </div>
                </div>
                <div class="footer">
                  Thank you for choosing FanGenie! Enjoy the event! 🎉<br>
                  If you have any questions, please contact our support team.
                </div>
              </div>                
            </div>
          </body>
        </html>
      `,
    };

    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error("Error sending on-sale email:", error);
    throw error;
  }
};

module.exports = {
  sendOTPEmail,
  sendTicketEmail,
  sendPassEmail,
  sendReferralEmail,
  sendOnSaleEmail,
};
