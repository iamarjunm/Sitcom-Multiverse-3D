import net from 'node:net';

export function canListen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, host);
  });
}

export async function findAvailablePort(startPort = 3000, host = '127.0.0.1', maxTries = 100) {
  for (let i = 0; i < maxTries; i++) {
    const candidate = startPort + i;
    if (await canListen(candidate, host)) {
      return candidate;
    }
  }
  throw new Error(`No available port found in range ${startPort}-${startPort + maxTries - 1}`);
}
