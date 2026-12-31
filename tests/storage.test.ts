import test from "node:test";
import assert from "node:assert/strict";
import { readNames, readSetting, writeSetting } from "../lib/storage";

test("preferences recover from corrupt, unexpected and blocked browser storage", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    },
  });
  try {
    for (const value of ["broken json", "null", "{}", '"torvalds"', "42"]) {
      data.set("saved", value);
      assert.deepEqual(readNames("saved"), []);
    }
    data.set(
      "saved",
      JSON.stringify([
        "Torvalds",
        "torvalds",
        "shadcn",
        null,
        42,
        "a/b",
        "a--b",
      ]),
    );
    assert.deepEqual(readNames("saved"), ["torvalds", "shadcn"]);
    assert.equal(writeSetting("theme", "dark"), true);
    assert.equal(readSetting("theme"), "dark");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw Error("Storage blocked");
      },
    });
    assert.equal(readSetting("theme"), null);
    assert.deepEqual(readNames("saved"), []);
    assert.equal(writeSetting("theme", "light"), false);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
