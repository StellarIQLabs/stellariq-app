/** Shared primitives: pagination, API envelopes and WebSocket events. */

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

/** Envelope for events pushed over the `/ws` gateway. */
export interface WsEvent<TType extends string = string, TPayload = unknown> {
  type: TType;
  timestamp: number;
  payload: TPayload;
}
