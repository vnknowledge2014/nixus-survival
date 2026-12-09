import { beforeAll, describe, expect, it } from 'vitest';
import { MODULE_5_LESSONS } from '../curriculum/module5';
import { evalNixWasm } from './nixEvalWasm';

declare const process: { cwd: () => string };

let wasmBytes: Uint8Array;

beforeAll(async () => {
  const fsMod = 'node:fs';
  const pathMod = 'node:path';
  const { readFileSync } = (await import(/* @vite-ignore */ fsMod)) as {
    readFileSync: (p: string) => Uint8Array;
  };
  const { resolve } = (await import(/* @vite-ignore */ pathMod)) as {
    resolve: (...segs: string[]) => string;
  };
  wasmBytes = new Uint8Array(readFileSync(resolve(process.cwd(), 'public/wasm/nix-eval.wasm')));
});

describe('nix-eval.wasm real compiled Rust Nix interpreter', () => {
  it('evaluates let..in arithmetic expressions', async () => {
    const res = await evalNixWasm('let a = 6; b = 7; in a * b', { wasmBytes });
    expect(res.ok).toBe(true);
    expect(res.value).toBe('42');
    expect(res.valueType).toBe('int');
    expect(res.engine).toBe('rust-nix-eval-wasm');
  });

  it('proves genuine call-by-need laziness (unused throw is never forced)', async () => {
    const res = await evalNixWasm('let boom = builtins.throw "never evaluated"; ok = 42; in ok', { wasmBytes });
    expect(res.ok).toBe(true);
    expect(res.value).toBe('42');
  });

  it('evaluates rec attrsets and ${interpolation} strings', async () => {
    const res = await evalNixWasm('rec { v = "24.11"; tag = "nixos-${v}"; }.tag', { wasmBytes });
    expect(res.ok).toBe(true);
    expect(res.value).toBe('"nixos-24.11"');
  });

  it('handles destructured lambdas with default args + map/filter/foldl\'', async () => {
    const code = `
      let
        scale = { factor ? 2, offset ? 1 }: x: x * factor + offset;
        nums = builtins.filter (n: n > 1) [ 1 2 3 4 ];
      in builtins.foldl' (acc: n: acc + n) 0 (builtins.map (scale { factor = 10; }) nums)
    `;
    const res = await evalNixWasm(code, { wasmBytes });
    expect(res.ok).toBe(true);
    // nums = [2, 3, 4] -> mapped = [21, 31, 41] -> sum = 93
    expect(res.value).toBe('93');
  });

  it('computes exact FIPS 180-4 SHA-256 digest via builtins.hashString', async () => {
    const res = await evalNixWasm('builtins.hashString "sha256" "hello"', { wasmBytes });
    expect(res.ok).toBe(true);
    expect(res.value).toBe('"2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"');
  });

  it('computes deterministic /nix/store path for derivation', async () => {
    const code = `
      let drv = derivation {
        name = "zoo-hello";
        system = "x86_64-linux";
        builder = "/bin/sh";
      };
      in { inherit (drv) type name system outPath; }
    `;
    const res = await evalNixWasm(code, { wasmBytes });
    expect(res.ok).toBe(true);
    expect(res.value).toContain('type = "derivation"');
    expect(res.value).toContain('/nix/store/');
    expect(res.value).toContain('-zoo-hello');
  });

  it('catches infinite recursion cleanly without trapping WASM linear memory', async () => {
    const res = await evalNixWasm('let x = x; in x', { wasmBytes });
    expect(res.ok).toBe(false);
    expect(res.error?.toLowerCase()).toContain('infinite recursion');
  });

  it('supports lib.recursiveUpdate, lib.mkForce, and lib.pipe', async () => {
    const code = `
      let
        cfg = lib.recursiveUpdate
          { services.nginx = { enable = true; port = 80; }; }
          { services.nginx.port = lib.mkForce 8080; };
      in {
        forced = cfg.services.nginx.port.priority;
        piped = lib.pipe 3 [ (x: x + 2) (x: x * 4) ];
      }
    `;
    const res = await evalNixWasm(code, { wasmBytes });
    expect(res.ok).toBe(true);
    expect(res.value).toContain('forced = 50;');
    expect(res.value).toContain('piped = 20;');
  });

  it('evaluates every inline nixEvalExercise across Module 5 cleanly in real Rust WASM', async () => {
    const exercises = MODULE_5_LESSONS.flatMap((lesson) =>
      lesson.steps.flatMap((step) =>
        step.nixEvalExercise ? [{ lessonId: lesson.id, stepId: step.id, ex: step.nixEvalExercise }] : [],
      ),
    );
    expect(exercises.length).toBeGreaterThanOrEqual(10);

    for (const { lessonId, stepId, ex } of exercises) {
      const res = await evalNixWasm(ex.initialCode, { wasmBytes });
      expect(res.ok, `${lessonId}/${stepId} failed in WASM: ${res.error}`).toBe(true);
      if (ex.expectedContains) {
        expect(
          res.value,
          `${lessonId}/${stepId} output "${res.value}" missing "${ex.expectedContains}"`,
        ).toContain(ex.expectedContains);
      }
    }
  });
});
