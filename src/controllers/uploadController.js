const crypto = require('crypto')
const { isConfigured, uploadBuffer } = require('../config/bunny')

// Maps the uploaded file's MIME type to a safe file extension. Bunny
// Storage is a dumb object store — it serves whatever extension you
// give the path, so getting this right matters for browsers that sniff
// by extension (and for the CDN's Content-Type header on delivery).
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
  'image/heic': 'heic',
}

// POST /api/upload
// multipart/form-data with field name "file". Streams the buffer
// (held in memory by multer) straight to Bunny Storage under
// `uploads/<yyyy>/<mm>/<random>.<ext>` and returns the CDN URL the
// admin panel then stores on the product.
exports.uploadOne = async (req, res) => {
  if (!isConfigured()) {
    return res
      .status(500)
      .json({ message: 'Bunny Storage is not configured on the server' })
  }
  if (!req.file) {
    return res.status(400).json({ message: 'No file provided (field: "file")' })
  }

  const mime = req.file.mimetype || 'application/octet-stream'
  const ext = MIME_TO_EXT[mime] || 'bin'
  const now = new Date()
  const yyyy = String(now.getUTCFullYear())
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const id = crypto.randomBytes(12).toString('hex')
  const path = `uploads/${yyyy}/${mm}/${id}.${ext}`

  try {
    const url = await uploadBuffer(path, req.file.buffer, mime)
    return res.json({
      url,
      path,
      bytes: req.file.size,
      format: ext,
    })
  } catch (err) {
    const status = err?.response?.status
    const message = err?.response?.data?.Message || err?.message || 'Upload failed'
    return res.status(status && status >= 400 && status < 600 ? 502 : 502).json({ message })
  }
}
