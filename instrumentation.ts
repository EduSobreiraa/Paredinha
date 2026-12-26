export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { expireOrders } = await import('./lib/expiry')
    setInterval(() => expireOrders().catch(console.error), 30_000).unref()
  }
}
