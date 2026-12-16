import { type ArgumentsHost, HttpException, Logger } from '@nestjs/common';
import { ERROR_CODES } from '@tapdeck/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiException, ApiExceptionFilter, loggable, refusal } from '../src';

const respondTo = (exception: unknown) => {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = { switchToHttp: () => ({ getResponse: () => ({ status }) }) };
  new ApiExceptionFilter().catch(exception, host as unknown as ArgumentsHost);
  return { status: status.mock.calls[0], body: json.mock.calls[0]?.[0] as unknown };
};

describe('ApiExceptionFilter', () => {
  it('answers with the stable code and the details of the contract', () => {
    const error = new ApiException('RATE_LIMITED', 'Too many attempts', { retryAfterSeconds: 30 });

    expect(respondTo(error)).toEqual({
      status: [429],
      body: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts',
        details: { retryAfterSeconds: 30 },
      },
    });
  });

  it('gives a code to the errors of the framework', () => {
    expect(respondTo(new HttpException('Cannot GET /x', 404))).toMatchObject({
      status: [404],
      body: { code: 'NOT_FOUND' },
    });
  });

  it('never shows what happened inside the server', () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const { status, body } = respondTo(new Error('password of the database is 123'));

    expect(status).toEqual([500]);
    expect(body).toEqual({ code: 'INTERNAL_ERROR', message: 'Internal error' });
    expect(log).toHaveBeenCalledOnce();
  });
});

it('has an HTTP status for every code', () => {
  for (const code of ERROR_CODES) {
    expect(new ApiException(code, 'x').getStatus(), code).toBeGreaterThanOrEqual(400);
  }
});

it('carries the code to a refused socket', () => {
  expect(refusal('UNAUTHORIZED')).toMatchObject({ data: { code: 'UNAUTHORIZED' } });
});

describe('loggable', () => {
  it('leaves out the values of a failed query, and keeps its cause', () => {
    const error = Object.assign(
      new Error(
        'Failed query: insert into users values (?)\nparams: ana@example.com,$argon2id$hash',
      ),
      {
        query: 'insert into users values (?)',
        params: ['ana@example.com', '$argon2id$hash'],
        cause: new Error('database is asleep'),
      },
    );

    const text = loggable(error);

    expect(text).toContain('insert into users');
    expect(text).toContain('database is asleep');
    expect(text).not.toMatch(/ana@example|argon2id/);
  });

  it('shows where any other error came from', () => {
    expect(loggable(new Error('boom'))).toMatch(/boom\n\s+at /);
    expect(loggable('just a text')).toBe('just a text');
  });
});
