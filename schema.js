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
    uuid: { type: "string", format: "uuid" }
  }
};

const viewSchema = {
  forms: [{
    title: "Account",
    children: [
      { label: "Name", bind: "#/properties/name" },
      { label: "Age", bind: "#/properties/age" },
      { label: "Score", bind: "#/properties/score" },
      { label: "Plan", bind: "#/properties/plan" },
      { label: "Tags", bind: "#/properties/tags" },
      { label: "Active", bind: "#/properties/active" },
      {
        label: "Formats",
        children: [
          { label: "Date time", bind: "#/properties/dateTime" },
          { label: "Date", bind: "#/properties/date" },
          { label: "Time", bind: "#/properties/time" },
          { label: "Duration", bind: "#/properties/duration" },
          { label: "Email", bind: "#/properties/email" },
          { label: "Hostname", bind: "#/properties/hostname" },
          { label: "IPv4", bind: "#/properties/ipv4" },
          { label: "IPv6", bind: "#/properties/ipv6" },
          { label: "URI", bind: "#/properties/uri" },
          { label: "URI reference", bind: "#/properties/uriReference" },
          { label: "UUID", bind: "#/properties/uuid" }
        ]
      }
    ],
    buttons: [
      { type: "reset", label: "Reset" },
      { type: "submit", label: "Save" }
    ]
  }]
};

const data = {
  name: "Jeremy Dorn",
  age: 36,
  score: 87.5,
  plan: "pro",
  tags: ["Art", "Code"],
  active: true,

  dateTime: "2026-11-14T23:51:42+08:00",
  date: "2026-11-14",
  time: "23:51:42+08:00",
  duration: "P1DT2H",
  email: "jeremy@example.org",
  hostname: "example.org",
  ipv4: "192.0.2.1",
  ipv6: "2001:db8::1",
  uri: "https://example.org/a?b=c",
  uriReference: "../a?b=c",
  uuid: "3f2504e0-4f89-41d3-9a0c-0305e82c3301"
};
