const test = require("node:test");
const assert = require("node:assert");
const DS = require("../src/lib/domains.js");

test("parseOrigin gère protocole, hôte et port", () => {
  assert.deepStrictEqual(DS.parseOrigin("http://srv:8080"), { protocol: "http", host: "srv", port: "8080" });
  assert.deepStrictEqual(DS.parseOrigin("srv.local:8443"), { protocol: "https", host: "srv.local", port: "8443" });
  assert.deepStrictEqual(DS.parseOrigin("https://srv:443"), { protocol: "https", host: "srv", port: "" });
  assert.throws(() => DS.parseOrigin("ftp://srv"));
  assert.throws(() => DS.parseOrigin(""));
});

test("même hôte, ports différents = domaines distincts", () => {
  const a = { protocol: "https", host: "srv", port: "8443" };
  const b = { protocol: "https", host: "srv", port: "9443" };
  assert.notStrictEqual(DS.originOf(a), DS.originOf(b));
  assert.strictEqual(DS.indexOfUrl([a, b], "https://srv:9443/x?y#z"), 1);
  assert.strictEqual(DS.indexOfUrl([a, b], "https://srv/x"), -1);
});

test("buildTarget conserve chemin, query et hash", () => {
  const d = { protocol: "http", host: "localhost", port: "3000" };
  assert.strictEqual(DS.buildTarget("https://prod.example.com/a/b?c=1#d", d), "http://localhost:3000/a/b?c=1#d");
  assert.strictEqual(DS.buildTarget("about:blank", d), "http://localhost:3000/");
});
