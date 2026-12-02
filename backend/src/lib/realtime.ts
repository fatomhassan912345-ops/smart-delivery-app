import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { verifyAccessToken } from './jwt';
import type { TokenPayload } from './jwt';
import { prisma } from './prisma';

let io: Server | null = null;

export function initRealtime(server: HttpServer) {
  io = new Server(server, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error('UNAUTHENTICATED'));
    try {
      socket.data.user = verifyAccessToken(token);
      next();
    } catch {
      next(new Error('INVALID_TOKEN'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as TokenPayload;
    socket.join(`user:${user.sub}`);
    if (user.role === 'DRIVER') {
      socket.join('drivers');
    }

    // Join the room of an order you are part of, to receive its live updates
    socket.on('order:join', async (orderId: string, ack?: (ok: boolean) => void) => {
      try {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          select: {
            customerId: true,
            driverId: true,
            restaurant: { select: { ownerId: true } },
          },
        });
        const allowed =
          !!order &&
          (order.customerId === user.sub ||
            order.driverId === user.sub ||
            order.restaurant.ownerId === user.sub ||
            user.role === 'ADMIN');
        if (allowed) {
          socket.join(`order:${orderId}`);
        }
        ack?.(allowed);
      } catch {
        ack?.(false);
      }
    });
  });
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToDrivers(event: string, payload: unknown) {
  io?.to('drivers').emit(event, payload);
}

export function emitToOrder(orderId: string, event: string, payload: unknown) {
  io?.to(`order:${orderId}`).emit(event, payload);
}