import { Request, Response, NextFunction } from 'express';
import { ReportService } from '../services/ReportService';

export class ReportController {
    private reportService: ReportService;

    constructor() {
        this.reportService = new ReportService();
    }

    getRoomUtilization = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const from = req.query.from as string;
            const to = req.query.to as string;

            if (!from || !to) {
                res.status(400).json({
                    error: 'ValidationError',
                    message: 'from and to query parameters are required'
                });
                return;
            }

            const utilizations = this.reportService.getRoomUtilization(from, to);
            res.json(utilizations);
        } catch (error) {
            next(error);
        }
    };
}
