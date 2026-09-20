const PDFDocument = require("pdfkit");

const BRAND_BLUE = "#1A4BD1";
const INK = "#141B2B";
const MUTED = "#5B6072";

function formatDateTime(value) {
  const d = new Date(value);
  const date = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${date}, ${time}`;
}

function money(amount) {
  return `Rs. ${Number(amount).toLocaleString("en-IN")}`;
}

// Renders the same numbers the confirmation page shows: base rental only in
// the total (deposit is called out separately as collected at pickup).
function buildBookingPdf(booking) {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const done = new Promise((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));

  const bookingRef = booking._id.toString().slice(-6).toUpperCase();
  const durationDays = Math.max(1, Math.ceil((new Date(booking.returnAt) - new Date(booking.pickupAt)) / (1000 * 60 * 60 * 24)));

  doc.rect(0, 0, doc.page.width, 90).fill(BRAND_BLUE);
  doc.fillColor("#FFFFFF").fontSize(22).font("Helvetica-Bold").text("ONNRENT", 50, 32);
  doc.fontSize(11).font("Helvetica").text("Booking Confirmation", 50, 58);
  doc.fillColor("#FFFFFF").fontSize(11).text(`Ref #${bookingRef}`, 0, 40, { align: "right", width: doc.page.width - 50 });

  doc.moveDown(4);
  doc.fillColor(INK).fontSize(16).font("Helvetica-Bold").text(`Your ${booking.vehicleSnapshot.name} is booked!`, 50, 110);
  doc.fillColor(MUTED).fontSize(10).font("Helvetica").text(`Pickup at ${booking.shopSnapshot.shopName}, ${booking.shopSnapshot.city}, ${booking.shopSnapshot.state}`);

  let y = 160;
  const col1X = 50;
  const col2X = 310;

  function sectionTitle(title, x, yy) {
    doc.fillColor(BRAND_BLUE).fontSize(10).font("Helvetica-Bold").text(title.toUpperCase(), x, yy, { characterSpacing: 0.5 });
  }
  function fieldRow(label, value, x, yy) {
    doc.fillColor(MUTED).fontSize(9).font("Helvetica").text(label, x, yy);
    doc.fillColor(INK).fontSize(11).font("Helvetica-Bold").text(value, x, yy + 13);
  }

  sectionTitle("Pickup", col1X, y);
  fieldRow("Date & Time", formatDateTime(booking.pickupAt), col1X, y + 18);
  sectionTitle("Drop-off", col2X, y);
  fieldRow("Date & Time", formatDateTime(booking.returnAt), col2X, y + 18);

  y += 60;
  fieldRow("Duration", `${durationDays} Day${durationDays > 1 ? "s" : ""} (${durationDays * 24} Hours)`, col1X, y);
  fieldRow("Pickup OTP", booking.pickupOtp || "Assigned at pickup", col2X, y);

  y += 45;
  doc.moveTo(50, y).lineTo(545, y).strokeColor("#E3E6EF").stroke();
  y += 20;

  sectionTitle("Vehicle", col1X, y);
  y += 18;
  fieldRow("Model", booking.vehicleSnapshot.name, col1X, y);
  fieldRow("Category", booking.vehicleSnapshot.category, col2X, y);
  y += 34;
  fieldRow("Transmission", booking.vehicleSnapshot.transmission || "—", col1X, y);
  fieldRow("Number Plate", booking.vehicleSnapshot.plate || "Assigned at pickup", col2X, y);

  y += 45;
  doc.moveTo(50, y).lineTo(545, y).strokeColor("#E3E6EF").stroke();
  y += 20;

  sectionTitle("Renter", col1X, y);
  y += 18;
  fieldRow("Name", booking.userSnapshot.name || "—", col1X, y);
  fieldRow("Phone", booking.userSnapshot.phone, col2X, y);

  y += 50;
  doc.rect(50, y, 495, 130).fill("#F4F6FC");
  doc.fillColor(BRAND_BLUE).fontSize(10).font("Helvetica-Bold").text("PAYMENT SUMMARY", 70, y + 16, { characterSpacing: 0.5 });

  doc.fillColor(INK).fontSize(10).font("Helvetica");
  doc.text(`Base rental (${durationDays} day${durationDays > 1 ? "s" : ""} x Rs. ${booking.pricing.dailyRate})`, 70, y + 40);
  doc.text(money(booking.pricing.estimatedAmount), 0, y + 40, { align: "right", width: 525 });

  doc.fillColor(MUTED).fontSize(9).text("Refundable security deposit (collected at pickup, not charged now)", 70, y + 60, { width: 300 });
  doc.fillColor(INK).fontSize(10).text(money(booking.pricing.deposit), 0, y + 60, { align: "right", width: 525 });

  doc.moveTo(70, y + 88).lineTo(525, y + 88).strokeColor("#D6DBEA").stroke();
  doc.fillColor(BRAND_BLUE).fontSize(12).font("Helvetica-Bold").text("Total Paid", 70, y + 98);
  doc.text(money(booking.pricing.estimatedAmount), 0, y + 98, { align: "right", width: 525 });
  doc.fillColor(MUTED).fontSize(9).font("Helvetica").text(`Paid via ${booking.payment.method === "online" ? "Razorpay (Online)" : "Cash at shop"}`, 70, y + 116);

  y += 160;
  doc.fillColor(MUTED).fontSize(9).font("Helvetica").text(
    "Bring your original Driving Licence and Aadhaar card to the pickup counter. Arrive 10 minutes early to inspect the vehicle. " +
      "Show the Pickup OTP above to the shop owner to verify your identity and collect the keys.",
    50,
    y,
    { width: 495 },
  );

  doc.fillColor(MUTED).fontSize(8).text("ONNRENT Mobility Technologies Pvt. Ltd. - 24/7 Roadside Hotline: 1800-419-8356", 50, doc.page.height - 60, {
    width: 495,
    align: "center",
  });

  doc.end();
  return done;
}

module.exports = { buildBookingPdf };
