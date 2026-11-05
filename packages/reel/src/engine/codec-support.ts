/** Browsers may reject an unsupported configuration instead of returning false. */
export async function probeCodecSupport(probe: () => Promise<boolean>, signal?: AbortSignal) {
  signal?.throwIfAborted();
  try {
    const supported = await probe();
    signal?.throwIfAborted();
    return supported;
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof DOMException && error.name === "NotSupportedError") return false;
    // Permission, configuration and runtime failures must remain visible.
    throw error;
  }
}
