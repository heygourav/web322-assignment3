const formData = require("form-data");
const Mailgun = require("mailgun.js");

let mg = null;

if (
  process.env.MAILGUN_API_KEY &&
  process.env.MAILGUN_DOMAIN &&
  process.env.MAILGUN_API_KEY !== "test" &&
  process.env.MAILGUN_DOMAIN !== "test"
) {
  const mailgun = new Mailgun(formData);
  mg = mailgun.client({
    username: "api",
    key: process.env.MAILGUN_API_KEY
  });
}

async function sendOrderEmail(to, subject, html) {
  try {
    if (!mg) {
      console.log("Mock order email sent to:", to);
      console.log("Subject:", subject);
      console.log("HTML:", html);
      return;
    }

    await mg.messages.create(process.env.MAILGUN_DOMAIN, {
      from: `FreshFork <mailgun@${process.env.MAILGUN_DOMAIN}>`,
      to: [to],
      subject,
      html
    });

    console.log("Order email sent successfully.");
  } catch (err) {
    console.log("Order email error:", err.message);
    throw err;
  }
}

module.exports = { sendOrderEmail };