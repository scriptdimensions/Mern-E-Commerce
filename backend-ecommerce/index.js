import express from "express";
import "./src/db/config.js";
import Product from "./src/db/models/Product.js";
import User from "./src/db/models/User.js";
import Cart from "./src/db/models/Cart.js";
import bodyParser from "body-parser";
import cors from "cors";
import path from "path";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { upload } from "./src/middlewares/multer.middleware.js";
import { jwtAuth } from "./src/middlewares/jwtAuth.middleware.js";
import errorHandler from "./src/middlewares/error.middleware.js";
import AppError from "./src/utils/AppError.js";

import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static("src"));
// Get the current directory name
const __dirname = path.dirname(new URL(import.meta.url).pathname);

// Serve static files from the uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(bodyParser.json());
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.get("/products", async (req, res) => {
  try {
    let product = await Product.find().lean();
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: "no product" });
  }
});
app.get("/products/filter", async (req, res) => {
  try {
    const filter = req.query;
    const query = {};
    let pageNumber = parseInt(filter.page) || 1;
    const productsPerPage = parseInt(filter.limit) || 10; // limit to 10 products per page

    console.log(pageNumber);
    if (filter.brands) {
      const brands = filter.brands.split(","); // split the comma-separated string into an array
      query.brand = { $in: brands };
    }

    if (filter.categories) {
      const categories = filter.categories.split(","); // split the comma-separated string into an array
      query.category = { $in: categories };
    }
    const sortOption = {};
    if (filter.sortBy == "low") {
      sortOption = "low";
    } else if (filter.sortBy == "high") {
      sortOption = "high";
    }
    const products = await Product.find(query)
      .sort(sortOption)
      .skip((pageNumber - 1) * productsPerPage) // skip products based on page number
      .limit(productsPerPage) // limit to the number of products per page
      .lean(); // use lean() to reduce memory usage

    const totalProducts = await Product.countDocuments(query); // count total products matching the filter
    const totalPages = Math.ceil(totalProducts / productsPerPage); // calculate total pages
    res.json({
      products,
      metadata: {
        totalProducts,
        totalPages,
        currentPage: pageNumber,
        productsPerPage,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Failed to filter products" });
  }
});
app.get("/filtersData", async (req, res) => {
  try {
    const { category } = req.query;
    let brandQuery = {};
    if (category) {
      brandQuery = { category: category };
    }
    const uniqueBrands = await Product.distinct("brand", brandQuery);
    // Fetch unique categories
    const uniqueCategories = await Product.distinct("category");
    const filterMetadata = {
      brands: uniqueBrands,
      categories: uniqueCategories,
    };

    res.json(filterMetadata); // Send the combined object
  } catch (error) {
    console.log(error);
  }
});
// Route to handle register and file upload
app.post("/register", upload.single("image"), async (req, res) => {
  const { email, password } = req.body;
  try {
    const imagePath = req.file.filename;
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      email,
      password: hashedPassword,
      profilePicture: imagePath,
    });
    await newUser.save();
    res.json({ message: "User registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "register error" });
  }
});

app.post("/login", async (req, res) => {
  try {
    // 1. Extract login credentials securely
    const { email, password } = req.body;
    // 2. Validate input (optional, but recommended)
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Missing required fields (email and password)" });
    }

    // 3. Find user by email
    const user = await User.findOne({ email });
    // 4. Handle user not found scenario
    if (!user) {
      return res.status(401).json({ error: "wrong email" });
    }

    // 5. Securely verify password using bcrypt
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid pass2ord" });
    }

    // 6. Generate a JWT token (sign the token)
    const payload = { id: user._id }; // This is the data you'll store in the token
    const secret = process.env.JWT_SECRET; // Ensure you have a secret key for signing the token
    const token = jwt.sign(payload, secret, { expiresIn: "4h" }); // Token expires in 1 hour

    // 7. Send the token to the client
    res.json({
      message: "Login successful",
      token: token, // Send the token back to the client
      user: {
        email: user.email,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/profile", jwtAuth, async (req, res) => {
  try {
    // Access user data from the decoded token
    const userId = req.user.id; // Assuming the token contains an `id` field
    const user = await User.findById(userId); // Fetch user from database using ID
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({
      id: user.userId,
      email: user.email,
      img: `uploads/${user.profilePicture.replace(/\\/g, "/")}`,
    });
  } catch (error) {
    console.error("Error fetching profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});
app.post("/api/cart/add", jwtAuth, async (req, res) => {
  const { productId, quantity } = req.body; // Frontend se aane wala data
  const userId = req.user.id; // Authentication middleware se mili user ID
  try {
    // 2. Cart mein item dhoondhna
    let cart = await Cart.findOne({ userId, productId });
    if (cart) {
      cart.quantity += quantity;
      await cart.save();
      res
        .status(200)
        .json({ message: "Product quantity updated in cart.", cart });
    } else {
      cart = new Cart({
        userId,
        productId,
        quantity,
      });
      await cart.save();
      res.status(201).json({ message: "Product added to cart.", cart });
    }
  } catch (err) {}
});
app.get("/cartitems", jwtAuth, async (req, res) => {
  const userId = req.user.id;
  try {
    const cartItems = await Cart.find({ userId }).populate("productId");
    return res.status(200).json({ items: cartItems });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error." });
  }
});
app.delete("/api/cart/remove:id", jwtAuth, async (req, res) => {
  const Id = req.params.id;
  console.log(Id);
});
app.get("/error-test", (req, res, next) => {
  next(new AppError("Custom AppError: Something went wrong!", 400));
});
app.all("*", (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server`, 404));
});
app.use(errorHandler);

app.listen(process.env.PORT, () => {
  console.log(`🚀 Server running on http://localhost:${process.env.PORT}`);
});
