let tail = Promise.resolve();

/** Run async operations in call order while allowing later work after failures. */
export function createSerialQueue() {
  let queueTail = Promise.resolve();
  return function enqueue(operation) {
    const result = queueTail.then(operation, operation);
    queueTail = result.catch(() => {});
    return result;
  };
}
