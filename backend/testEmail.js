require("dotenv").config();

const {
    verifyEmailConnection,
    sendEmail
} = require("./utils/emailService");

async function testEmail() {
    try {
        console.log("Checking Gmail connection...");

        await verifyEmailConnection();

        console.log("Sending test email...");

        await sendEmail({
            to: process.env.MAIL_USER,
            subject: "MY STORE - Test Email",
            text: "Congratulations! Your MY STORE email notification system is working.",
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h1 style="color: #008f87;">MY STORE</h1>
                    <h2>Email system working!</h2>
                    <p>Your MY STORE backend successfully sent its first email.</p>
                    <p>Order email notifications are ready for the next step.</p>
                </div>
            `
        });

        console.log("Test email sent successfully!");

    } catch (error) {
        console.error("Email test failed:", error.message);
    }
}

testEmail();