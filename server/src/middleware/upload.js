const multer = require('multer');
const { httpError } = require('../utils/http');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    file.mimetype === 'application/pdf' ? cb(null, true) : cb(httpError(415, 'Only PDF files are allowed')),
});
module.exports = upload.single('file');
