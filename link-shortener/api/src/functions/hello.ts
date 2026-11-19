import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";

export async function hello(
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> {
  context.log(`Http function processed request for url "${request.url}"`);

  const name = request.query.get("name") || (await request.text()) || "world";
  if (name.length > 50) {
    // const error = new Error("you send bad input");
    return {
      status: 400,
      jsonBody: { error: "name too long" },
    };
  }
  return {
    jsonBody: {
      message: `Hello, ${name}!`,
      time: `${new Date().toISOString()}`,
    },
  };
}

// app.http(...) registers; it doesn't call.
app.http("hello", {
  methods: ["GET", "POST"],
  authLevel: "anonymous",
  handler: hello,
});
