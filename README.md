# HomeLab Card

A Lovelace card for Home Assistant that shows a Proxmox homelab on one page:
node health, ZFS pools and storages, every VM/LXC with its containers and services
(status from Uptime Kuma), plus power usage and cost.

The card has no visual editor. It only reads entities that you list in its YAML config.
UI text and number formats are in German.

The layout follows the browser window width: one page above 1200 px, a topology list with
a detail pane on tablets (601-1200 px), and four tabs with a bottom bar on phones (up to 600 px).

## Requirements

- A Proxmox VE integration for node, guest and storage sensors
- [Uptime Kuma integration](https://www.home-assistant.io/integrations/uptime_kuma/) for service and container status
- Optional: a power sensor (W) and an energy sensor (kWh or Wh, with long-term statistics)

## Installation (HACS)

1. HACS -> three-dot menu -> **Custom repositories**
2. Add this repository's URL, type **Dashboard**
3. Search for **HomeLab Card**, download it and reload the browser

HACS registers the dashboard resource itself.

## Manual installation

Copy `dist/homelab-card.js` to `/config/www/`. Then add `/local/homelab-card.js` as a
JavaScript module under Settings -> Dashboards -> Resources.

## Configuration

The card works best in a view of type `panel`. All values are entity IDs unless noted.

```yaml
type: custom:homelab-card
price: 0.32                      # EUR per kWh (default 0.32)
node:
  name: homelab                  # text
  ip: 192.168.10.10              # text
  status: binary_sensor.node_homelab_status
  version: sensor.node_homelab_version
  cpu: sensor.node_homelab_cpu
  load: sensor.node_homelab_load_average_1_min
  ram: sensor.node_homelab_memory_used_percent
  ram_used: sensor.node_homelab_memory_used
  ram_free: sensor.node_homelab_memory_free
  disk: sensor.node_homelab_disk_used_percent
  io: sensor.node_homelab_io_delay
  start: sensor.node_homelab_last_boot
  failed: sensor.node_homelab_failed_tasks
  power: sensor.homelab_plug_power          # optional
  energy: sensor.homelab_plug_energy        # optional, kWh or Wh
  web:                                       # Kuma monitors shown on the node
    - name: Proxmox
      status: sensor.kuma_proxmox_status
      rt: sensor.kuma_proxmox_response_time
      url: sensor.kuma_proxmox_monitored_url  # null for non-HTTP monitors
pools:
  - name: tank                   # ZFS pool
    kind: ZFS-Pool               # text label
    health: sensor.zfs_tank_health
    pct: sensor.zfs_tank_used_percent
    used: sensor.zfs_tank_used
    total: sensor.zfs_tank_total
  - name: local-lvm              # Proxmox storage
    kind: Proxmox-Storage
    active: binary_sensor.storage_local_lvm_active
    pct: sensor.storage_local_lvm_used_percent
guests:
  - name: docker                 # text
    vmid: 110
    ip: 192.168.10.40
    lxc: false                   # true for containers
    docker: true                 # guest runs Docker containers
    status: binary_sensor.qemu_docker_110_status
    cpu: sensor.qemu_docker_110_cpu
    ram: sensor.qemu_docker_110_memory_used_percent
    disk: sensor.qemu_docker_110_disk_used_percent
    start: sensor.qemu_docker_110_last_boot
    items:
      - kind: container          # one Docker container
        name: vaultwarden
        status: sensor.kuma_vaultwarden_container_status
        web:                     # optional Kuma web monitor, same keys as node.web
          name: Vaultwarden
          status: sensor.kuma_vaultwarden_status
          rt: sensor.kuma_vaultwarden_response_time
          url: sensor.kuma_vaultwarden_monitored_url
      - kind: group              # collapsible group of containers
        name: Immich
        web: null
        children:
          - name: immich-server
            status: sensor.kuma_immich_server_status
          - name: immich-postgres
            status: sensor.kuma_immich_postgres_status
      - kind: service            # a service without container
        name: Pi-hole DNS
        status: sensor.kuma_pihole_dns_status
        web: null
```

The `status` sensors of Uptime Kuma report `up`, `down`, `pending` or `maintenance`.
