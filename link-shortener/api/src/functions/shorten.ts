import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import { TableClient } from "@azure/data-tables";
import { randomUUID } from "crypto";

const table = TableClient.fromConnectionString(
  process.env.STORAGE_CONNECTION!,
  "links",
  { allowInsecureConnection: true },
);

export async function shorten(
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> {
  let body: { url?: string };
  try {
    body = (await request.json()) as { url?: string };
  } catch {
    return { status: 400, jsonBody: { error: "body must be JSON" } };
  }

  if (!body.url) {
    return { status: 400, jsonBody: { error: "url is required" } };
  }

  let parsed: URL;
  try {
    parsed = new URL(body.url);
  } catch {
    return { status: 400, jsonBody: { error: "invalid URL" } };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      status: 400,
      jsonBody: { error: "url must start with http:// or https://" },
    };
  }

  const code = randomUUID().slice(0, 6);
  await table.createTable();
  await table.createEntity({
    partitionKey: "links",
    rowKey: code,
    url: parsed.href,
  });
  context.log(`Saved ${code} -> ${parsed.href}`);

  const shortUrl = `${new URL(request.url).origin}/api/${code}`;
  return { status: 201, jsonBody: { code, shortUrl } };

  //   context.log(`Http function processed request for url "${request.url}"`);

  //   const name = request.query.get("name") || (await request.text()) || "world";
  //   if (!name) {
  //     return { status: 400, jsonBody: { error: "empty url" } };
  //   }
  // some function to convert input into a hash, need to take care of clipping the hash inorder to handle collision
  //   const shortURL = short(name);

  //   return { status: 201,jsonBody: { url: shortURL } };
}
app.http("shorten", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: shorten,
});
