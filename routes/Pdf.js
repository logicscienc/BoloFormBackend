const express = require("express");
const router = express.Router();
const { signPdf } = require("../controllers/Pdf");

// POST /api/pdf/sign
router.post("/sign", signPdf);

module.exports = router;
