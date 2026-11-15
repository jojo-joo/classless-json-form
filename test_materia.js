const modelSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://example.org/cjf/device.schema.json",
  type: "object",
  properties: {
    status: {
      type: "object",
      required: ["device_id"],
      properties: {
        device_id: { type: "string" },
        date_time: { type: "string", format: "date-time" },
        online: { type: "boolean" }
      }
    },
    config: {
      type: "object",
      properties: {
        wifi: {
          type: "object",
          required: ["ssid"],
          properties: {
            ssid: { type: "string" },
            password: { type: "string" },
            bssid: { type: "string" },
            auto_prof: { type: "boolean" },
            max_reconnects: { type: "number" },
            enable: { type: "boolean" },
            dhcp: { type: "boolean" },
            static_ip: { type: "string" },
            gateway: { type: "string" },
            subnet: { type: "string" },
            dns: { type: "string" }
          }
        },
        general: {
          type: "object",
          properties: {
            project: { type: "string" },
            group: { type: "string" },
            tele_period: { type: "number" },
            ntp: { type: "string" },
            dns: { type: "string" },
            physical_operation: { type: "boolean" },
            restore_state: { type: "boolean" },
            webui_username: { type: "string" },
            webui_password: { type: "string" },
            auto_reboot: { type: "boolean" }
          }
        },
        mqtt: {
          type: "object",
          properties: {
            broker: { type: "string" },
            port: { type: "number" },
            username: { type: "string" },
            password: { type: "string" },
            v5: { type: "boolean" },
            clean: { type: "boolean" },
            auto_topic: { type: "boolean" },
            topic: { type: "string" }
          }
        }
      }
    },
    info: {
      type: "object",
      properties: {
        device_id: { type: "string", "readOnly": true},
        product_name: { type: "string", "readOnly": true },
        model_name: { type: "string", "readOnly": true },
        hardware_version: { type: "string", "readOnly": true },
        firmware_version: { type: "string", "readOnly": true },
        api_version: { type: "string", "readOnly": true },
        up_time: { type: "string", "readOnly": true },
        boot_count: { type: "number", "readOnly": true },
        restart_reason: { type: "string", "readOnly": true },
        ap_rssi: { type: "string", "readOnly": true },
        mac_address: { type: "string", "readOnly": true },
        ip_address: { type: "string", "readOnly": true },
        gateway_ip: { type: "string", "readOnly": true },
        subnet_mask: { type: "string", "readOnly": true },
        main_dns: { type: "string", "readOnly": true },
        backup_dns: { type: "string", "readOnly": true },
        mqtt_client_id: { type: "string", "readOnly": true },
        mqtt_topic: { type: "string", "readOnly": true }
      }
    },
    system: {
      type: "object",
      properties: {
        restart: { type: "boolean" },
        reset: { type: "boolean" },
        auto_reboot: { type: "boolean" }
      }
    }
  }
};

