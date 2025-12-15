const { PDFDocument } = require("pdf-lib");
const crypto = require("crypto");
const Audit = require("../models/audit");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");

const signPdf = async (req, res) => {
  try {
    const { pdfId, pdfBase64, signatureBase64, coordinates } = req.body;

    if (!pdfId || !pdfBase64 || !signatureBase64 || !coordinates) {
      return res.status(400).json({ error: "Missing required fields" });
    }

  
    const pdfBytes = Buffer.from(pdfBase64, "base64");

   
    const originalHash = crypto
      .createHash("sha256")
      .update(pdfBytes)
      .digest("hex");

   
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const page = pdfDoc.getPage(coordinates.page - 1);

    // PDF page dimensions
    const pageWidth = page.getWidth();
    const pageHeight = page.getHeight();

    // Convert signature image
    const signatureBytes = Buffer.from(signatureBase64, "base64");
    const signatureImage = await pdfDoc.embedPng(signatureBytes);

    const { x, y, width, height } = coordinates;

    // Transform y coordinate from top-left (browser) to bottom-left (PDF)
    const pdfY = pageHeight - y - height;

    // Contain the signature within the box while preserving aspect ratio
    const sigDims = signatureImage.scale(1);
    const sigWidth = sigDims.width;
    const sigHeight = sigDims.height;

    const boxAspect = width / height;
    const sigAspect = sigWidth / sigHeight;

    let drawWidth = width;
    let drawHeight = height;
    let offsetX = 0;
    let offsetY = 0;

    if (sigAspect > boxAspect) {
      // Image is wider than box → fit width
      drawWidth = width;
      drawHeight = width / sigAspect;
      offsetY = (height - drawHeight) / 2;
    } else {
      // Image is taller than box → fit height
      drawHeight = height;
      drawWidth = height * sigAspect;
      offsetX = (width - drawWidth) / 2;
    }

    // Draw signature
    page.drawImage(signatureImage, {
      x: x + offsetX,
      y: pdfY + offsetY,
      width: drawWidth,
      height: drawHeight,
    });

    // Save signed PDF
    const signedPdfBytes = await pdfDoc.save();

    // Upload to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: "raw", folder: "signed_pdfs" },
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
      streamifier.createReadStream(signedPdfBytes).pipe(stream);
    });

    // Signed PDF hash
    const signedHash = crypto
      .createHash("sha256")
      .update(signedPdfBytes)
      .digest("hex");

    // Save audit record
    await Audit.create({
      pdfId,
      originalHash,
      signedHash,
    });

    return res.json({
      success: true,
      message: "PDF signed successfully",
      signedPdfUrl: uploadResult.secure_url,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to sign PDF" });
  }
};

module.exports = { signPdf };

