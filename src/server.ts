import { consumeLastCapturedError, describeError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

const startHandler = createStartHandler({
  defaultStreamHandler,
});

export default {
  async fetch(request: Request): Promise<Response> {
    try {
      return await startHandler(request);
    } catch (error) {
      const captured = consumeLastCapturedError() ?? error;
      console.error("[SSR Error]", describeError(captured));
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
  },
};
