const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
const { Pool } = require("pg");


const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "dailycart",
  password: "Srushti",
  port: 5432,
});

app.get("/products", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, c.name AS category
      FROM products p
      JOIN categories c ON p.category_id = c.id
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

let otpStore = {}; // temporary memory store

// EMAIL CONFIG (Use Gmail App Password)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "banesrushti20@gmail.com",
    pass: "kupvrycapitoxgso"
  }
});

// Generate OTP
app.post("/send-otp", async (req, res) => {

  const { email } = req.body;

  const otp = Math.floor(100000 + Math.random() * 900000);

  otpStore[email] = otp;

  await transporter.sendMail({
    from: "DailyCart",
    to: email,
    subject: "Your OTP Code",
    text: `Your DailyCart OTP is: ${otp}`
  });

  res.json({ message: "OTP sent" });
});

// Verify OTP
app.post("/verify-otp", (req, res) => {
  const { email, otp } = req.body;

  console.log("Stored OTP:", otpStore[email]);
  console.log("Entered OTP:", otp);

  if (otpStore[email] == otp) {
    delete otpStore[email];
    res.json({ success: true });
  } else {
    res.json({ success: false });
  }
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});

// ADD PRODUCT
app.post("/add-product", async (req, res) => {

  const {
    name,
    price,
    old_price,
    discount,
    rating,
    rating_count,
    pack_size,
    image_url,
    category_id
  } = req.body;

  try {
    await pool.query(
      `INSERT INTO products 
      (name, price, old_price, discount, rating, rating_count, pack_size, image_url, category_id) 
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        name,
        price,
        old_price,
        discount,
        rating,
        rating_count,
        pack_size,
        image_url,
        category_id
      ]
    );

    res.json({ message: "Product Added Successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding product");
  }
});


// DELETE PRODUCT
app.delete("/delete-product/:id", async (req, res) => {
  const id = req.params.id;

  try {
    await pool.query("DELETE FROM products WHERE id = $1", [id]);
    res.json({ message: "Product Deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error deleting product");
  }
});

app.post("/create-order", async (req, res) => {
  const { customer_email, customer_name, phone, address, items, total_amount } = req.body;

  try {
    await pool.query(
      `INSERT INTO orders 
      (customer_email, customer_name, phone, address, items, total_amount, status) 
      VALUES ($1,$2,$3,$4,$5,$6,'Pending')`,
      [
        customer_email,
        customer_name,
        phone,
        address,
        JSON.stringify(items),   // VERY IMPORTANT
        total_amount
      ]
    );

    res.json({ message: "Order Created" });

  } catch (err) {
    console.error(err);
    res.status(500).send("Error creating order");
  }
});

app.get("/orders", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM orders ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching orders");
  }
});

// UPDATE ORDER STATUS
app.put("/update-order-status/:id", async (req, res) => {

  const id = req.params.id;
  const { status } = req.body;

  try {
    await pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2",
      [status, id]
    );

    res.json({ message: "Status updated" });

  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating status");
  }
});

const path = require("path");

app.use(express.static(path.join(__dirname, "frontend")));

app.get("/my-orders/:email", async (req, res) => {
    const email = req.params.email;

    try {
        const result = await pool.query(
            "SELECT * FROM orders WHERE customer_email = $1 ORDER BY created_at DESC",
            [email]
        );

        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});