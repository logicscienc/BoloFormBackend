const mongoose = require("mongoose");

const auditSchema = new mongoose.Schema(
  {
    pdfId: {
      type: String,
      required: true,
    },
    originalHash: {
      type: String,
      required: true,
    },
    signedHash: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: "pdf_audits",
  }
);

const Audit = mongoose.model("Audit", auditSchema);
module.exports = Audit;
