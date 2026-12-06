import type { IncomingMessage, ServerResponse } from 'node:http'

export function isPlanRequest(url: string | undefined): boolean
export function handlePlan(req: IncomingMessage, res: ServerResponse): Promise<void>
