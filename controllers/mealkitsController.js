const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const MealKit = require("../models/mealkitModel");
const { ensureClerk } = require("../middleware/auth");

const router = express.Router();

const storage = multer.diskStorage({
  destination: "./public/uploads",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

function fileFilter(req, file, cb) {
  const allowedExtensions = /jpg|jpeg|png|gif/;
  const ext = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
  const mimeType = /^image\/(jpeg|jpg|png|gif)$/.test(file.mimetype);

  if (ext && mimeType) {
    cb(null, true);
  } else {
    cb(new Error("Only jpg, jpeg, png, and gif files are allowed."));
  }
}

const upload = multer({
  storage,
  fileFilter
});

router.get("/", async (req, res) => {
  try {
    const mealkits = await MealKit.find().sort({ category: 1, title: 1 });

    const groupedMealKits = {};
    mealkits.forEach(mealkit => {
      if (!groupedMealKits[mealkit.category]) {
        groupedMealKits[mealkit.category] = [];
      }
      groupedMealKits[mealkit.category].push(mealkit);
    });

    res.render("mealkits/on-the-menu", { groupedMealKits });
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to load meal kits."
    });
  }
});

router.get("/list", ensureClerk, async (req, res) => {
  try {
    const mealkits = await MealKit.find().sort({ title: 1 });
    res.render("mealkits/list", { mealkits });
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to load meal kit list."
    });
  }
});

router.get("/add", ensureClerk, (req, res) => {
  res.render("mealkits/add", {
    errors: [],
    formData: {}
  });
});

router.post("/add", ensureClerk, upload.single("imageUrl"), async (req, res) => {
  try {
    const { title, includes, description, category, price, cookingTime, servings } = req.body;
    const featuredMealKit = req.body.featuredMealKit === "on";
    let errors = [];

    if (!title || !includes || !description || !category || !price || !cookingTime || !servings || !req.file) {
      errors.push("All fields are required.");
    }

    if (Number(price) <= 0) errors.push("Price must be greater than 0.");
    if (Number(cookingTime) <= 0 || !Number.isInteger(Number(cookingTime))) errors.push("Cooking time must be a whole number greater than 0.");
    if (Number(servings) <= 0 || !Number.isInteger(Number(servings))) errors.push("Servings must be a whole number greater than 0.");

    if (errors.length > 0) {
      return res.render("mealkits/add", {
        errors,
        formData: req.body
      });
    }

    await MealKit.create({
      title,
      includes,
      description,
      category,
      price: Number(price),
      cookingTime: Number(cookingTime),
      servings: Number(servings),
      imageUrl: "/uploads/" + req.file.filename,
      featuredMealKit
    });

    res.redirect("/mealkits/list");
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: err.message || "Unable to add meal kit."
    });
  }
});

router.get("/edit/:id", ensureClerk, async (req, res) => {
  try {
    const mealkit = await MealKit.findById(req.params.id);

    if (!mealkit) {
      return res.status(404).render("general/error", {
        statusCode: 404,
        errorMessage: "Meal kit not found."
      });
    }

    res.render("mealkits/edit", {
      errors: [],
      mealkit
    });
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to load edit page."
    });
  }
});

router.post("/edit/:id", ensureClerk, upload.single("imageUrl"), async (req, res) => {
  try {
    const mealkit = await MealKit.findById(req.params.id);

    if (!mealkit) {
      return res.status(404).render("general/error", {
        statusCode: 404,
        errorMessage: "Meal kit not found."
      });
    }

    mealkit.title = req.body.title;
    mealkit.includes = req.body.includes;
    mealkit.description = req.body.description;
    mealkit.category = req.body.category;
    mealkit.price = Number(req.body.price);
    mealkit.cookingTime = Number(req.body.cookingTime);
    mealkit.servings = Number(req.body.servings);
    mealkit.featuredMealKit = req.body.featuredMealKit === "on";

    if (req.file) {
      const oldImagePath = path.join(__dirname, "../public", mealkit.imageUrl);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
      mealkit.imageUrl = "/uploads/" + req.file.filename;
    }

    await mealkit.save();
    res.redirect("/mealkits/list");
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: err.message || "Unable to edit meal kit."
    });
  }
});

router.get("/remove/:id", ensureClerk, async (req, res) => {
  try {
    const mealkit = await MealKit.findById(req.params.id);

    if (!mealkit) {
      return res.status(404).render("general/error", {
        statusCode: 404,
        errorMessage: "Meal kit not found."
      });
    }

    res.render("mealkits/remove", { mealkit });
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to load remove page."
    });
  }
});

router.post("/remove/:id", ensureClerk, async (req, res) => {
  try {
    const mealkit = await MealKit.findById(req.params.id);

    if (!mealkit) {
      return res.status(404).render("general/error", {
        statusCode: 404,
        errorMessage: "Meal kit not found."
      });
    }

    const imagePath = path.join(__dirname, "../public", mealkit.imageUrl);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    await MealKit.findByIdAndDelete(req.params.id);

    res.redirect("/mealkits/list");
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to remove meal kit."
    });
  }
});

module.exports = router;