import type { IncomingMessage, ServerResponse } from 'node:http'

export function isChatRequest(url: string | undefined): boolean
export function handleChat(req: IncomingMessage, res: ServerResponse): Promise<void>
