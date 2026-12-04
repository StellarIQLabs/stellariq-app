import type { FastifyInstance } from 'fastify';
import fastifyWebsocket from '@fastify/websocket';

const HEARTBEAT_MS = 30000;

/** Channels clients may subscribe to. Empty until live donation updates land. */
export const CHANNELS: ReadonlySet<string> = new Set<string>();

interface ClientMessage {
  action?: unknown;
  channel?: unknown;
}

function send(socket: { send: (data: string) => void }, payload: unknown): void {
  socket.send(JSON.stringify(payload));
}

/**
 * WebSocket gateway at `/ws`. Clients send JSON `{ action, channel }`
 * messages: `ping` answers with `pong`, and `subscribe`/`unsubscribe` accept
 * channels listed in CHANNELS. A protocol ping every 30 s keeps
 * load-balanced connections open, and every close clears its timer.
 */
export async function registerWsGateway(app: FastifyInstance): Promise<void> {
  await app.register(fastifyWebsocket);

  app.get('/ws', { websocket: true }, (socket) => {
    const subscriptions = new Set<string>();

    const heartbeat = setInterval(() => {
      const raw = socket as unknown as { ping?: () => void };
      raw.ping?.();
    }, HEARTBEAT_MS);

    socket.on('message', (raw: unknown) => {
      let message: ClientMessage;
      try {
        message = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        send(socket, { type: 'error', message: 'Message must be JSON.' });
        return;
      }
      if (message.action === 'ping') {
        send(socket, { type: 'pong', timestamp: Math.floor(Date.now() / 1000) });
        return;
      }
      if (message.action !== 'subscribe' && message.action !== 'unsubscribe') {
        send(socket, { type: 'error', message: 'Unknown action. Use subscribe|unsubscribe|ping.' });
        return;
      }
      if (typeof message.channel !== 'string' || !CHANNELS.has(message.channel)) {
        send(socket, { type: 'error', message: 'Unknown channel.' });
        return;
      }
      if (message.action === 'subscribe') {
        subscriptions.add(message.channel);
        send(socket, { type: 'subscribed', channel: message.channel });
      } else {
        subscriptions.delete(message.channel);
        send(socket, { type: 'unsubscribed', channel: message.channel });
      }
    });

    socket.on('close', () => {
      clearInterval(heartbeat);
    });

    socket.on('error', (err: unknown) => {
      app.log.error(err, 'websocket error');
    });
  });
}
