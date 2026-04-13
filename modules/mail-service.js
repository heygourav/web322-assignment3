const nodemailer = require("nodemailer");

let transporter = null;

if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
}

async function sendOrderEmail(to, subject, html) {
  try {
    if (!transporter) {
      console.log("Mock email (not actually sent)");
      console.log(to, subject);
      return;
    }

    await transporter.sendMail({
      from: `"FreshFork" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });

    console.log("✅ Email sent to:", to);
  } catch (err) {
    console.log("❌ Email error:", err.message);
  }
}

module.exports = { sendOrderEmail };