import type { APIGatewayProxyHandler } from "aws-lambda";
import { randomUUID } from "crypto";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { Logger } from "@aws-lambda-powertools/logger";

import { dynamodb, tableName } from "./dynamodb";
import { createPersonSchema, Person } from "./person";
import { jsonResponse } from "./response";


const logger = new Logger();

export const handler: APIGatewayProxyHandler = async (event) => {
    const requestId = event.requestContext.requestId;

    try {
        let body: unknown;

        try {
            const rawBody = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString("utf-8") : event.body ?? "";
            body = JSON.parse(rawBody);
        } catch {
            logger.warn("Invalid request body", { requestId });
            return jsonResponse(400, { message: "Invalid JSON request body" });
        }
        const result = createPersonSchema.safeParse(body);
        if (!result.success) {
            logger.warn("Person validation failed", { requestId });
            return jsonResponse(400, { message: "Validation failed", errors: result.error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message, })), });
        }
        const person: Person = {
            ...result.data,
            personId: randomUUID(),
            createdAt: new Date().toISOString(),
        };

        await dynamodb.send(new PutCommand({
            TableName: tableName,
            Item: person,
            ConditionExpression: "attribute_not_exists(personId)",
        }));
        logger.info("Person created successfully", { requestId });
        return jsonResponse(201, person);
    } catch (error) {
        logger.error("Failed to create a person", {
            requestId,
            errorName: error instanceof Error ? error.name : "UnknownError",
        });
        return jsonResponse(500, { message: "Failed to create a person" });
    }
};
