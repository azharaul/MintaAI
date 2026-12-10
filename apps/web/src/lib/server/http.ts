import { NextResponse } from 'next/server';
import { CoreServiceError } from '@mintaai/core';
import { PathSecurityError, type SafeErrorResponse } from '@mintaai/shared';

export function handleApiError(err: unknown): NextResponse<SafeErrorResponse> {
  if (err instanceof CoreServiceError) {
    return NextResponse.json(err.toSafeResponse(), { status: err.statusCode });
  }

  if (err instanceof PathSecurityError) {
    return NextResponse.json(
      {
        code: err.code,
        message: err.message,
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  if (err instanceof SyntaxError) {
    return NextResponse.json(
      {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON',
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected internal error occurred',
      statusCode: 500,
    },
    { status: 500 },
  );
}
