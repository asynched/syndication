export class HttpException extends Error {
  constructor(
    message: string,
    private readonly statusCode: number,
    private readonly data?: any,
  ) {
    super(message);
  }

  toResponse(): Response {
    return Response.json(
      {
        message: this.message,
        statusCode: this.statusCode,
        data: this.data,
      },
      {
        status: this.statusCode,
      },
    );
  }
}

export class EnvironmentNotSetException extends Error {
  constructor(variable: string) {
    super(`Environment variable not set: '${variable}'`);
  }
}
