declare module '@barba/core' {
  const barba: {
    init: (config?: unknown) => void
    destroy: () => void
    hooks: {
      after: (callback: () => void) => void
    }
  }

  export default barba
}