const viewSchema = {
  title: "Device",
  forms: [
    {
      title: "Status",
      type: "form-aligned",
      elements: [
        { title: "Device ID", bind: "status.device_id" },
        { title: "Date time", bind: "status.date_time" },
        { title: "Online", bind: "status.online" }
      ],
      buttons: [
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    },
    {
      title: "Config",
      type: "form-aligned",
      elements: [
        {
          title: "WiFi",
          type:"accordion",
          elements: [
            { title: "SSID", bind: "config.wifi.ssid" },
            { title: "Password", bind: "config.wifi.password" },
            { title: "BSSID", bind: "config.wifi.bssid" },
            { title: "Auto Profile", bind: "config.wifi.auto_prof" },
            { title: "Max Reconnects", bind: "config.wifi.max_reconnects" },
            { title: "Enable WiFi", bind: "config.wifi.enable" },
            { title: "DHCP", bind: "config.wifi.dhcp" },
            { title: "Static IP", bind: "config.wifi.static_ip" },
            { title: "Gateway", bind: "config.wifi.gateway" },
            { title: "Subnet", bind: "config.wifi.subnet" },
            { title: "Main DNS", bind: "config.wifi.dns" }
          ]
        },
        {
          title: "General",
          type:"accordion",
          elements: [
            { title: "Project", bind: "config.general.project" },
            { title: "Group", bind: "config.general.group" },
            { title: "Telemetry Period", bind: "config.general.tele_period" },
            { title: "NTP Server", bind: "config.general.ntp" },
            { title: "DNS Server", bind: "config.general.dns" },
            { title: "Physical Operation", bind: "config.general.physical_operation" },
            { title: "Restore State", bind: "config.general.restore_state" },
            { title: "Web UI Username", bind: "config.general.webui_username" },
            { title: "Web UI Password", bind: "config.general.webui_password" },
            { title: "Auto Reboot", bind: "config.general.auto_reboot" }
          ]
        },
        {
          title: "MQTT",
          type:"accordion",
          elements: [
            { title: "Broker", bind: "config.mqtt.broker" },
            { title: "Port", bind: "config.mqtt.port" },
            { title: "Username", bind: "config.mqtt.username" },
            { title: "Password", bind: "config.mqtt.password" },
            { title: "Version 5", bind: "config.mqtt.v5" },
            { title: "Clean Session", bind: "config.mqtt.clean" },
            { title: "Auto Topic", bind: "config.mqtt.auto_topic" },
            { title: "Telemetry Topic", bind: "config.mqtt.topic" }
          ]
        }
      ],
      buttons: [
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    },
    {
      title: "Info",
      type: "form-aligned",
      elements: [
        { title: "Device ID", bind: "info.device_id" },
        { title: "Product Name", bind: "info.product_name" },
        { title: "Model Name", bind: "info.model_name" },
        { title: "Hardware Version", bind: "info.hardware_version" },
        { title: "Firmware Version", bind: "info.firmware_version" },
        { title: "API Version", bind: "info.api_version" },
        { title: "Up Time", bind: "info.up_time" },
        { title: "Boot Count", bind: "info.boot_count" },
        { title: "Restart Reason", bind: "info.restart_reason" },
        { title: "AP RSSI", bind: "info.ap_rssi" },
        { title: "MAC Address", bind: "info.mac_address" },
        { title: "IP Address", bind: "info.ip_address" },
        { title: "Gateway IP", bind: "info.gateway_ip" },
        { title: "Subnet Mask", bind: "info.subnet_mask" },
        { title: "Main DNS", bind: "info.main_dns" },
        { title: "Backup DNS", bind: "info.backup_dns" },
        { title: "Client ID", bind: "info.mqtt_client_id" },
        { title: "Telemetry Topic", bind: "info.mqtt_topic" }
      ],
      buttons: [
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    },
    {
      title: "System",
      type: "form-aligned",
      elements: [
        { title: "Restart", bind: "system.restart" },
        { title: "Factory Reset", bind: "system.reset" },
        { title: "Auto Reboot", bind: "system.auto_reboot" }
      ],
      buttons: [
        { type: "reset", title: "Reset" },
        { type: "submit", title: "Save" }
      ]
    }
  ]
};

const data = {
  status: {
    device_id: "3B9118",
    date_time: "2026-11-10T16:38:47",
    online: true
  },
  config: {
    wifi: {
      ssid: "Home",
      password: "",
      bssid: "",
      auto_prof: false,
      max_reconnects: 8,
      enable: true,
      dhcp: true,
      static_ip: "",
      gateway: "",
      subnet: "",
      dns: ""
    },
    general: {
      project: "HA",
      group: "WGR2",
      tele_period: 300,
      ntp: "",
      dns: "",
      physical_operation: true,
      restore_state: true,
      webui_username: "",
      webui_password: "",
      auto_reboot: true
    },
    mqtt: {
      broker: "",
      port: 1883,
      username: "",
      password: "",
      v5: false,
      clean: true,
      auto_topic: true,
      topic: "v3/sub/HA/WGR2/3B9118"
    }
  },
  info: {
    device_id: "3B9118",
    product_name: "HA",
    model_name: "WGR2-002k",
    hardware_version: "0V23",
    firmware_version: "v2.38.55.14370",
    api_version: "v3.0",
    up_time: "0T00:04:44",
    boot_count: 1,
    restart_reason: "Software",
    ap_rssi: "----",
    mac_address: "68:ee:8f:3b:91:18",
    ip_address: "255.255.255.255",
    gateway_ip: "255.255.255.255",
    subnet_mask: "255.255.255.255",
    main_dns: "255.255.255.255",
    backup_dns: "255.255.255.255",
    mqtt_client_id: "WGR2_3B9118",
    mqtt_topic: "v3/sub/HA/WGR2/3B9118"
  },
  system: {
    restart: false,
    reset: false,
    auto_reboot: true
  }
};
