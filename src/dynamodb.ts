import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
export const dynamodb = DynamoDBDocumentClient.from(client);

export const tableName = process.env.PERSON_TABLE_NAME;

if (!tableName) {
    throw new Error("PERSON_TABLE_NAME must be configured");
}
