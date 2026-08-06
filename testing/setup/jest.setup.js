'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env.test') });

jest.retryTimes ? jest.retryTimes(0) : null;

expect.extend({
  toBeSuccessResponse(received) {
    const pass = received && received.data && received.data.success === true;
    return {
      pass,
      message: () =>
        `expected response body ${JSON.stringify(received && received.data)} to have success: true`,
    };
  },
  toBeErrorResponse(received) {
    const pass = received && received.data && received.data.success === false;
    return {
      pass,
      message: () =>
        `expected response body ${JSON.stringify(received && received.data)} to have success: false`,
    };
  },
});
