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
        device_id: { type: "string" },
        product_name: { type: "string" },
        model_name: { type: "string" },
        hardware_version: { type: "string" },
        firmware_version: { type: "string" },
        api_version: { type: "string" },
        up_time: { type: "string" },
        boot_count: { type: "number" },
        restart_reason: { type: "string" },
        ap_rssi: { type: "string" },
        mac_address: { type: "string" },
        ip_address: { type: "string" },
        gateway_ip: { type: "string" },
        subnet_mask: { type: "string" },
        main_dns: { type: "string" },
        backup_dns: { type: "string" },
        mqtt_client_id: { type: "string" },
        mqtt_topic: { type: "string" }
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
      layout: "stacked",
      group: [
        { label: "Device ID", bind: "status.device_id" },
        { label: "Date time", bind: "status.date_time" },
        { label: "Online", bind: "status.online" }
      ],
      buttons: [
        { type: "reset", label: "Reset" },
        { type: "submit", label: "Save" }
      ]
    },
    {
      title: "Config",
      group: [
        {
          label: "WiFi",
          accordion: [
            { label: "SSID", bind: "config.wifi.ssid" },
            { label: "Password", bind: "config.wifi.password" },
            { label: "BSSID", bind: "config.wifi.bssid" },
            { label: "Auto Profile", bind: "config.wifi.auto_prof" },
            { label: "Max Reconnects", bind: "config.wifi.max_reconnects" },
            { label: "Enable WiFi", bind: "config.wifi.enable" },
            { label: "DHCP", bind: "config.wifi.dhcp" },
            { label: "Static IP", bind: "config.wifi.static_ip" },
            { label: "Gateway", bind: "config.wifi.gateway" },
            { label: "Subnet", bind: "config.wifi.subnet" },
            { label: "Main DNS", bind: "config.wifi.dns" }
          ]
        },
        {
          label: "General",
          accordion: [
            { label: "Project", bind: "config.general.project" },
            { label: "Group", bind: "config.general.group" },
            { label: "Telemetry Period", bind: "config.general.tele_period" },
            { label: "NTP Server", bind: "config.general.ntp" },
            { label: "DNS Server", bind: "config.general.dns" },
            { label: "Physical Operation", bind: "config.general.physical_operation" },
            { label: "Restore State", bind: "config.general.restore_state" },
            { label: "Web UI Username", bind: "config.general.webui_username" },
            { label: "Web UI Password", bind: "config.general.webui_password" },
            { label: "Auto Reboot", bind: "config.general.auto_reboot" }
          ]
        },
        {
          label: "MQTT",
          accordion: [
            { label: "Broker", bind: "config.mqtt.broker" },
            { label: "Port", bind: "config.mqtt.port" },
            { label: "Username", bind: "config.mqtt.username" },
            { label: "Password", bind: "config.mqtt.password" },
            { label: "Version 5", bind: "config.mqtt.v5" },
            { label: "Clean Session", bind: "config.mqtt.clean" },
            { label: "Auto Topic", bind: "config.mqtt.auto_topic" },
            { label: "Telemetry Topic", bind: "config.mqtt.topic" }
          ]
        }
      ],
      buttons: [
        { type: "reset", label: "Reset" },
        { type: "submit", label: "Save" }
      ]
    },
    {
      title: "Info",
      group: [
        {
          label: "Device",
          group: [
            { label: "Device ID", bind: "info.device_id" },
            { label: "Product Name", bind: "info.product_name" },
            { label: "Model Name", bind: "info.model_name" },
            { label: "Hardware Version", bind: "info.hardware_version" },
            { label: "Firmware Version", bind: "info.firmware_version" },
            { label: "API Version", bind: "info.api_version" },
            { label: "Up Time", bind: "info.up_time" },
            { label: "Boot Count", bind: "info.boot_count" },
            { label: "Restart Reason", bind: "info.restart_reason" },
            { label: "AP RSSI", bind: "info.ap_rssi" },
            { label: "MAC Address", bind: "info.mac_address" }
          ]
        },
        {
          label: "Network",
          group: [
            { label: "IP Address", bind: "info.ip_address" },
            { label: "Gateway IP", bind: "info.gateway_ip" },
            { label: "Subnet Mask", bind: "info.subnet_mask" },
            { label: "Main DNS", bind: "info.main_dns" },
            { label: "Backup DNS", bind: "info.backup_dns" }
          ]
        },
        {
          label: "MQTT",
          group: [
            { label: "Client ID", bind: "info.mqtt_client_id" },
            { label: "Telemetry Topic", bind: "info.mqtt_topic" }
          ]
        }
      ],
      buttons: [
        { type: "reset", label: "Reset" },
        { type: "submit", label: "Save" }
      ]
    },
    {
      title: "System",
      group: [
        { label: "Restart", bind: "system.restart" },
        { label: "Factory Reset", bind: "system.reset" },
        { label: "Auto Reboot", bind: "system.auto_reboot" }
      ],
      buttons: [
        { type: "reset", label: "Reset" },
        { type: "submit", label: "Save" }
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
