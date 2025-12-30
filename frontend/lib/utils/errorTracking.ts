// Error logging and tracking

export interface ErrorLog {
  timestamp: string;
  source: string;
  errorType: string;
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
}

class ErrorTracker {
  logError(
    source: string,
    error: Error | string,
    context?: Record<string, unknown>
  ): void {
    const errorLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      source,
      errorType: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      context,
    };

    const contextStr = context ? `\nContext: ${JSON.stringify(context, null, 2)}` : '';

    console.error(
      `[ERROR] ${source} - ${errorLog.errorType}: ${errorLog.message}${contextStr}`,
      error instanceof Error && error.stack ? `\nStack: ${error.stack}` : ''
    );

    this.sendToErrorService(errorLog);
  }

  logApiError(
    endpoint: string,
    method: string,
    statusCode?: number,
    error?: Error | string,
    requestData?: unknown
  ): void {
    this.logError('API', error || new Error('API request failed'), {
      endpoint,
      method,
      statusCode,
      requestData,
    });
  }

  private sendToErrorService(errorLog: ErrorLog): void {
    if (process.env.NODE_ENV !== 'production') {
      return;
    }

    console.log('[ErrorTracker] Would send to error service in production:', errorLog);
  }
}

export const errorTracker = new ErrorTracker();

export function logError(source: string, error: Error | string, context?: Record<string, unknown>) {
  errorTracker.logError(source, error, context);
}

export function logApiError(
  endpoint: string,
  method: string,
  statusCode?: number,
  error?: Error | string,
  requestData?: unknown
) {
  errorTracker.logApiError(endpoint, method, statusCode, error, requestData);
}
