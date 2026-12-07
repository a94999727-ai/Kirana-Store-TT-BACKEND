import dotenv from "dotenv";
import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";

dotenv.config();

// Company details
const COMPANY = {
  name: "KIRANA-STORE-TT",
  address: "Indore, Radisson Square",
  phone: "101-101-101-8",
  gstin: "23ABCDE1234F1Z5",
};

console.log("EMAIL USER:", process.env.EMAIL_USER);
console.log(
  "APP PASSWORD EXISTS:",
  Boolean(process.env.EMAIL_APP_PASSWORD)
);

// SMTP transporter
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

// Common helpers
const escapeHTML = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toFixed(2)}`;


// Generate PDF invoice as Buffer
const generateInvoicePDF = (order, customerName) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 45,
      });

      const chunks = [];

      doc.on("data", (chunk) => chunks.push(chunk));

      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.on("error", reject);

      const address = order.shippingAddress || {};
      const items = order.items || [];

      // Company header
      doc
        .fillColor("#15803d")
        .fontSize(23)
        .font("Helvetica-Bold")
        .text(COMPANY.name, { align: "center" });

      doc
        .fillColor("#333333")
        .fontSize(10)
        .font("Helvetica")
        .text(COMPANY.address, { align: "center" })
        .text(`Phone: ${COMPANY.phone}`, { align: "center" });

      doc
        .fontSize(9)
        .text(`GSTIN: ${COMPANY.gstin} (Illustrative only)`, {
          align: "center",
        });

      doc.moveDown(1);

      doc
        .strokeColor("#15803d")
        .lineWidth(2)
        .moveTo(45, doc.y)
        .lineTo(550, doc.y)
        .stroke();

      doc.moveDown(1);

      // Invoice title
      doc
        .fillColor("#15803d")
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("ORDER INVOICE", { align: "center" });

      doc.moveDown();

      // Order details
      doc
        .fillColor("#222222")
        .fontSize(10)
        .font("Helvetica-Bold")
        .text(`Order Number: ${order.orderNumber}`);

      doc.font("Helvetica").text(
        `Order Date: ${
          order.createdAt
            ? new Date(order.createdAt).toLocaleString("en-IN")
            : new Date().toLocaleString("en-IN")
        }`
      );

      doc.text(`Order Status: ${order.orderStatus || "PLACED"}`);
      doc.text(`Payment Method: ${order.paymentMethod || "COD"}`);
      doc.text(`Payment Status: ${order.paymentStatus || "PENDING"}`);

      doc.moveDown();

      // Customer details
      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor("#15803d")
        .text("Customer Details");

      doc
        .fillColor("#222222")
        .fontSize(10)
        .font("Helvetica")
        .text(`Name: ${address.fullName || customerName || "Customer"}`)
        .text(`Phone: ${address.phone || "N/A"}`)
        .text(`Address: ${address.address || ""}`)
        .text(
          `${address.city || ""}, ${address.state || ""} - ${address.pincode || ""}`
        );

      doc.moveDown();

      // Product table heading
      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor("#15803d")
        .text("Product Details");

      doc.moveDown(0.5);

      const tableTop = doc.y;

      doc
        .rect(45, tableTop, 505, 25)
        .fill("#dcfce7");

      doc
        .fillColor("#166534")
        .font("Helvetica-Bold")
        .fontSize(9);

      doc.text("Product", 52, tableTop + 8, { width: 220 });
      doc.text("Price", 285, tableTop + 8, { width: 65 });
      doc.text("Qty", 365, tableTop + 8, { width: 40 });
      doc.text("Amount", 420, tableTop + 8, { width: 120 });

      let rowY = tableTop + 33;

      // Product rows
      for (const item of items) {
        if (rowY > 690) {
          doc.addPage();
          rowY = 55;
        }

        const itemAmount =
          Number(item.price || 0) * Number(item.quantity || 0);

        doc
          .fillColor("#333333")
          .font("Helvetica")
          .fontSize(9);

        doc.text(String(item.name || "Product"), 52, rowY, {
          width: 220,
        });

        doc.text(formatPrice(item.price), 285, rowY, {
          width: 65,
        });

        doc.text(String(item.quantity || 0), 365, rowY, {
          width: 40,
        });

        doc.text(formatPrice(itemAmount), 420, rowY, {
          width: 120,
        });

        rowY += 25;

        doc
          .strokeColor("#eeeeee")
          .moveTo(45, rowY - 5)
          .lineTo(550, rowY - 5)
          .stroke();
      }

      // Totals
      if (rowY > 650) {
        doc.addPage();
        rowY = 55;
      }

      rowY += 15;

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#333333");

      doc.text(
        `Subtotal: ${formatPrice(order.subtotal)}`,
        350,
        rowY,
        { width: 190, align: "right" }
      );

      rowY += 20;

      doc.text(
        `Delivery: ${formatPrice(order.deliveryCharge)}`,
        350,
        rowY,
        { width: 190, align: "right" }
      );

      rowY += 20;

      doc.text(
        `Discount: ${formatPrice(order.discount)}`,
        350,
        rowY,
        { width: 190, align: "right" }
      );

      rowY += 25;

      doc
        .fillColor("#15803d")
        .font("Helvetica-Bold")
        .fontSize(15)
        .text(
          `Grand Total: ${formatPrice(order.totalAmount)}`,
          300,
          rowY,
          { width: 240, align: "right" }
        );

      doc.moveDown(4);

      doc
        .fillColor("#777777")
        .font("Helvetica")
        .fontSize(8)
        .text(
          "Illustrative GSTIN only. This document is an order invoice, not a verified GST tax invoice.",
          45,
          745,
          { align: "center", width: 505 }
        );

      doc
        .fontSize(10)
        .text("Thank you for shopping with KIRANA-STORE-TT!", {
          align: "center",
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};


// 1. Reset Password Email
export const sendResetPasswordEmail = async (email, resetURL) => {
  try {
    await transporter.verify();

    console.log("SMTP CONNECTION VERIFIED");

    const info = await transporter.sendMail({
      from: `"${COMPANY.name}" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Reset Your KIRANA-STORE-TT Password",

      html: `
        <h2>${COMPANY.name}</h2>
        <p>Reset your password using the link below.</p>
        <a href="${escapeHTML(resetURL)}">Reset Password</a>
        <p>This link expires in 15 minutes.</p>
      `,
    });

    console.log("EMAIL SENT:", info.messageId);

    return info;
  } catch (error) {
    console.error("EMAIL ERROR DETAILS:", error.message);
    console.error("EMAIL ERROR CODE:", error.code);
    throw error;
  }
};


