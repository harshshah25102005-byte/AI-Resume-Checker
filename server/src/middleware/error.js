const multer = require('multer');
module.exports = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const big = err.code === 'LIMIT_FILE_SIZE';
    return res.status(big ? 413 : 400).json({ error: big ? 'File is larger than the 5MB limit' : 'Upload failed. Send one PDF in the "file" field.' });
  }
  if (err.code === 11000) return res.status(409).json({ error: 'That already exists' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on our side' : err.message });
};
