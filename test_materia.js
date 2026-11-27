const modelSchema = {
  type: "object",
  properties: {
    status: {
      type: "object",
      properties: {
        device_id: { type: "string" },
        date_time: { type: "string", format: "date-time" }

      }
    },
    config: {
      type: "object",
      properties: {
        wifi_ssid: { type: "string" },
        wifi_password: { type: "string" },
        wifi_bssid: { type: "string" },
        wifi_dhcp: { type: "boolean" },
        wifi_static_ip: { type: "string" },
        wifi_gateway_ip: { type: "string" },
        wifi_sub_mask: { type: "string" },
        wifi_main_dns: { type: "string" },
        wifi_auto_prof: { type: "boolean" },
        wifi_max_reconnects: { type: "string" },
        wifi_enable: { type: "boolean" },
        general_project_name: { type: "string" },
        general_group_name: { type: "string" },
        general_tele_period: { type: "string" },
        general_ntp_server: { type: "string" },
        general_dns_server: { type: "string" },
        general_physical_operation: { type: "boolean" },
        general_restore_state: { type: "boolean" },
        general_webui_username: { type: "string" },
        general_webui_password: { type: "string" },
        general_allow_api_token: { type: "boolean" },
        general_enable_light_report: { type: "boolean" },
        general_power_indication: { type: "boolean" },
        general_auto_reboot: { type: "boolean" },
        mqtt_broker_address: { type: "string" },
        mqtt_broker_port: { type: "string" },
        mqtt_username: { type: "string" },
        mqtt_password: { type: "string" },
        mqtt_version_5: { type: "boolean" },
        mqtt_clean_session: { type: "boolean" },
        mqtt_auto_topic_generation: { type: "boolean" },
        mqtt_tele_topic: { type: "string" },
        tcp_server_address: { type: "string" },
        tcp_server_port: { type: "string" },
        ntp_server_address: { type: "string" },
        ntp_server_port: { type: "string" },
        wifi_scan: { type: "number" },
        wifi_connect: { type: "number" }
      }
    },
    info: {
      type: "object",
      properties: {
        device_id: { type: "string", readOnly: true },
        product_name: { type: "string", readOnly: true },
        model_name: { type: "string", readOnly: true },
        hardware_version: { type: "string", readOnly: true },
        firmware_version: { type: "string", readOnly: true },
        api_version: { type: "string", readOnly: true },
        up_time: { type: "string", readOnly: true },
        boot_count: { type: "string", readOnly: true },
        restart_reason: { type: "string", readOnly: true },
        ap_rssi: { type: "string", readOnly: true },
        mac_address: { type: "string", readOnly: true },
        ip_address: { type: "string", readOnly: true },
        gateway_ip: { type: "string", readOnly: true },
        subnet_mask: { type: "string", readOnly: true },
        main_dns: { type: "string", readOnly: true },
        backup_dns: { type: "string", readOnly: true },
        mqtt_client_id: { type: "string", readOnly: true },
        mqtt_tele_topic: { type: "string", readOnly: true },
        mqtt_sub_topic: { type: "string", readOnly: true },
        mqtt_pub_topic: { type: "string", readOnly: true },
        mqtt_pub_topic1: { type: "string", readOnly: true },
        mqtt_pub_topic2: { type: "string", readOnly: true },
        mqtt_pub_topic3: { type: "string", readOnly: true },
        http_api_token: { type: "string", readOnly: true },
        network_interfaces: {
          type: "array",
          readOnly: true,
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              up: { type: "boolean" },
              link_up: { type: "boolean" },
              ip: { type: "string" },
              netmask: { type: "string" },
              gw: { type: "string" },
              mac: { type: "string" },
              ip_alloc: { type: "string" },
              dns1: { type: "string" },
              dns2: { type: "string" }
            }
          }
        }
      }
    },
    system: {
      type: "object",
      properties: {
        restart: { type: "number" },
        reset: { type: "number" }
      }
    }
  }
};

