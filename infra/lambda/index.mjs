import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME;

const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  // HTTP API with JWT authorizer: claims are already verified by API Gateway
  const userId = event.requestContext.authorizer.jwt.claims.sub;
  const { routeKey, body } = event;
  const method = event.requestContext.http.method;
  const path = event.rawPath;

  try {
    if (method === "GET" && path === "/api/items") {
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: { ":pk": `USER#${userId}` },
      }));
      return json(200, res.Items ?? []);
    }

    if (method === "POST" && path === "/api/items") {
      const data = JSON.parse(body ?? "{}");
      if (!data.name || typeof data.name !== "string") {
        return json(400, { error: "name is required" });
      }
      const item = {
        pk: `USER#${userId}`,
        sk: `ITEM#${randomUUID()}`,
        name: data.name.slice(0, 200),
        createdAt: new Date().toISOString(),
      };
      await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));
      return json(201, item);
    }

    return json(404, { error: "not found" });
  } catch (err) {
    console.error(JSON.stringify({ routeKey, err: err.message }));
    return json(500, { error: "internal error" });
  }
};
