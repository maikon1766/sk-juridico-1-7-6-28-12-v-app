#!/data/data/com.termux/files/usr/bin/bash
# 📱 Abre o Mini SK pelo Termux (igual PWA, mas sem instalar nada) — com o terminal já ligado.
# Rode:  bash ~/storage/downloads/Mini-SK-JS-28-12-C/abrir-pelo-termux.sh
cd "$(dirname "$0")" || exit 1
command -v python >/dev/null || pkg install -y python
command -v ttyd   >/dev/null || pkg install -y ttyd
pkill -f "ttyd -W -i 127.0.0.1 -p 7681" 2>/dev/null
ttyd -W -i 127.0.0.1 -p 7681 bash >/dev/null 2>&1 &
echo ""
echo "✅ Mini SK no ar:  http://127.0.0.1:8080"
echo "   (o 📱 Termux do Mini SK já pode Conectar — ws://127.0.0.1:7681/ws)"
echo "   Para desligar: Ctrl+C aqui."
echo ""
termux-open-url http://127.0.0.1:8080 2>/dev/null || true
python -m http.server 8080 --bind 127.0.0.1
