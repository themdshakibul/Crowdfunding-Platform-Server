const { Router } = require('express')
const Contribution = require('../models/Contribution')
const Campaign = require('../models/Campaign')
const User = require('../models/User')
const auth = require('../middleware/auth')
const supporter = require('../middleware/supporter')
const creator = require('../middleware/creator')
const admin = require('../middleware/admin')

const router = Router()

router.post('/', auth, supporter, async (req, res) => {
  const { campaignId, amount } = req.body

  if (!campaignId || !amount || amount < 1) {
    return res.status(400).json({ message: 'Campaign ID and positive amount required' })
  }

  const campaign = await Campaign.findById(campaignId)
  if (!campaign) {
    return res.status(404).json({ message: 'Campaign not found' })
  }
  if (campaign.status !== 'approved') {
    return res.status(400).json({ message: 'Campaign is not yet approved' })
  }
  if (campaign.creator.toString() === req.user._id.toString()) {
    return res.status(400).json({ message: 'Cannot contribute to your own campaign' })
  }

  if (req.user.credits < amount) {
    return res.status(400).json({ message: 'Insufficient credits' })
  }

  req.user.credits -= amount
  await req.user.save()

  const contribution = await Contribution.create({
    campaign: campaignId,
    supporter: req.user._id,
    amount,
    status: 'pending'
  })

  res.status(201).json({ contribution, credits: req.user.credits })
})

router.get('/mine', auth, supporter, async (req, res) => {
  const page = parseInt(req.query.page) || 1
  const limit = parseInt(req.query.limit) || 10
  const skip = (page - 1) * limit

  const filter = { supporter: req.user._id }
  if (req.query.status) filter.status = req.query.status

  const [contributions, total] = await Promise.all([
    Contribution.find(filter)
      .populate('campaign', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Contribution.countDocuments(filter)
  ])

  res.json({ contributions, page, totalPages: Math.ceil(total / limit), total })
})

router.get('/campaign/:id', auth, creator, async (req, res) => {
  const campaign = await Campaign.findById(req.params.id)
  if (!campaign) {
    return res.status(404).json({ message: 'Campaign not found' })
  }
  if (campaign.creator.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not your campaign' })
  }

  const contributions = await Contribution.find({ campaign: req.params.id })
    .populate('supporter', 'name email')
    .sort({ createdAt: -1 })

  res.json({ contributions })
})

router.patch('/:id/status', auth, creator, async (req, res) => {
  const { status } = req.body
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be approved or rejected' })
  }

  const contribution = await Contribution.findById(req.params.id).populate('campaign')
  if (!contribution) {
    return res.status(404).json({ message: 'Contribution not found' })
  }
  if (contribution.campaign.creator.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Not your campaign' })
  }
  if (contribution.status !== 'pending') {
    return res.status(400).json({ message: 'Contribution already processed' })
  }

  if (status === 'rejected') {
    await User.findByIdAndUpdate(contribution.supporter, {
      $inc: { credits: contribution.amount }
    })
  }

  contribution.status = status
  await contribution.save()

  res.json({ contribution })
})

router.put('/:id', auth, admin, async (req, res) => {
  const { status } = req.body
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' })
  }

  const contribution = await Contribution.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  )
  if (!contribution) {
    return res.status(404).json({ message: 'Contribution not found' })
  }

  res.json({ contribution })
})

module.exports = router
