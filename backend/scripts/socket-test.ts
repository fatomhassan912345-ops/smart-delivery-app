import { io } from 'socket.io-client';

const base = 'http://localhost:3000';
const email = process.argv[2] ?? 'customer1@example.com';

const response = await fetch(`${base}/api/v1/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password: 'Test1234' }),
});
const json = (await response.json()) as { data: { accessToken: string } };

const socket = io(base, { auth: { token: json.data.accessToken } });
socket.on('connect', () => console.log(`[${email}] connected`));
socket.on('connect_error', (e) => console.log('connect_error:', e.message));
socket.onAny((event, payload) => console.log(`[${email}]`, event, JSON.stringify(payload)));