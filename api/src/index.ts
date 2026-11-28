import Fastify from 'fastify'

const app = Fastify({ logger: true })

app.get('/health', async () => ({
  status: 'ok',
  app: 'RestauManager API',
  version: '1.0.0'
}))

//start the server
const start = async () => {
  try {
    await app.listen({ port: 4000, host: '0.0.0.0' })
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

start()