const viewSchemas = [
    {
      title: "Status",
      type: "VerticalLayout",
      options: { stacked: false },
      elements: [
        { type: "Control", label: "Device ID", scope: "#/properties/status/properties/device_id" },
        { type: "Control", label: "Date time", scope: "#/properties/status/properties/date_time" }
      ]
    },
    {
      title: "Config",
      type: "Categorization",
      options: { stacked: false },
      elements: [
        {
          label: "WiFi",
          type: "Category",
          elements: [
            { type: "Control", label: "SSID", scope: "#/properties/config/properties/wifi_ssid" },
            { type: "Control", label: "Password", scope: "#/properties/config/properties/wifi_password" },
            { type: "Control", label: "BSSID", scope: "#/properties/config/properties/wifi_bssid" },
            { type: "Control", label: "Auto Profile", scope: "#/properties/config/properties/wifi_auto_prof", options: { switch: true } },
            { type: "Control", label: "Max Reconnects", scope: "#/properties/config/properties/wifi_max_reconnects" },
            { type: "Control", label: "Enable WiFi", scope: "#/properties/config/properties/wifi_enable", options: { switch: true } },
            { type: "Control", label: "DHCP", scope: "#/properties/config/properties/wifi_dhcp", options: { switch: true } },
            {
              type: "Control",
              label: "Static IP",
              scope: "#/properties/config/properties/wifi_static_ip",
              rule: {
                effect: "HIDE",
                condition: { scope: "#/properties/config/properties/wifi_dhcp", schema: { const: true } }
              }
            },
            {
              type: "Control",
              label: "Gateway",
              scope: "#/properties/config/properties/wifi_gateway_ip",
              rule: {
                effect: "HIDE",
                condition: { scope: "#/properties/config/properties/wifi_dhcp", schema: { const: true } }
              }
            },
            {
              type: "Control",
              label: "Subnet",
              scope: "#/properties/config/properties/wifi_sub_mask",
              rule: {
                effect: "HIDE",
                condition: { scope: "#/properties/config/properties/wifi_dhcp", schema: { const: true } }
              }
            },
            {
              type: "Control",
              label: "Main DNS",
              scope: "#/properties/config/properties/wifi_main_dns",
              rule: {
                effect: "HIDE",
                condition: { scope: "#/properties/config/properties/wifi_dhcp", schema: { const: true } }
              }
            }
          ]
        },
        {
          label: "General",
          type: "Category",
          elements: [
            { type: "Control", label: "Project", scope: "#/properties/config/properties/general_project_name" },
            { type: "Control", label: "Group", scope: "#/properties/config/properties/general_group_name" },
            { type: "Control", label: "Telemetry Period", scope: "#/properties/config/properties/general_tele_period" },
            { type: "Control", label: "NTP Server", scope: "#/properties/config/properties/general_ntp_server" },
            { type: "Control", label: "DNS Server", scope: "#/properties/config/properties/general_dns_server" },
            { type: "Control", label: "Physical Operation", scope: "#/properties/config/properties/general_physical_operation", options: { switch: true } },
            { type: "Control", label: "Restore State", scope: "#/properties/config/properties/general_restore_state", options: { switch: true } },
            { type: "Control", label: "Web UI Username", scope: "#/properties/config/properties/general_webui_username" },
            { type: "Control", label: "Web UI Password", scope: "#/properties/config/properties/general_webui_password" },
            { type: "Control", label: "Allow API Token", scope: "#/properties/config/properties/general_allow_api_token", options: { switch: true } },
            { type: "Control", label: "Enable Light Report", scope: "#/properties/config/properties/general_enable_light_report", options: { switch: true } },
            { type: "Control", label: "Power Indication", scope: "#/properties/config/properties/general_power_indication", options: { switch: true } },
            { type: "Control", label: "Auto Reboot", scope: "#/properties/config/properties/general_auto_reboot", options: { switch: true } }
          ]
        },
        {
          label: "MQTT",
          type: "Category",
          elements: [
            { type: "Control", label: "Broker", scope: "#/properties/config/properties/mqtt_broker_address" },
            { type: "Control", label: "Port", scope: "#/properties/config/properties/mqtt_broker_port" },
            { type: "Control", label: "Username", scope: "#/properties/config/properties/mqtt_username" },
            { type: "Control", label: "Password", scope: "#/properties/config/properties/mqtt_password" },
            { type: "Control", label: "Version 5", scope: "#/properties/config/properties/mqtt_version_5", options: { switch: true } },
            { type: "Control", label: "Clean Session", scope: "#/properties/config/properties/mqtt_clean_session", options: { switch: true } },
            { type: "Control", label: "Auto Topic", scope: "#/properties/config/properties/mqtt_auto_topic_generation", options: { switch: true } },
            { type: "Control", label: "Telemetry Topic", scope: "#/properties/config/properties/mqtt_tele_topic" }
          ]
        },
        {
          label: "TCP / NTP",
          type: "Category",
          elements: [
            { type: "Control", label: "TCP Server Address", scope: "#/properties/config/properties/tcp_server_address" },
            { type: "Control", label: "TCP Server Port", scope: "#/properties/config/properties/tcp_server_port" },
            { type: "Control", label: "NTP Server Address", scope: "#/properties/config/properties/ntp_server_address" },
            { type: "Control", label: "NTP Server Port", scope: "#/properties/config/properties/ntp_server_port" },
            { type: "Control", label: "WiFi Scan", scope: "#/properties/config/properties/wifi_scan" },
            { type: "Control", label: "WiFi Connect", scope: "#/properties/config/properties/wifi_connect" }
          ]
        }
      ]
    },
    {
      title: "Info",
      type: "VerticalLayout",
      options: { stacked: false },
      elements: [
        { type: "Control", label: "Device ID", scope: "#/properties/info/properties/device_id" },
        { type: "Control", label: "Product Name", scope: "#/properties/info/properties/product_name" },
        { type: "Control", label: "Model Name", scope: "#/properties/info/properties/model_name" },
        { type: "Control", label: "Hardware Version", scope: "#/properties/info/properties/hardware_version" },
        { type: "Control", label: "Firmware Version", scope: "#/properties/info/properties/firmware_version" },
        { type: "Control", label: "API Version", scope: "#/properties/info/properties/api_version" },
        { type: "Control", label: "Up Time", scope: "#/properties/info/properties/up_time" },
        { type: "Control", label: "Boot Count", scope: "#/properties/info/properties/boot_count" },
        { type: "Control", label: "Restart Reason", scope: "#/properties/info/properties/restart_reason" },
        { type: "Control", label: "AP RSSI", scope: "#/properties/info/properties/ap_rssi" },
        { type: "Control", label: "MAC Address", scope: "#/properties/info/properties/mac_address" },
        { type: "Control", label: "IP Address", scope: "#/properties/info/properties/ip_address" },
        { type: "Control", label: "Gateway IP", scope: "#/properties/info/properties/gateway_ip" },
        { type: "Control", label: "Subnet Mask", scope: "#/properties/info/properties/subnet_mask" },
        { type: "Control", label: "Main DNS", scope: "#/properties/info/properties/main_dns" },
        { type: "Control", label: "Backup DNS", scope: "#/properties/info/properties/backup_dns" },
        { type: "Control", label: "Client ID", scope: "#/properties/info/properties/mqtt_client_id" },
        { type: "Control", label: "Telemetry Topic", scope: "#/properties/info/properties/mqtt_tele_topic" },
        { type: "Control", label: "Sub Topic", scope: "#/properties/info/properties/mqtt_sub_topic" },
        { type: "Control", label: "Pub Topic", scope: "#/properties/info/properties/mqtt_pub_topic" },
        { type: "Control", label: "Pub Topic 1", scope: "#/properties/info/properties/mqtt_pub_topic1" },
        { type: "Control", label: "Pub Topic 2", scope: "#/properties/info/properties/mqtt_pub_topic2" },
        { type: "Control", label: "Pub Topic 3", scope: "#/properties/info/properties/mqtt_pub_topic3" },
        { type: "Control", label: "HTTP API Token", scope: "#/properties/info/properties/http_api_token" }
      ]
    },
    {
      title: "System",
      type: "VerticalLayout",
      elements: [
        { type: "Control", label: "Restart", scope: "#/properties/system/properties/restart" },
        { type: "Control", label: "Reset", scope: "#/properties/system/properties/reset" }
      ]
    }
];

