import Contact from "../models/contact.model.js";
import { sendContactEmail } from "../services/email.service.js";

const createContact = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    // 1. Check required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields.",
      });
    }

    // 2. Check email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // 3. Save contact message in MongoDB
    const newContact = await Contact.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || "",
      subject: subject.trim(),
      message: message.trim(),
    });

    // 4. Send email notification
    try {
      await sendContactEmail({
        name: newContact.name,
        email: newContact.email,
        phone: newContact.phone,
        subject: newContact.subject,
        message: newContact.message,
      });

      console.log("CONTACT EMAIL SENT SUCCESSFULLY");
    } catch (emailError) {
      console.error("CONTACT EMAIL ERROR:", emailError.message);
    }

    // 5. Send success response
    return res.status(201).json({
      success: true,
      message: "Your message has been submitted successfully!",
      contact: {
        id: newContact._id,
        name: newContact.name,
        email: newContact.email,
        subject: newContact.subject,
        status: newContact.status,
      },
    });

  } catch (error) {
    console.error("CONTACT ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while submitting your message.",
    });
  }
};

export default createContact;
