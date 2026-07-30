type ReviewBody = {
  coasterId?: unknown
  rating?: unknown
  seat?: unknown
  review?: unknown
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({ status: 'ok', message: 'The restraints are locked.' })
    }

    if (url.pathname === '/api/reviews' && request.method === 'POST') {
      const contentType = request.headers.get('content-type') ?? ''
      if (!contentType.includes('application/json')) {
        return json({ error: 'Expected application/json' }, 415)
      }

      const body = (await request.json()) as ReviewBody
      const valid =
        typeof body.coasterId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.coasterId) &&
        typeof body.rating === 'number' &&
        body.rating >= 1 &&
        body.rating <= 5 &&
        typeof body.seat === 'string' &&
        body.seat.length <= 80 &&
        (body.review === undefined ||
          (typeof body.review === 'string' && body.review.length <= 500))

      if (!valid) return json({ error: 'That hot take failed inspection.' }, 400)

      return json(
        {
          accepted: false,
          message: 'API boundary ready; Supabase persistence is the next iteration.',
        },
        501,
      )
    }

    return json({ error: 'Not found' }, 404)
  },
}
