export class AppError extends Error {
    constructor(
        public statusCode: number,
        public error: string,
        message: string
    ) {
        super(message);
        this.name = 'AppError';
    }
}

export class ValidationError extends AppError {
    constructor(message: string) {
        super(400, 'ValidationError', message);
        this.name = 'ValidationError';
    }
}

export class NotFoundError extends AppError {
    constructor(message: string) {
        super(404, 'NotFoundError', message);
        this.name = 'NotFoundError';
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, 'ConflictError', message);
        this.name = 'ConflictError';
    }
}
