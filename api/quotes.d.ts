import type { IncomingMessage, ServerResponse } from 'node:http';

export function fetchYahooChart(symbol: string, range?: string, interval?: string): Promise<unknown>;
export function fetchYahooFundamentals(symbol: string): Promise<unknown>;
export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void>;
