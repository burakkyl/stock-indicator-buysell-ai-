import type { IncomingMessage, ServerResponse } from 'node:http';

export function translateBatch(texts: string[], target: string): Promise<string[]>;
export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void>;
