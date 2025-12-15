const express = require("express");
const app = express();

const pdfRoutes = require("./routes/Pdf");
const database = require("./config/database");
const cors = require("cors");
const fileUpload = require("express-fileupload");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();
const PORT = process.env.PORT || 4000;

// Database connect
database.connect();

// Middlewares
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use(
  cors({
     origin: ["http://localhost:3000", "https://bolo-form-smoky.vercel.app"],
    credentials: true,
  })
);

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp",
  })
);

// Cloudinary is already configured in its module
// Just import it where needed in controllers
// No need to call cloudinaryConnect() here

// Routes
app.use("/api/v1/pdf", pdfRoutes);

// Test route
app.get("/", (req, res) => {
  return res.json({
    success: true,
    message: "Your server is up and running....",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`App is running at ${PORT}`);
});






