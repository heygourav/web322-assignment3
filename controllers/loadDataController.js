const express = require("express");
const MealKit = require("../models/mealkitModel");
const { ensureClerk } = require("../middleware/auth");

const router = express.Router();

router.get("/mealkits", async (req, res) => {
  try {
    const existingCount = await MealKit.countDocuments();

    if (existingCount > 0) {
      return res.render("general/error", {
        statusCode: 200,
        errorMessage: "Meal kits have already been added to the database"
      });
    }

    await MealKit.insertMany([
      {
        title: "Chicken Alfredo",
        includes: "Chicken, Pasta, Alfredo Sauce",
        description: "Creamy pasta dish with grilled chicken and rich alfredo sauce.",
        category: "Dinner",
        price: 14.99,
        cookingTime: 30,
        servings: 2,
        imageUrl: "/uploads/default0.jpg",
        featuredMealKit: true
      },
      {
        title: "Beef Tacos",
        includes: "Ground Beef, Taco Shells, Salsa",
        description: "Classic taco night with seasoned beef and crunchy taco shells.",
        category: "Dinner",
        price: 13.99,
        cookingTime: 20,
        servings: 2,
        imageUrl: "/uploads/default2.jpg",
        featuredMealKit: true
      },
      {
        title: "Veggie Rice Bowl",
        includes: "Rice, Mixed Vegetables, Sauce",
        description: "Healthy and colorful bowl packed with vegetables and flavor.",
        category: "Lunch",
        price: 11.49,
        cookingTime: 15,
        servings: 1,
        imageUrl: "/uploads/default3.jpg",
        featuredMealKit: true
      },
      {
        title: "Caesar Wrap",
        includes: "Chicken, Lettuce, Wrap, Dressing",
        description: "A fresh lunch wrap with grilled chicken and caesar dressing.",
        category: "Lunch",
        price: 10.99,
        cookingTime: 10,
        servings: 1,
        imageUrl: "/uploads/default4.jpg",
        featuredMealKit: false
      },
      {
        title: "Salmon Plate",
        includes: "Salmon, Potatoes, Greens",
        description: "Fresh salmon served with roasted potatoes and greens.",
        category: "Dinner",
        price: 17.99,
        cookingTime: 25,
        servings: 2,
        imageUrl: "/uploads/default5.jpg",
        featuredMealKit: false
      },
      {
        title: "Pasta Primavera",
        includes: "Pasta, Vegetables, Herbs",
        description: "A bright pasta dish loaded with vegetables and herbs.",
        category: "Dinner",
        price: 12.99,
        cookingTime: 18,
        servings: 2,
        imageUrl: "/uploads/default6.jpg",
        featuredMealKit: false
      }
    ]);

    res.render("general/error", {
      statusCode: 200,
      errorMessage: "Added meal kits to the database"
    });
  } catch (err) {
    res.status(500).render("general/error", {
      statusCode: 500,
      errorMessage: "Unable to load meal kits."
    });
  }
});

module.exports = router;