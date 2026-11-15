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
  title: "Forms Example",
  forms: [
    {
      title: "Account",
      layout: "stacked",
      group: [
        { label: "Name", bind: "name" },
        { label: "Age", bind: "age" },
        { label: "Score", bind: "score" },
        { label: "Plan", bind: "plan" },
        { label: "Tags", bind: "tags" },
        { label: "Active", bind: "active" }
      ],
      buttons: [
        { type: "reset", label: "Reset" },
        { type: "submit", label: "Save" }
      ]
    },
    {
      title: "Formats",
      group: [
        {
          label: "Format fields",
          accordion: [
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
        }
      ],
      buttons: [
        { type: "reset", label: "Reset" },
        { type: "submit", label: "Save" }
      ]
    }
  ]
};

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
  uuid: "3f2504e0-4f89-41d3-9a0c-0305e82c3301"
};
