import express, { Application } from 'express';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app: Application = express();

// Middleware
app.use(express.json());

// Routes
app.use('/', routes);

// Error handling
app.use(errorHandler);

export default app;
