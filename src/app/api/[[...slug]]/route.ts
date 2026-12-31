import { IncomingMessage, ServerResponse } from "node:http";
import type { Socket } from "node:net";
import { Duplex } from "node:stream";
import { app } from "../../../../server/src/app";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

function buildNodeHeaders(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "transfer-encoding" || lower === "connection") return;
    result[lower] = value;
  });
  return result;
}

function appendResponseHeaders(target: Headers, nodeRes: ServerResponse, extraHeaders?: unknown) {
  const allHeaders = { ...nodeRes.getHeaders() };

  if (extraHeaders && typeof extraHeaders === "object" && !Array.isArray(extraHeaders)) {
    for (const [k, v] of Object.entries(extraHeaders as Record<string, unknown>)) {
      if (v !== undefined) {
        allHeaders[k.toLowerCase()] = v as string | string[] | number;
      }
    }
  }

  for (const [key, value] of Object.entries(allHeaders)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (lower === "transfer-encoding" || lower === "connection" || lower === "keep-alive") {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        target.append(key, String(item));
      }
    } else {
      target.set(key, String(value));
    }
  }
}

async function handleExpressRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  let bodyBuffer = Buffer.alloc(0);
  if (method !== "GET" && method !== "HEAD" && request.body) {
    bodyBuffer = Buffer.from(await request.arrayBuffer());
  }

  const headers = buildNodeHeaders(request.headers);
  if (method !== "GET" && method !== "HEAD") {
    headers["content-length"] = String(bodyBuffer.length);
  }

  const fakeSocket = new Duplex({
    read() {},
    write(_chunk, _encoding, callback) {
      callback();
    },
  }) as unknown as Socket & { encrypted?: boolean; remoteAddress?: string };
  fakeSocket.remoteAddress = headers["x-forwarded-for"]?.split(",")[0]?.trim() || "127.0.0.1";
  fakeSocket.encrypted = url.protocol === "https:";

  const nodeReq = new IncomingMessage(fakeSocket);
  nodeReq.method = method;
  nodeReq.url = `${url.pathname}${url.search}`;
  (nodeReq as IncomingMessage & { originalUrl?: string }).originalUrl = `${url.pathname}${url.search}`;
  nodeReq.headers = headers;
  nodeReq.httpVersion = "1.1";
  nodeReq.httpVersionMajor = 1;
  nodeReq.httpVersionMinor = 1;

  if (bodyBuffer.length > 0) {
    nodeReq.push(bodyBuffer);
  }
  nodeReq.push(null);

  return new Promise<Response>((resolve, reject) => {
    const nodeRes = new ServerResponse(nodeReq);
    const chunks: Buffer[] = [];
    let resolved = false;
    let headersSent = false;
    let ended = false;
    let writeHeadHeaders: unknown;

    Object.defineProperty(nodeRes, "headersSent", {
      get: () => headersSent,
      configurable: true,
    });

    Object.defineProperty(nodeRes, "writableEnded", {
      get: () => ended,
      configurable: true,
    });

    const finalize = () => {
      if (resolved) return;
      resolved = true;
      headersSent = true;
      ended = true;

      const status = nodeRes.statusCode || 200;
      const responseHeaders = new Headers();
      appendResponseHeaders(responseHeaders, nodeRes, writeHeadHeaders);

      const responseBody = Buffer.concat(chunks);
      const shouldOmitBody =
        method === "HEAD" || NULL_BODY_STATUSES.has(status) || responseBody.length === 0;

      if (!shouldOmitBody) {
        responseHeaders.set("content-length", String(responseBody.length));
      }

      nodeRes.emit("finish");
      resolve(
        new Response(shouldOmitBody ? null : responseBody, {
          status,
          statusText: nodeRes.statusMessage || undefined,
          headers: responseHeaders,
        })
      );
    };

    nodeRes.writeHead = function writeHeadOverride(
      statusCode: number,
      reasonOrHeaders?: unknown,
      maybeHeaders?: unknown
    ) {
      nodeRes.statusCode = statusCode;
      if (typeof reasonOrHeaders === "string") {
        nodeRes.statusMessage = reasonOrHeaders;
        writeHeadHeaders = maybeHeaders;
      } else {
        writeHeadHeaders = reasonOrHeaders;
      }
      headersSent = true;
      return nodeRes;
    } as typeof nodeRes.writeHead;

    nodeRes.write = function writeOverride(
      chunk: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void
    ) {
      headersSent = true;
      if (chunk !== undefined && chunk !== null) {
        const encoding = typeof encodingOrCb === "string" ? encodingOrCb : "utf8";
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding));
      }
      const callback = typeof encodingOrCb === "function" ? encodingOrCb : cb;
      if (callback) callback();
      return true;
    } as typeof nodeRes.write;

    nodeRes.end = function endOverride(
      chunk?: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void
    ) {
      if (typeof chunk === "function") {
        finalize();
        chunk();
        return nodeRes;
      }
      if (chunk !== undefined && chunk !== null) {
        const encoding = typeof encodingOrCb === "string" ? encodingOrCb : "utf8";
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding));
      }
      finalize();
      const callback = typeof encodingOrCb === "function" ? encodingOrCb : cb;
      if (callback) callback();
      return nodeRes;
    } as typeof nodeRes.end;

    nodeReq.on("error", (err) => {
      if (!resolved) {
        resolved = true;
        reject(err);
      }
    });

    try {
      app(nodeReq as unknown as Parameters<typeof app>[0], nodeRes as unknown as Parameters<typeof app>[1]);
    } catch (err) {
      if (!resolved) {
        resolved = true;
        reject(err);
      }
    }
  });
}

export async function GET(request: Request) {
  return handleExpressRequest(request);
}

export async function POST(request: Request) {
  return handleExpressRequest(request);
}

export async function PUT(request: Request) {
  return handleExpressRequest(request);
}

export async function PATCH(request: Request) {
  return handleExpressRequest(request);
}

export async function DELETE(request: Request) {
  return handleExpressRequest(request);
}

export async function OPTIONS(request: Request) {
  return handleExpressRequest(request);
}

export async function HEAD(request: Request) {
  return handleExpressRequest(request);
}
