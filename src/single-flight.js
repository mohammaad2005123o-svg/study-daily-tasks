/**
 * Prevent duplicate execution of an asynchronous user action while its first
 * invocation is still pending. The lock is released on both success and error.
 */
export function createSingleFlight() {
  let inFlight = false;

  return async function runSingleFlight(operation) {
    if (inFlight) return false;
    inFlight = true;
    try {
      return await operation();
    } finally {
      inFlight = false;
    }
  };
}
