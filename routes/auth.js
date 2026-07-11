const { Router } = require('express')
const User = require('../models/User')
const jwt = require('jsonwebtoken')
const auth = require('../middleware/auth')

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password required' })
  }

  const existing = await User.findOne({ email })
  if (existing) {
    return res.status(400).json({ message: 'Email already in use' })
  }

  const validRole = role === 'creator' ? 'creator' : 'supporter'
  const initialCredits = validRole === 'creator' ? 20 : 50

  const user = await User.create({ name, email, password, role: validRole, credits: initialCredits })

  const token = jwt.sign({ id: user._id }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '7d' })

  res.status(201).json({ token, user })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password required' })
  }

  const user = await User.findOne({ email })
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const token = jwt.sign({ id: user._id }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '7d' })

  res.json({ token, user })
})

router.get('/me', auth, async (req, res) => {
  res.json({ user: req.user })
})

module.exports = router
