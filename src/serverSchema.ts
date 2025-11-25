import { z } from "zod";

export const workerMessageSchema = z.object({
    requestType: z.enum(["HTTP"]),
    headers: z.any(),
    body: z.any(),
    url: z.string(),
});

export type WorkerMessageType = z.infer<typeof workerMessageSchema>;

export interface WorkerResponse {
    statusCode?: number;
    headers?: any;
    body?: any;
    errorCode?: number;
    error?: string;
}