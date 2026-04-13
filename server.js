/*********************************************************************************
* WEB322 – Assignment Project
* I declare that this assignment is my own work in accordance with Seneca Academic Policy.
* No part of this assignment has been copied manually or electronically from any other source
* (including web sites) or distributed to other students.
*
* Name: Your Name
* Student ID: Your Student ID
* Date: April 9, 2026
*
*********************************************************************************/

const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const expressLayouts = require("express-ejs-layouts");
const mongoose = require("mongoose");
require("dotenv").config();

const generalController = require("./controllers/generalController");
const mealkitsController = require("./controllers/mealkitsController");
const loadDataController = require("./controllers/loadDataController");

const app = express();
const HTTP_PORT = process.env.PORT || 8080;

mongoose.connect(process.env.MONGO_CONNECTION_STRING)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB Error:", err));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);

app.use(express.static(path.join(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: true }));

app.set("trust proxy", 1);

const MongoStore = require("connect-mongo");

app.set("trust proxy", 1);

app.use(session({
  secret: process.env.SESSION_SECRET || "web322secret",
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_CONNECTION_STRING,
    collectionName: "sessions"
  }),
  cookie: {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24
  }
}));
  store: MongoStore.create({
    mongoUrl: process.env.MONGO_CONNECTION_STRING,
    collectionName: "sessions"
  }),
  cookie: {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24
  }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

app.use("/", generalController);
app.use("/mealkits", mealkitsController);
app.use("/load-data", loadDataController);

app.use((req, res) => {
  res.status(404).render("general/error", {
    statusCode: 404,
    errorMessage: "Page not found"
  });
});

app.listen(HTTP_PORT, () => {
  console.log(`Server running on port ${HTTP_PORT}`);
});