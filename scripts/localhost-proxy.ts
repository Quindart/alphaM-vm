import { connect, createServer } from 'node:net';

const PORT = 5173;
const target = process.argv[2];
if (!target) throw new Error('Thiếu IP máy ảo');

createServer((client) => {
  const upstream = connect(3000, target);
  const close = () => {
    client.destroy();
    upstream.destroy();
  };
  client.on('error', close);
  upstream.on('error', close);
  client.pipe(upstream).pipe(client);
}).listen(PORT, 'localhost', () => console.log(`http://localhost:${PORT} → ${target}:3000. Ctrl+C để dừng.`));
