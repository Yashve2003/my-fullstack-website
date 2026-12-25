const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_APP_PASSWORD
    }
});

// CHECK GMAIL CONNECTION
async function verifyEmailConnection() {
    if (!process.env.MAIL_USER || !process.env.MAIL_APP_PASSWORD) {
        throw new Error("Gmail credentials are missing from .env");
    }

    await transporter.verify();

    console.log("Gmail email service connected successfully!");
}

// SEND EMAIL
async function sendEmail({ to, subject, text, html }) {
    if (!process.env.MAIL_USER || !process.env.MAIL_APP_PASSWORD) {
        throw new Error("Gmail credentials are missing from .env");
    }

    return await transporter.sendMail({
        from: `"MY STORE" <${process.env.MAIL_USER}>`,
        to,
        subject,
        text,
        html
    });
}

module.exports = {
    transporter,
    verifyEmailConnection,
    sendEmail
};