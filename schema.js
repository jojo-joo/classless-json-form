/* schema.js — model validates, view lays out, data is the instance.
   Each view below is rendered as its own form instance: CJF.render() accepts
   exactly one model, one view and one data object per call. */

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
    type: "VerticalLayout",
    elements: [
      {
        type: "Group",
        label: "Personal",
        elements: [
          { type: "Control", scope: "#/properties/name", label: "Name" },
          { type: "Control", scope: "#/properties/age", label: "Age" }
        ]
      },
      { type: "Control", scope: "#/properties/score", label: "Score" },
      { type: "Control", scope: "#/properties/plan", label: "Plan", options: { format: "radio" } },
      { type: "Control", scope: "#/properties/tags", label: "Tags", options: { detail: "DEFAULT" } },
      { type: "Control", scope: "#/properties/active", label: "Active", options: { switch: true } }
    ]
  },
  {
    title: "Formats",
    type: "VerticalLayout",
    options: { form: "aligned" },
    elements: [
      {
        type: "HorizontalLayout",
        elements: [
          { type: "Control", scope: "#/properties/date", label: "Date" },
          { type: "Control", scope: "#/properties/time", label: "Time" }
        ]
      },
      {
        type: "Group",
        label: "Other formats",
        elements: [
          { type: "Control", scope: "#/properties/dateTime", label: "Date time" },
          { type: "Control", scope: "#/properties/duration", label: "Duration" },
          { type: "Control", scope: "#/properties/email", label: "Email" },
          { type: "Control", scope: "#/properties/hostname", label: "Hostname" },
          { type: "Control", scope: "#/properties/ipv4", label: "IPv4" },
          { type: "Control", scope: "#/properties/ipv6", label: "IPv6" },
          { type: "Control", scope: "#/properties/uri", label: "URI" },
          { type: "Control", scope: "#/properties/uriReference", label: "URI reference" },
          { type: "Control", scope: "#/properties/uuid", label: "UUID" }
        ]
      }
    ]
  },
  {
    title: "Conditions",
    type: "Categorization",
    elements: [
      {
        type: "Category",
        label: "Boolean",
        elements: [
          { type: "Control", scope: "#/properties/demo/properties/flag", label: "Flag (boolean)", options: { switch: true } },
          {
            type: "Control",
            scope: "#/properties/demo/properties/hideBoolean",
            label: "Hide if flag = true",
            rule: {
              effect: "HIDE",
              condition: { scope: "#/properties/demo/properties/flag", schema: { const: true } }
            }
          },
          {
            type: "Control",
            scope: "#/properties/demo/properties/disableBoolean",
            label: "Disable if flag = true",
            rule: {
              effect: "DISABLE",
              condition: { scope: "#/properties/demo/properties/flag", schema: { const: true } }
            }
          }
        ]
      },
      {
        type: "Category",
        label: "Number",
        elements: [
          { type: "Control", scope: "#/properties/demo/properties/count", label: "Count (number)" },
          {
            type: "Control",
            scope: "#/properties/demo/properties/hideNumber",
            label: "Hide if count = 3",
            rule: {
              effect: "HIDE",
              condition: { scope: "#/properties/demo/properties/count", schema: { const: 3 } }
            }
          },
          {
            type: "Control",
            scope: "#/properties/demo/properties/disableNumber",
            label: "Disable if count = 3",
            rule: {
              effect: "DISABLE",
              condition: { scope: "#/properties/demo/properties/count", schema: { const: 3 } }
            }
          }
        ]
      },
      {
        type: "Category",
        label: "String",
        elements: [
          { type: "Control", scope: "#/properties/demo/properties/mode", label: "Mode (string)" },
          {
            type: "Control",
            scope: "#/properties/demo/properties/hideString",
            label: "Hide if mode = off",
            rule: {
              effect: "HIDE",
              condition: { scope: "#/properties/demo/properties/mode", schema: { const: "off" } }
            }
          },
          {
            type: "Control",
            scope: "#/properties/demo/properties/disableString",
            label: "Disable if mode = off",
            rule: {
              effect: "DISABLE",
              condition: { scope: "#/properties/demo/properties/mode", schema: { const: "off" } }
            }
          }
        ]
      }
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
