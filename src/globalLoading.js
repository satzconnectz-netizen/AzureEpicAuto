let activeOperations = 0;
const listeners = new Set();

function notify() {
  const loading = activeOperations > 0;
  listeners.forEach((listener) => listener(loading));
}

export function subscribeGlobalLoading(listener) {
  listeners.add(listener);
  listener(activeOperations > 0);
  return () => listeners.delete(listener);
}

export function isGlobalLoading() {
  return activeOperations > 0;
}

export function startGlobalLoading() {
  activeOperations += 1;
  notify();
}

export function stopGlobalLoading() {
  activeOperations = Math.max(0, activeOperations - 1);
  notify();
}

export async function runWithGlobalLoading(operation) {
  startGlobalLoading();
  try {
    return await operation();
  } finally {
    stopGlobalLoading();
  }
}
