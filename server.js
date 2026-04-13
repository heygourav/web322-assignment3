/*********************************************************************************
* WEB322 – Assignment Project
*********************************************************************************/

const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const session = require("express-session");
const MongoStore = require("connect-mongo"); // ✅ ONLY ONCE
const expressLayouts = require("express-ejs-layouts");
const mongoose = require("mongoose");
require("dotenv").config();

const generalController = require("./controllers/generalController");
const mealkitsController = require("./controllers/mealkitsController");
const loadDataController = require("./controllers/loadDataController");

const app = express();
const HTTP_PORT = process.env.PORT || 8080;

// ✅ MongoDB Connection
mongoose.connect(process.env.MONGO_CONNECTION_STRING)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB Error:", err));

// ✅ View Engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);

// ✅ Middleware
app.use(express.static(path.join(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: true }));

// ✅ VERY IMPORTANT for Vercel
app.set("trust proxy", 1);

// ✅ Session with MongoDB (Vercel compatible)
app.use(session({
  secret: process.env.SESSION_SECRET || "web322secret",
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_CONNECTION_STRING,
    collectionName: "sessions"
  }),
  cookie: {
    secure: true,        // required for Vercel (https)
    maxAge: 1000 * 60 * 60 * 24 // 1 day
  }
}));

// ✅ Make user available in views
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// ✅ Routes
app.use("/", generalController);
app.use("/mealkits", mealkitsController);
app.use("/load-data", loadDataController);

// ✅ 404 Page
app.use((req, res) => {
  res.status(404).render("general/error", {
    statusCode: 404,
    errorMessage: "Page not found"
  });
});

// ✅ Start server
if (process.env.NODE_ENV !== "production") {
  app.listen(HTTP_PORT, () => {
    console.log(`Server running on port ${HTTP_PORT}`);
  });
}

module.exports = app;