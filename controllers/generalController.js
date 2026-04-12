const express = require("express");
const bcrypt = require("bcryptjs");

const User = require("../models/userModel");
const MealKit = require("../models/mealkitModel");
const { ensureCustomer } = require("../middleware/auth");
const { sendOrderEmail } = require("../modules/mail-service");

const router = express.Router();

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,12}$/.test(password);
}

router.get("/", async (req, res) => {
  try {
    const featured = await MealKit.find({ featuredMealKit: true }).sort({ title: 1 });
    res.render("general/home", { featured });
  } catch (err) {
    console.log("Home page error:", err);
    res.render("general/home", { featured: [] });
  }
});

router.get("/sign-up", (req, res) => {
  res.render("general/sign-up", {
    errors: [],
    formData: {}
  });
});

router.post("/sign-up", async (req, res) => {
  const { firstName, lastName, email, password } = req.body;
  let errors = [];

  if (!firstName || !lastName || !email || !password) {
    errors.push("All fields are required.");
  }

  if (email && !validateEmail(email)) {
    errors.push("Please enter a valid email address.");
  }

  if (password && !validatePassword(password)) {
    errors.push("Password must be 8-12 characters and include uppercase, lowercase, number, and symbol.");
  }

  if (errors.length > 0) {
    return res.render("general/sign-up", {
      errors,
      formData: req.body
    });
  }

  try {
    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.render("general/sign-up", {
        errors: ["This email is already registered."],
        formData: req.body
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      firstName,
      lastName,
      email: email.toLowerCase(),
      password: hashedPassword
    });

    res.redirect("/welcome");
  } catch (err) {
    console.log("Registration error:", err);
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Something went wrong during registration."
    });
  }
});

router.get("/log-in", (req, res) => {
  res.render("general/log-in", {
    errors: [],
    formData: {}
  });
});

router.post("/log-in", async (req, res) => {
  const { email, password, role } = req.body;
  let errors = [];

  if (!email || !password || !role) {
    errors.push("Email, password, and role are required.");
  }

  if (errors.length > 0) {
    return res.render("general/log-in", {
      errors,
      formData: req.body
    });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.render("general/log-in", {
        errors: ["Sorry, you entered an invalid email and/or password."],
        formData: req.body
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.render("general/log-in", {
        errors: ["Sorry, you entered an invalid email and/or password."],
        formData: req.body
      });
    }

    req.session.user = {
      id: user._id.toString(),
      firstName: user.firstName,
      email: user.email,
      role: role
    };

    if (role === "clerk") {
      return res.redirect("/mealkits/list");
    }

    return res.redirect("/cart");
  } catch (err) {
    console.log("Login error:", err);
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Something went wrong during login."
    });
  }
});

router.get("/welcome", (req, res) => {
  res.render("general/welcome", {
    message: "Welcome to FreshFork!"
  });
});

router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/log-in");
  });
});

router.get("/cart", ensureCustomer, (req, res) => {
  const cart = req.session.cart || [];
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.10;
  const grandTotal = subtotal + tax;

  res.render("general/cart", {
    cart,
    subtotal,
    tax,
    grandTotal
  });
});

router.post("/cart/add/:id", ensureCustomer, async (req, res) => {
  try {
    const mealkit = await MealKit.findById(req.params.id);

    if (!mealkit) {
      return res.status(404).render("general/error", {
        statusCode: 404,
        errorMessage: "Meal kit not found."
      });
    }

    if (!req.session.cart) {
      req.session.cart = [];
    }

    const existingItem = req.session.cart.find(item => item.mealkitId === req.params.id);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      req.session.cart.push({
        mealkitId: req.params.id,
        title: mealkit.title,
        includes: mealkit.includes,
        imageUrl: mealkit.imageUrl,
        price: mealkit.price,
        quantity: 1
      });
    }

    res.redirect("/cart");
  } catch (err) {
    console.log("Add to cart error:", err);
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to add item to cart."
    });
  }
});

router.post("/cart/update/:id", ensureCustomer, (req, res) => {
  const quantity = Number(req.body.quantity);
  const cart = req.session.cart || [];

  const item = cart.find(i => i.mealkitId === req.params.id);
  if (item && quantity > 0) {
    item.quantity = quantity;
  }

  res.redirect("/cart");
});

router.post("/cart/remove/:id", ensureCustomer, (req, res) => {
  req.session.cart = (req.session.cart || []).filter(item => item.mealkitId !== req.params.id);
  res.redirect("/cart");
});

router.post("/cart/place-order", ensureCustomer, async (req, res) => {
  const cart = req.session.cart || [];

  if (cart.length === 0) {
    return res.redirect("/cart");
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.10;
  const grandTotal = subtotal + tax;

  let orderHtml = `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2 style="color: #2c7a7b;">FreshFork Order Confirmation 🥗</h2>
      <p>Hi ${req.session.user.firstName},</p>
      <p>Your order has been placed successfully.</p>
      <ul>
  `;

  cart.forEach(item => {
    orderHtml += `
      <li style="margin-bottom: 12px;">
        <strong>${item.title}</strong><br>
        ${item.includes}<br>
        $${item.price.toFixed(2)} x ${item.quantity} = $${(item.price * item.quantity).toFixed(2)}
      </li>
    `;
  });

  orderHtml += `
      </ul>
      <hr>
      <p><strong>Subtotal:</strong> $${subtotal.toFixed(2)}</p>
      <p><strong>Tax:</strong> $${tax.toFixed(2)}</p>
      <h3>Total: $${grandTotal.toFixed(2)}</h3>
    </div>
  `;

  try {
    await sendOrderEmail(
      req.session.user.email,
      "FreshFork Order Confirmation 🥗",
      orderHtml
    );

    req.session.cart = [];

    res.render("general/welcome", {
      message: "Order placed successfully! Check your email."
    });
  } catch (err) {
    console.log("Place order error:", err);
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to place order."
    });
  }
});

module.exports = router;