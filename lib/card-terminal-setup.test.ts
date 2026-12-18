import assert from "node:assert/strict";
import { test } from "node:test";
import { cardTerminalSteps, currentCardTerminalStep, defaultCardTerminalKind, parseCardTerminalKind, type CardTerminalDevice } from "./card-terminal-setup";

const browser: CardTerminalDevice = { platform: null, windowsBrowser: false, connector: "off", canConnect: false, terminal: null };

test("kind defaults follow where the page runs", () => {
  assert.equal(defaultCardTerminalKind(null), "standalone");
  assert.equal(defaultCardTerminalKind("windows"), "pc");
  assert.equal(defaultCardTerminalKind("android"), "bluetooth");
  assert.equal(parseCardTerminalKind("pc"), "pc");
  assert.equal(parseCardTerminalKind("pos"), null);
  assert.equal(parseCardTerminalKind(null), null);
});

test("standalone has nothing to set up", () => {
  assert.deepEqual(cardTerminalSteps("standalone", browser), []);
  assert.equal(currentCardTerminalStep([]), null);
});

test("PC reader steps follow the connector and the terminal", () => {
  const none = cardTerminalSteps("pc", { ...browser, windowsBrowser: true });
  assert.deepEqual(none.map(step => step.done), [false, false, false, false]);
  assert.equal(currentCardTerminalStep(none), "contract");

  const connector = cardTerminalSteps("pc", { ...browser, windowsBrowser: true, platform: "windows", connector: "connected", canConnect: true });
  assert.deepEqual(connector.map(step => step.done), [false, true, false, false]);
  assert.equal(currentCardTerminalStep(connector), "pcTerminal");

  const ready = cardTerminalSteps("pc", { ...browser, platform: "windows", connector: "connected", canConnect: true, terminal: { name: "KIS", testMode: false } });
  assert.deepEqual(ready.map(step => step.done), [false, true, true, false]);
  assert.equal(currentCardTerminalStep(ready), "test");
});

test("app steps are done only inside the app", () => {
  const web = cardTerminalSteps("bluetooth", browser);
  assert.equal(web.some(step => step.done), false);
  assert.equal(currentCardTerminalStep(web), "contract");

  const app = cardTerminalSteps("terminal", { ...browser, platform: "android", canConnect: true });
  assert.deepEqual(app.map(step => [step.id, step.done]), [["contract", false], ["vanApp", false], ["app", true], ["appTerminal", false], ["test", false]]);
  assert.equal(currentCardTerminalStep(app), "appTerminal");
});

test("payment provider list keeps unique ids and no VAN marked ready before a real test", async () => {
  const { CARD_PAYMENT_PROVIDERS } = await import("./card-terminal-setup");
  const ids = CARD_PAYMENT_PROVIDERS.map(provider => provider.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(CARD_PAYMENT_PROVIDERS.some(provider => provider.state === "ready"), false);
});
