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
      type: "form-aligned-1-2", 
      elements: [
        { label: "Device ID", bind: "status.device_id" },
        { label: "Date time", bind: "status.date_time" },
        {
          type: "horizontal",
          label: "ir1",
          elements: [
            { type: "button", title: "erase" },
            { type: "button", title: "learn" },
            { type: "button", title: "send" }
          ],
        }
      ]
    },
    {
      title: "Config",
      type: "form-aligned-1-1",
      url: "/api/v3",
      method: "POST",
      elements: [
        {
          title: "WiFi",
          type: "accordion",
          elements: [
            { label: "SSID", bind: "config.wifi_ssid" },
            { label: "Password", bind: "config.wifi_password" },
            { label: "BSSID", bind: "config.wifi_bssid" },
            { label: "Auto Profile", bind: "config.wifi_auto_prof", type: "switch" },
            { label: "Max Reconnects", bind: "config.wifi_max_reconnects" },
            { label: "Enable WiFi", bind: "config.wifi_enable", type: "switch" },
            { label: "DHCP", bind: "config.wifi_dhcp", type: "switch" },
            { label: "Static IP", bind: "config.wifi_static_ip", hide: { if: "config.wifi_dhcp", eq: true } },
            { label: "Gateway", bind: "config.wifi_gateway_ip", hide: { if: "config.wifi_dhcp", eq: true } },
            { label: "Subnet", bind: "config.wifi_sub_mask", hide: { if: "config.wifi_dhcp", eq: true } },
            { label: "Main DNS", bind: "config.wifi_main_dns", hide: { if: "config.wifi_dhcp", eq: true } }
          ]
        },
        {
          title: "General",
          type: "accordion",
          elements: [
            { label: "Project", bind: "config.general_project_name" },
            { label: "Group", bind: "config.general_group_name" },
            { label: "Telemetry Period", bind: "config.general_tele_period" },
            { label: "NTP Server", bind: "config.general_ntp_server" },
            { label: "DNS Server", bind: "config.general_dns_server" },
            { label: "Physical Operation", bind: "config.general_physical_operation", type: "switch" },
            { label: "Restore State", bind: "config.general_restore_state", type: "switch" },
            { label: "Web UI Username", bind: "config.general_webui_username" },
            { label: "Web UI Password", bind: "config.general_webui_password" },
            { label: "Allow API Token", bind: "config.general_allow_api_token", type: "switch" },
            { label: "Enable Light Report", bind: "config.general_enable_light_report", type: "switch" },
            { label: "Power Indication", bind: "config.general_power_indication", type: "switch" },
            { label: "Auto Reboot", bind: "config.general_auto_reboot", type: "switch" }
          ]
        },
        {
          title: "MQTT",
          type: "accordion",
          elements: [
            { label: "Broker", bind: "config.mqtt_broker_address" },
            { label: "Port", bind: "config.mqtt_broker_port" },
            { label: "Username", bind: "config.mqtt_username" },
            { label: "Password", bind: "config.mqtt_password" },
            { label: "Version 5", bind: "config.mqtt_version_5", type: "switch" },
            { label: "Clean Session", bind: "config.mqtt_clean_session", type: "switch" },
            { label: "Auto Topic", bind: "config.mqtt_auto_topic_generation", type: "switch" },
            { label: "Telemetry Topic", bind: "config.mqtt_tele_topic" }
          ]
        },
        {
          title: "TCP / NTP",
          type: "accordion",
          elements: [
            { label: "TCP Server Address", bind: "config.tcp_server_address" },
            { label: "TCP Server Port", bind: "config.tcp_server_port" },
            { label: "NTP Server Address", bind: "config.ntp_server_address" },
            { label: "NTP Server Port", bind: "config.ntp_server_port" },
            { label: "WiFi Scan", bind: "config.wifi_scan" },
            { label: "WiFi Connect", bind: "config.wifi_connect" }
          ]
        },
        { type: "button", title: "Save"}
      ]
    },
    {
      title: "Info",
      type: "form-aligned-1-1",
      elements: [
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
        { label: "MAC Address", bind: "info.mac_address" },
        { label: "IP Address", bind: "info.ip_address" },
        { label: "Gateway IP", bind: "info.gateway_ip" },
        { label: "Subnet Mask", bind: "info.subnet_mask" },
        { label: "Main DNS", bind: "info.main_dns" },
        { label: "Backup DNS", bind: "info.backup_dns" },
        { label: "Client ID", bind: "info.mqtt_client_id" },
        { label: "Telemetry Topic", bind: "info.mqtt_tele_topic" },
        { label: "Sub Topic", bind: "info.mqtt_sub_topic" },
        { label: "Pub Topic", bind: "info.mqtt_pub_topic" },
        { label: "Pub Topic 1", bind: "info.mqtt_pub_topic1" },
        { label: "Pub Topic 2", bind: "info.mqtt_pub_topic2" },
        { label: "Pub Topic 3", bind: "info.mqtt_pub_topic3" },
        { label: "HTTP API Token", bind: "info.http_api_token" }
      ]
    },
    {
      title: "System",
      type: "form-aligned-1-2",
      elements: [
        { label: "Restart", bind: "system.restart" },
        { label: "Reset", bind: "system.reset" }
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

