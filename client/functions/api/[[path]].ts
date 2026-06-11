interface Env {
  API_ORIGIN: string
}

interface PagesFunctionContext {
  request: Request
  env: Env
  params: {
    path?: string | string[]
  }
}

export async function onRequest({ request, env, params }: PagesFunctionContext): Promise<Response> {
  const path = Array.isArray(params.path) ? params.path.join('/') : params.path || ''
  const incomingUrl = new URL(request.url)
  const targetUrl = new URL(`/api/${path}${incomingUrl.search}`, env.API_ORIGIN)
  const headers = new Headers(request.headers)

  headers.delete('host')
  headers.set('x-forwarded-host', incomingUrl.host)
  headers.set('x-forwarded-proto', incomingUrl.protocol.replace(':', ''))

  return fetch(new Request(targetUrl, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    redirect: 'manual',
  }))
}