// 2. Contact Email
export const sendContactEmail = async ({
  name,
  email,
  phone,
  subject,
  message,
}) => {
  await transporter.sendMail({
    from: `"${COMPANY.name}" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER,
    replyTo: email,

    subject: `New Contact Message: ${subject}`,

    html: `
      <div style="font-family: Arial; padding: 20px; color: #333;">
        <h2 style="color: #15803d;">New Contact Message</h2>

        <p><strong>Name:</strong> ${escapeHTML(name)}</p>
        <p><strong>Email:</strong> ${escapeHTML(email)}</p>
        <p><strong>Phone:</strong> ${escapeHTML(phone || "Not provided")}</p>
        <p><strong>Subject:</strong> ${escapeHTML(subject)}</p>

        <h3>Message:</h3>
        <p style="white-space: pre-wrap;">
          ${escapeHTML(message)}
        </p>

        <hr />
        <p>${COMPANY.name}</p>
      </div>
    `,
  });
};


// 3. Order Confirmation Email + PDF Invoice
export const sendOrderConfirmationEmail = async ({
  email,
  name,
  order,
}) => {
  const address = order.shippingAddress || [];

  const itemsHTML = (order.items || [])
    .map(
      (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #eee;">
            ${escapeHTML(item.name)}
          </td>

          <td style="padding: 12px; text-align: center;">
            ${Number(item.quantity || 0)}
          </td>

          <td style="padding: 12px; text-align: right;">
            ${formatPrice(Number(item.price || 0) * Number(item.quantity || 0))}
          </td>
        </tr>
      `
    )
    .join("");

  // Generate PDF
  const pdfBuffer = await generateInvoicePDF(order, name);

  // Send email with PDF attachment
  const info = await transporter.sendMail({
    from: `"${COMPANY.name}" <${process.env.EMAIL_USER}>`,
    to: email,

    subject: `Order Confirmed - ${order.orderNumber}`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 650px; margin: auto; color: #333; border: 1px solid #eee;">

        <div style="background: #15803d; padding: 25px; text-align: center;">
          <h1 style="color: white; margin: 0;">
            ${COMPANY.name}
          </h1>

          <p style="color: white;">
            Your Everyday Grocery Partner
          </p>
        </div>

        <div style="padding: 25px;">
          <h2 style="color: #15803d;">
            Thank you for your order!
          </h2>

          <p>Hello ${escapeHTML(name)},</p>

          <p>Your order has been successfully placed.</p>

          <p>
            <strong>Order Number:</strong>
            ${escapeHTML(order.orderNumber)}
          </p>

          <p><strong>Payment:</strong> Cash on Delivery</p>
          <p><strong>Status:</strong> Pending</p>

          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: #f0fdf4;">
                <th style="padding: 12px; text-align: left;">Product</th>
                <th style="padding: 12px;">Qty</th>
                <th style="padding: 12px; text-align: right;">Amount</th>
              </tr>
            </thead>

            <tbody>
              ${itemsHTML}
            </tbody>
          </table>

          <div style="margin-top: 20px; text-align: right;">
            <p>Subtotal: ${formatPrice(order.subtotal)}</p>
            <p>Delivery: ${formatPrice(order.deliveryCharge)}</p>
            <p>Discount: ${formatPrice(order.discount)}</p>

            <h2 style="color: #15803d;">
              Total: ${formatPrice(order.totalAmount)}
            </h2>
          </div>

          <hr />

          <h3>Delivery Address</h3>

          <p>
            ${escapeHTML(address.fullName)}<br/>
            ${escapeHTML(address.address)}<br/>
            ${escapeHTML(address.city)}, ${escapeHTML(address.state)}<br/>
            PIN: ${escapeHTML(address.pincode)}<br/>
            Phone: ${escapeHTML(address.phone)}
          </p>

          <hr />

          <p><strong>${COMPANY.name}</strong></p>
          <p>${COMPANY.address}</p>
          <p>Phone: ${COMPANY.phone}</p>

          <p>
            GSTIN: ${COMPANY.gstin}
            <br/>
            <strong>Illustrative only - Not valid for tax claim.</strong>
          </p>

          <p>
            Your PDF invoice is attached to this email.
          </p>

          <p style="color: #15803d; font-weight: bold;">
            Team ${COMPANY.name}
          </p>
        </div>
      </div>
    `,

    attachments: [
      {
        filename: `Invoice-${order.orderNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });

  console.log(
    "ORDER CONFIRMATION EMAIL SENT:",
    order.orderNumber,
    info.messageId
  );

  return info;
};
