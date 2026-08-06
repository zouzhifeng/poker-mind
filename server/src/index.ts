import { config } from './config'
import app from './app'
import { startAiAnalysisWorker, stopAiAnalysisWorker } from './services/aiAnalysis.service'

const server = app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`)
  void startAiAnalysisWorker().catch((error) => {
    console.error('Failed to start AI analysis worker:', error instanceof Error ? error.message : 'unknown error')
  })
})

function shutdown() {
  stopAiAnalysisWorker()
  server.close(() => process.exit(0))
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
