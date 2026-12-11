import bcrypt from 'bcryptjs'
import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../db/db.js'
import logger from '../utils/logger.js'

const router = Router()
const jwtSecret = process.env.JWT_SECRET ?? 'dev_secret_change_me'

router.post('/srop-signup', async (req, res) => {
  const { name, email, password, number } = req.body as {
    name?: string
    email?: string
    password?: string
    number?: string
  }

  if (!name || !email || !password) {
    res.status(400).json({ message: 'Name, email and password are required' })
    return
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } })

    if (existing) {
      res.status(409).json({ message: 'User already exists' })
      return
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: number ?? null,
        password: await bcrypt.hash(password, 10),
      },
    })

    const token = jwt.sign({ userId: user.id, email: user.email }, jwtSecret, {
      expiresIn: '1d',
    })

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
    })
  } catch (error) {
    logger.error(
      `Signup failed: ${error instanceof Error ? error.message : error}`
    )
    res.status(500).json({ message: 'Signup failed' })
  }
})

router.post('/srop-login', async (req, res) => {
  const { email, password } = req.body as {
    email?: string
    password?: string
  }

  if (!email || !password) {
    res.status(400).json({ message: 'Email and password are required' })
    return
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ message: 'Invalid credentials' })
      return
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, jwtSecret, {
      expiresIn: '1d',
    })

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
    })
  } catch (error) {
    logger.error(
      `Login failed: ${error instanceof Error ? error.message : error}`
    )
    res.status(500).json({ message: 'Login failed' })
  }
})

export default router
