const { Router } = require('express')
const Campaign = require('../models/Campaign')
const auth = require('../middleware/auth')
const creator = require('../middleware/creator')
const admin = require('../middleware/admin')

const router = Router()

router.post('/', auth, creator, async (req, res) => {
  const { title, description, goal, image } = req.body
  if (!title || !description || !goal) {
    return res.status(400).json({ message: 'Title, description, and goal required' })
  }

  const campaign = await Campaign.create({
    title, description, goal, image: image || '',
    creator: req.user._id
  })
  res.status(201).json({ campaign })
})

router.get('/', auth, async (req, res) => {
  let filter = {}

  if (req.user.role === 'supporter') {
    filter.status = 'approved'
  } else if (req.user.role === 'creator') {
    filter.creator = req.user._id
  }

  const campaigns = await Campaign.find(filter).populate('creator', 'name email')
  res.json({ campaigns })
})

router.get('/:id', auth, async (req, res) => {
  const campaign = await Campaign.findById(req.params.id).populate('creator', 'name email')
  if (!campaign) {
    return res.status(404).json({ message: 'Campaign not found' })
  }

  if (req.user.role === 'supporter' && campaign.status !== 'approved') {
    return res.status(403).json({ message: 'Campaign not yet approved' })
  }
  if (req.user.role === 'creator' && campaign.creator._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not your campaign' })
  }

  res.json({ campaign })
})

router.put('/:id', auth, creator, async (req, res) => {
  const campaign = await Campaign.findById(req.params.id)
  if (!campaign) {
    return res.status(404).json({ message: 'Campaign not found' })
  }
  if (campaign.creator.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not your campaign' })
  }

  const { title, description, goal, image } = req.body
  if (title) campaign.title = title
  if (description) campaign.description = description
  if (goal) campaign.goal = goal
  if (image !== undefined) campaign.image = image

  await campaign.save()
  res.json({ campaign })
})

router.delete('/:id', auth, creator, async (req, res) => {
  const campaign = await Campaign.findById(req.params.id)
  if (!campaign) {
    return res.status(404).json({ message: 'Campaign not found' })
  }
  if (campaign.creator.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not your campaign' })
  }

  await campaign.deleteOne()
  res.json({ message: 'Campaign deleted' })
})

router.patch('/:id/status', auth, admin, async (req, res) => {
  const { status } = req.body
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be approved or rejected' })
  }

  const campaign = await Campaign.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  )
  if (!campaign) {
    return res.status(404).json({ message: 'Campaign not found' })
  }

  res.json({ campaign })
})

module.exports = router
