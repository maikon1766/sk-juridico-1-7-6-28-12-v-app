#!/usr/bin/env bash
# 🎨 Põe o DESENHO DO JURÍDICO como ícone do APK (no lugar do ícone padrão do Capacitor).
# O GitHub roda isto depois do "npx cap add android". Se algo falhar, o APK sai com o ícone antigo (não quebra nada).
ICONE="${1:-client/public/icon-512.png}"
RES="${2:-android/app/src/main/res}"
[ -f "$ICONE" ] || { echo "⚠ Não achei o desenho $ICONE — fica o ícone padrão."; exit 0; }
[ -d "$RES" ] || { echo "⚠ Não achei $RES — fica o ícone padrão."; exit 0; }
CONV=""; command -v magick >/dev/null && CONV="magick"; [ -z "$CONV" ] && command -v convert >/dev/null && CONV="convert"
if [ -z "$CONV" ]; then sudo apt-get install -y -qq imagemagick >/dev/null 2>&1 || true; command -v convert >/dev/null && CONV="convert"; fi
n=0
for par in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  d="${par%%:*}"; r="${par#*:}"; t="${r%%:*}"; f="${r#*:}"; pasta="$RES/mipmap-$d"; mkdir -p "$pasta"
  if [ -n "$CONV" ]; then
    $CONV "$ICONE" -resize "${t}x${t}" "$pasta/ic_launcher.png" && $CONV "$ICONE" -resize "${t}x${t}" "$pasta/ic_launcher_round.png" \
      && $CONV "$ICONE" -resize "${f}x${f}" "$pasta/ic_launcher_foreground.png" && n=$((n+1))
  else
    cp "$ICONE" "$pasta/ic_launcher.png"; cp "$ICONE" "$pasta/ic_launcher_round.png"; cp "$ICONE" "$pasta/ic_launcher_foreground.png"; n=$((n+1))
  fi
done
# o ícone "adaptável" do Capacitor (o desenho padrão azul) sai: o Android passa a usar o seu desenho
rm -f "$RES/mipmap-anydpi-v26/ic_launcher.xml" "$RES/mipmap-anydpi-v26/ic_launcher_round.xml"
echo "🎨 Ícone do APK trocado pelo desenho do jurídico em $n tamanhos ($( [ -n "$CONV" ] && echo redimensionado || echo copiado ))."
exit 0
