#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR/mobile"

echo "=========================================================="
echo "      Music App Android APK Derleme Aracı"
echo "=========================================================="
echo ""
echo "Seçenekler:"
echo "1) EAS Cloud Build (Önerilen - Bilgisayarınızda Android Studio / SDK gerektirmez)"
echo "   Komut: npx eas build -p android --profile preview"
echo ""
echo "2) Yerel APK Derleme (Yerel Android SDK & Java kuruluysa):"
echo "   Komut: npx eas build -p android --profile preview --local"
echo ""

read -p "EAS Cloud Build ile APK derlemesi başlatılsın mı? (e/h): " choice
if [[ "$choice" == "e" || "$choice" == "E" ]]; then
    npx eas build -p android --profile preview
else
    echo "İşlem iptal edildi. Dilediğinizde 'mobile' dizininde 'npx eas build -p android --profile preview' komutunu çalıştırabilirsiniz."
fi
