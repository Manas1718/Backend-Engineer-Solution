import { ValidationError } from './errors';

export function validateEmail(email: string): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        throw new ValidationError('Invalid email format');
    }
}

export function validateISO8601(dateString: string): void {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        throw new ValidationError(`Invalid ISO-8601 date format: ${dateString}`);
    }
}

export function validatePositiveInteger(value: number, fieldName: string): void {
    if (!Number.isInteger(value) || value <= 0) {
        throw new ValidationError(`${fieldName} must be a positive integer`);
    }
}

export function validateNonEmptyString(value: string, fieldName: string): void {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw new ValidationError(`${fieldName} must be a non-empty string`);
    }
}
