import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import compression from 'compression'
import { errorHandler } from './middleware/errorHandler'
import authRoutes from './routes/auth.routes'
import playerRoutes from './routes/player.routes'
import tagRoutes from './routes/tag.routes'
import shareRoutes from './routes/share.routes'
import adminRoutes from './routes/admin.routes'
import adminAuthRoutes from './routes/adminAuth.routes'
import handRecordRoutes from './routes/handRecord.routes'

const app = express()

app.use(helmet())
app.use(cors({ origin: true, credentials: true }))
app.use(compression())
app.use(morgan('short'))
app.use(express.json())

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
)

app.use('/api/auth', authRoutes)
app.use('/api/admin-auth', adminAuthRoutes)
app.use('/api/players', playerRoutes)
app.use('/api/tags', tagRoutes)
app.use('/api/share', shareRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/hand-records', handRecordRoutes)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use(errorHandler)

export default app
