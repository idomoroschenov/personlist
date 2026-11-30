import type { APIGatewayProxyHandler } from "aws-lambda";
import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { Logger } from "@aws-lambda-powertools/logger";

import { dynamodb, tableName } from "./dynamodb";
import { jsonResponse } from "./response";

const logger = new Logger();


export const handler: APIGatewayProxyHandler = async (event) => {
    const requestId = event.requestContext.requestId;

    try {
        const response = await dynamodb.send(new ScanCommand({
            TableName: tableName,
        }));

        const persons = response.Items ?? [];

        logger.info("Persons retrieved successfully", {
            requestId,
            count: persons.length,
        });

        return jsonResponse(200, persons);
    } catch (error) {
        logger.error("Failed to retrieve persons", {
            requestId,
            errorName: error instanceof Error ? error.name : "UnknownError",
        });

        return jsonResponse(500, {
            message: "Failed to retrieve persons",
        });
    }
};
