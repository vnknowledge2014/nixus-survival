export interface NixWasmEvalResult {
  ok: boolean;
  value?: string;
  valueType?: string;
  error?: string;
  ast: string;
  steps: string[];
  traces: string[];
  stepCount: number;
  engine: 'rust-nix-eval-wasm';
  durationMs: number;
}

interface NixWasmExports extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  wasm_version: () => number;
  wasm_alloc: (len: number) => number;
  wasm_dealloc: (ptr: number, len: number) => void;
  wasm_eval_nix: (ptr: number, len: number) => bigint;
}

let cachedExportsPromise: Promise<NixWasmExports> | null = null;
let lastStatus: { loaded: boolean; version: number | null; loadMs: number | null; error: string | null } = {
  loaded: false,
  version: null,
  loadMs: null,
  error: null,
};

function resolveWasmUrl(): string {
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL('./wasm/nix-eval.wasm', document.baseURI).href;
  }
  return '/wasm/nix-eval.wasm';
}

async function instantiateFromBytes(bytes: Uint8Array): Promise<NixWasmExports> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const { instance } = await WebAssembly.instantiate(copy.buffer, {});
  return instance.exports as NixWasmExports;
}

async function loadWasmExports(wasmBytes?: Uint8Array): Promise<NixWasmExports> {
  if (wasmBytes) {
    const start = performance.now();
    const exports = await instantiateFromBytes(wasmBytes);
    lastStatus = {
      loaded: true,
      version: exports.wasm_version(),
      loadMs: Math.round(performance.now() - start),
      error: null,
    };
    return exports;
  }

  if (!cachedExportsPromise) {
    cachedExportsPromise = (async () => {
      const start = performance.now();
      const url = resolveWasmUrl();
      let exports: NixWasmExports;

      if (typeof WebAssembly.instantiateStreaming === 'function') {
        try {
          const resp = await fetch(url);
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status} loading nix-eval.wasm`);
          }
          const ct = resp.headers.get('content-type') ?? '';
          if (ct.includes('application/wasm')) {
            const { instance } = await WebAssembly.instantiateStreaming(resp, {});
            exports = instance.exports as NixWasmExports;
          } else {
            const buf = await resp.arrayBuffer();
            const { instance } = await WebAssembly.instantiate(buf, {});
            exports = instance.exports as NixWasmExports;
          }
        } catch (err) {
          cachedExportsPromise = null;
          lastStatus = {
            loaded: false,
            version: null,
            loadMs: null,
            error: err instanceof Error ? err.message : String(err),
          };
          throw err;
        }
      } else {
        const resp = await fetch(url);
        if (!resp.ok) {
          cachedExportsPromise = null;
          throw new Error(`HTTP ${resp.status} loading nix-eval.wasm`);
        }
        const buf = await resp.arrayBuffer();
        const { instance } = await WebAssembly.instantiate(buf, {});
        exports = instance.exports as NixWasmExports;
      }

      lastStatus = {
        loaded: true,
        version: exports.wasm_version(),
        loadMs: Math.round(performance.now() - start),
        error: null,
      };
      return exports;
    })();
  }

  return cachedExportsPromise;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export async function evalNixWasm(
  source: string,
  opts: { wasmBytes?: Uint8Array } = {},
): Promise<NixWasmEvalResult> {
  const start = performance.now();
  const exports = await loadWasmExports(opts.wasmBytes);

  const encoded = textEncoder.encode(source);
  const allocLen = Math.max(1, encoded.length);
  const inPtr = exports.wasm_alloc(allocLen);
  if (!inPtr && encoded.length > 0) {
    throw new Error('Failed to allocate WASM linear memory');
  }

  try {
    if (encoded.length > 0) {
      const memView = new Uint8Array(exports.memory.buffer, inPtr, encoded.length);
      memView.set(encoded);
    }

    const packed = exports.wasm_eval_nix(inPtr, encoded.length);
    const outPtr = Number((packed >> 32n) & 0xffffffffn);
    const outLen = Number(packed & 0xffffffffn);

    const outBytes = new Uint8Array(exports.memory.buffer, outPtr, outLen);
    const jsonText = textDecoder.decode(outBytes);
    const parsed = JSON.parse(jsonText) as Omit<NixWasmEvalResult, 'durationMs'>;

    return {
      ...parsed,
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  } finally {
    exports.wasm_dealloc(inPtr, allocLen);
  }
}

export function getNixWasmStatus() {
  return { ...lastStatus };
}
