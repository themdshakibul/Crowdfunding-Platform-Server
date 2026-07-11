require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const errorHandler = require('./middleware/errorHandler')
const authRoutes = require('./routes/auth')
const campaignRoutes = require('./routes/campaigns')
const contributionRoutes = require('./routes/contributions')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())

mongoose.connect(process.env.DB_URL)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/campaigns', campaignRoutes)
app.use('/api/contributions', contributionRoutes)

app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
