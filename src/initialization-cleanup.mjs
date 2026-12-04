// Distinguish failed construction with uncertain cleanup from ordinary startup
// rejection. Callers must not report a successful drain or retry that cleanup.
export class InitializationCleanupError extends AggregateError {
  constructor(primary, cleanup) {
    super([primary, cleanup], 'initialization and cleanup failed', {cause: primary});
  }
}
