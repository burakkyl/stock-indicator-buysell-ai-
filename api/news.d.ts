import type { IncomingMessage, ServerResponse } from 'node:http';

export function fetchServerNews(force?: boolean): Promise<Array<{
  source: string;
  title: string;
  summary: string;
  url?: string;
  time: number;
  forceTag?: string;
}>>;

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void>;
