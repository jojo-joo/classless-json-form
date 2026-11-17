/* schema.js — model validates, view lays out, data is the instance.
   modelSchema is also sent to the client: widget/required/enum come from it. */

const modelSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://example.org/cjf/demo.schema.json",
  type: "object",
  required: ["name", "age", "score", "plan", "tags"],
  properties: {
    name: { type: "string", minLength: 2, maxLength: 40, pattern: "^[A-Za-z ]+$" },
    age: { type: "number", minimum: 0, maximum: 100 },
    score: { type: "number", exclusiveMinimum: 0, exclusiveMaximum: 100, multipleOf: 0.5 },
    plan: { type: "string", enum: ["free", "pro", "team"] },
    tags: { type: "array", items: { type: "string", enum: ["Art", "Code", "Music"] } },
    active: { type: "boolean" },
    dateTime: { type: "string", format: "date-time" },
    date: { type: "string", format: "date" },
    time: { type: "string", format: "time" },
    duration: { type: "string", format: "duration" },
    email: { type: "string", format: "email" },
    hostname: { type: "string", format: "hostname" },
    ipv4: { type: "string", format: "ipv4" },
    ipv6: { type: "string", format: "ipv6" },
    uri: { type: "string", format: "uri" },
    uriReference: { type: "string", format: "uri-reference" },
    uuid: { type: "string", format: "uuid" },
    demo: {
      type: "object",
      properties: {
        flag: { type: "boolean" },
        hideBoolean: { type: "string" },
        disableBoolean: { type: "string" },
        count: { type: "number" },
        hideNumber: { type: "string" },
        disableNumber: { type: "string" },
        mode: { type: "string", enum: ["on", "off"] },
        hideString: { type: "string" },
        disableString: { type: "string" }
      }
    }
  }
};

const viewSchemas = [
    {
      title: "Account",
      type: "form-stacked",
      url: "api/account",
      method: "POST",
      elements: [
        { label: "Name", bind: "name" },
        { label: "Age", bind: "age" },
        { label: "Score", bind: "score" },
        { label: "Plan", bind: "plan" },
        { label: "Tags", bind: "tags" },
        { label: "Active", bind: "active", type: "switch" },
        {
          type: "horizontal",
          label: "Buttons",
          elements: [
            { type: "button", title: "Button1" },
            { type: "button", title: "Button2" },
            { type: "button", title: "Button3" }
          ],
        },
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    },
    {
      title: "Formats",
      type: "form-aligned",
      elements: [
        {
          title: "Format fields",
          type: "accordion",
          elements: [
            { label: "Date time", bind: "dateTime" },
            { label: "Date", bind: "date" },
            { label: "Time", bind: "time" },
            { label: "Duration", bind: "duration" },
            { label: "Email", bind: "email" },
            { label: "Hostname", bind: "hostname" },
            { label: "IPv4", bind: "ipv4" },
            { label: "IPv6", bind: "ipv6" },
            { label: "URI", bind: "uri" },
            { label: "URI reference", bind: "uriReference" },
            { label: "UUID", bind: "uuid" }
          ]
        },
        {
          type: "horizontal",
          label: "Buttons",
          elements: [
            { type: "checkbox", title: "Button1" },
            { type: "checkbox", title: "Button2" },
            { type: "checkbox", title: "Button3" }
          ],
        },
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    },
    {
      title: "Conditions",
      type: "form-aligned-1-2",
      elements: [
        { label: "Flag (boolean)", bind: "demo.flag", type: "switch" },
        { label: "Hide if flag = true", bind: "demo.hideBoolean", hide: { if: "demo.flag", eq: true } },
        { label: "Disable if flag = true", bind: "demo.disableBoolean", disable: { if: "demo.flag", eq: true } },
        { label: "Count (number)", bind: "demo.count" },
        { label: "Hide if count = 3", bind: "demo.hideNumber", hide: { if: "demo.count", eq: 3 } },
        { label: "Disable if count = 3", bind: "demo.disableNumber", disable: { if: "demo.count", eq: 3 } },
        { label: "Mode (string)", bind: "demo.mode" },
        { label: "Hide if mode = off", bind: "demo.hideString", hide: { if: "demo.mode", eq: "off" } },
        { label: "Disable if mode = off", bind: "demo.disableString", disable: { if: "demo.mode", eq: "off" } },
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    }
];

const data = {
  name: "Jeremy Dorn",
  age: 36,
  score: 87.5,
  plan: "pro",
  tags: ["Art", "Code"],
  active: true,

  dateTime: "2026-11-14T23:51:42",
  date: "2026-11-14",
  time: "23:51:42",
  duration: "P1DT2H",
  email: "jeremy@example.org",
  hostname: "example.org",
  ipv4: "192.0.2.1",
  ipv6: "2001:db8::1",
  uri: "https://example.org/a?b=c",
  uriReference: "../a?b=c",
  uuid: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  demo: {
    flag: false,
    hideBoolean: "visible while flag is false",
    disableBoolean: "enabled while flag is false",
    count: 3,
    hideNumber: "hidden while count is 3",
    disableNumber: "disabled while count is 3",
    mode: "on",
    hideString: "visible while mode is on",
    disableString: "enabled while mode is on"
  }
};
