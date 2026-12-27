const { test } = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../middleware/errorHandler');

test('unexpected errors hide internal details and log the request ID', (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const res = {
    locals: { requestId: 'test-request' },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; }
  };
  errorHandler(new Error('private database connection details'), {}, res, () => {
    assert.fail('should respond with JSON');
  });
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: 'Internal Server Error' });
  const entry = JSON.parse(log.mock.calls[0].arguments[0]);
  assert.equal(entry.requestId, 'test-request');
  assert.equal(entry.message, 'private database connection details');
});

test('errors after headers have been sent delegate to Express', () => {
  const error = new Error('stream failure');
  let forwarded;
  errorHandler(error, {}, { headersSent: true }, (err) => { forwarded = err; });
  assert.equal(forwarded, error);
});
