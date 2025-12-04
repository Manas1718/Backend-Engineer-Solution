import app from './app';
import { initializeDatabase, closeDatabase } from './database';

const PORT = process.env.PORT || 3000;

// Initialize database
initializeDatabase();

// Start server
const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('Shutting down gracefully...');
    server.close(() => {
        closeDatabase();
        process.exit(0);
    });
});
