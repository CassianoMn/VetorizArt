import { traceImageData } from './tracer';
import type { WorkerRequest, WorkerResponse } from './types';

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, width, height, data, options } = event.data;
  try {
    const document = traceImageData({ width, height, data }, options);
    const response: WorkerResponse = { id, document };
    self.postMessage(response);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Falha inesperada durante a vetorização.';
    const response: WorkerResponse = { id, error: message };
    self.postMessage(response);
  }
};