const data = {
  status: {
    device_id: "3B9118",
    date_time: "2026-11-10T16:38:47"
  },
  config: {
    wifi_ssid: "",
    wifi_password: "",
    wifi_bssid: "",
    wifi_dhcp: true,
    wifi_static_ip: "",
    wifi_gateway_ip: "",
    wifi_sub_mask: "",
    wifi_main_dns: "",
    wifi_auto_prof: false,
    wifi_max_reconnects: "8",
    wifi_enable: true,
    general_project_name: "HA",
    general_group_name: "WGR2",
    general_tele_period: "300",
    general_ntp_server: "",
    general_dns_server: "",
    general_physical_operation: true,
    general_restore_state: true,
    general_webui_username: "",
    general_webui_password: "",
    general_allow_api_token: false,
    general_enable_light_report: false,
    general_power_indication: false,
    general_auto_reboot: true,
    mqtt_broker_address: "",
    mqtt_broker_port: "",
    mqtt_username: "",
    mqtt_password: "",
    mqtt_version_5: false,
    mqtt_clean_session: true,
    mqtt_auto_topic_generation: true,
    mqtt_tele_topic: "v3/sub/HA/WGR2/3B9118",
    tcp_server_address: "",
    tcp_server_port: "",
    ntp_server_address: "pool.ntp.org",
    ntp_server_port: "123",
    wifi_scan: 0,
    wifi_connect: 0
  },
  info: {
    device_id: "3B9118",
    product_name: "HA",
    model_name: "WGR2-002k",
    hardware_version: "0V23",
    firmware_version: "v2.38.55.14370",
    api_version: "v3.0",
    up_time: "0T00:04:44",
    boot_count: "1",
    restart_reason: "Software",
    ap_rssi: "----",
    mac_address: "68:ee:8f:3b:91:18",
    ip_address: "255.255.255.255",
    gateway_ip: "255.255.255.255",
    subnet_mask: "255.255.255.255",
    main_dns: "255.255.255.255",
    backup_dns: "255.255.255.255",
    mqtt_client_id: "WGR2_3B9118",
    mqtt_tele_topic: "v3/sub/HA/WGR2/3B9118",
    mqtt_sub_topic: "v3/sub/HA/WGR2/3B9118",
    mqtt_pub_topic: "v3/pub/HA/WGR2/3B9118",
    mqtt_pub_topic1: "v3/pub/HA/WGR2/all",
    mqtt_pub_topic2: "v3/pub/HA/all",
    mqtt_pub_topic3: "v3/pub/all",
    http_api_token: "",
    network_interfaces: [
      {
        name: "ap03",
        up: true,
        link_up: true,
        ip: "192.168.4.1",
        netmask: "255.255.255.0",
        gw: "192.168.4.1",
        mac: "68:ee:8f:3b:91:19",
        ip_alloc: "dhcps",
        dns1: "192.168.4.1",
        dns2: "0.0.0.0"
      },
      {
        name: "st01",
        up: false,
        link_up: false,
        ip: "0.0.0.0",
        netmask: "0.0.0.0",
        gw: "0.0.0.0",
        mac: "68:ee:8f:3b:91:18",
        ip_alloc: "static",
        dns1: "0.0.0.0",
        dns2: "0.0.0.0"
      }
    ]
  },
  system: {
    restart: 0,
    reset: 0
  }
};

