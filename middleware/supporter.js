const supporter = (req, res, next) => {
  if (req.user.role !== 'supporter') {
    return res.status(403).json({ message: 'Supporter access required' })
  }
  next()
}

module.exports = supporter
