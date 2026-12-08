import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as auth from '../controllers/auth.js';
import * as events from '../controllers/events.js';
import * as reservations from '../controllers/reservations.js';
import * as infra from '../controllers/infra.js';

export const apiRouter = Router();

apiRouter.get('/auth/demo-users', auth.listDemoUsers);
apiRouter.post('/auth/demo', auth.demoSignIn);
apiRouter.get('/auth/me', requireAuth, auth.currentUser);
apiRouter.post('/auth/logout', auth.logout);

apiRouter.get('/events', events.listEvents);
apiRouter.get('/events/:id', events.getEvent);
apiRouter.get('/events/:id/seats', events.getEventSeats);

apiRouter.post('/reservations', requireAuth, reservations.createReservation);
apiRouter.get('/reservations/me', requireAuth, reservations.myReservations);

apiRouter.get('/instance', infra.instance);

export const healthRouter = Router();
healthRouter.get('/health', infra.health);
healthRouter.get('/health/db', infra.healthDb);
