const creator = (req, res, next) => {
  if (req.user.role !== 'creator') {
    return res.status(403).json({ message: 'Creator access required' })
  }
  next()
}

module.exports = creator
