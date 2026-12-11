export class PrivyLoginCancelledError extends Error {
  override readonly name = 'PrivyLoginCancelledError'

  constructor() {
    super('Privy login was cancelled')
  }
}
