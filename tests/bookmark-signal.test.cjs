const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const { setImmediate: settle } = require("node:timers/promises");
const vm = require("node:vm");

const marker = "file:///tmp/chrome/copy-url/bookmark-plan-ready.html";

test("a marker during an alarm triggers one fresh read of the extension plan", async () => {
  const event = { addListener() {} };
  const listener = () => ({ addListener(fn) { this.fire = fn; } });
  const chrome = {
    runtime: { onMessage: event, onInstalled: event, onStartup: event, getURL: name => "chrome-extension://test/" + name },
    commands: { onCommand: event },
    contextMenus: { onClicked: event },
    storage: {
      onChanged: event,
      local: { get: async () => ({ watchStart: 1 }) },
      session: { get: async () => ({}) },
    },
    alarms: { get: async () => ({}), onAlarm: listener() },
    tabs: { onCreated: listener(), onUpdated: listener(), onRemoved: event, onReplaced: event },
  };
  const reads = [];
  let finish;
  vm.runInNewContext(readFileSync("chrome/copy-url/background.js", "utf8"), {
    chrome, importScripts() {},
    fetch(url) {
      reads.push(url);
      return new Promise(resolve => { finish = () => resolve({ ok: false }); });
    },
  });
  await settle();
  finish(); // Startup check.
  await settle();
  chrome.tabs.onCreated.fire({ url: marker.replace("file://", "https://example.com") });
  chrome.tabs.onCreated.fire({ url: marker.replace("bookmark-plan-ready.html", "bookmark-plan.json") });
  assert.equal(reads.length, 1);
  chrome.alarms.onAlarm.fire({ name: "bookmark-plan" });
  chrome.tabs.onCreated.fire({ pendingUrl: marker });
  chrome.tabs.onUpdated.fire(1, { url: marker });
  assert.equal(reads.length, 2);
  finish();
  await settle();
  assert.deepEqual(reads, Array(3).fill("chrome-extension://test/bookmark-plan.json"));
  finish();
});
