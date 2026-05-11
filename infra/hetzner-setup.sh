#!/bin/bash
# ============================================================
# Hetzner VPS Setup Script — Coolify + Firewall
# Einmalig auf dem frischen Ubuntu 22.04 Server ausführen:
#   curl -fsSL https://raw.githubusercontent.com/DEIN_REPO/main/infra/hetzner-setup.sh | bash
# ============================================================

set -e

echo "══════════════════════════════════════════════"
echo "  RestaurantOS — Hetzner Server Setup"
echo "══════════════════════════════════════════════"

# ── 1. System aktualisieren ───────────────────────────────────
echo ""
echo "▶ System aktualisieren..."
apt-get update -y && apt-get upgrade -y

# ── 2. Notwendige Pakete installieren ────────────────────────
echo ""
echo "▶ Pakete installieren..."
apt-get install -y \
  curl \
  wget \
  git \
  ufw \
  fail2ban \
  unattended-upgrades

# ── 3. Firewall konfigurieren (UFW) ──────────────────────────
echo ""
echo "▶ Firewall konfigurieren..."
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh        # Port 22
ufw allow http       # Port 80
ufw allow https      # Port 443
ufw allow 8000/tcp   # Coolify UI
# Supabase Ports nur intern — kein direkter externer Zugriff nötig
# (Coolify Reverse Proxy übernimmt das)
ufw --force enable
echo "✅ Firewall aktiv"

# ── 4. Fail2Ban aktivieren (SSH-Schutz) ──────────────────────
echo ""
echo "▶ Fail2Ban aktivieren..."
systemctl enable fail2ban
systemctl start fail2ban
echo "✅ Fail2Ban aktiv"

# ── 5. Automatische Sicherheitsupdates ───────────────────────
echo ""
echo "▶ Automatische Sicherheitsupdates konfigurieren..."
cat > /etc/apt/apt.conf.d/20auto-upgrades << 'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
echo "✅ Automatische Updates aktiv"

# ── 6. Docker installieren ────────────────────────────────────
echo ""
echo "▶ Docker installieren..."
if ! command -v docker &> /dev/null; then
  curl -fsSL https://get.docker.com | sh
  systemctl enable docker
  systemctl start docker
  echo "✅ Docker installiert"
else
  echo "✅ Docker bereits installiert"
fi

# ── 7. Coolify installieren ───────────────────────────────────
echo ""
echo "▶ Coolify installieren..."
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
echo "✅ Coolify installiert"

# ── 8. Swap einrichten (wichtig für Supabase mit wenig RAM) ──
echo ""
echo "▶ 2GB Swap einrichten..."
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "✅ 2GB Swap aktiv"
else
  echo "✅ Swap bereits vorhanden"
fi

# ── Fertig ────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════"
echo "  ✅ Setup abgeschlossen!"
echo "══════════════════════════════════════════════"
echo ""
echo "Nächste Schritte:"
echo "  1. Coolify UI: http://$(curl -s ifconfig.me):8000"
echo "  2. Domain auf diese IP zeigen lassen"
echo "  3. In Coolify: Supabase Stack deployen"
echo "  4. In Coolify: Frontend deployen"
echo "  5. supabase-setup.sql im Supabase Studio ausführen"
echo ""
echo "Server IP: $(curl -s ifconfig.me)"
