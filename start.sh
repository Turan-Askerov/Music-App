#!/usr/bin/env bash
set -e

# Proje kök dizinini belirle
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -d "$SCRIPT_DIR/backend" ] && [ -d "$SCRIPT_DIR/mobile" ]; then
    PROJECT_ROOT="$SCRIPT_DIR"
elif [ -d "$SCRIPT_DIR/../backend" ] && [ -d "$SCRIPT_DIR/../mobile" ]; then
    PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
else
    echo "[X] Hata: Proje dizini (backend ve mobile klasörleri) bulunamadı!"
    exit 1
fi

# Parametre kontrolü
MODE="all"
EXPO_ARGS=()

for arg in "$@"; do
    case "$arg" in
        --backend-only|--backend|-b)
            MODE="backend"
            ;;
        --mobile-only|--mobile|-m)
            MODE="mobile"
            ;;
        --web-only|--web|-w)
            MODE="web"
            ;;
        --no-web)
            MODE="no-web"
            ;;
        --no-mobile)
            MODE="no-mobile"
            ;;
        *)
            EXPO_ARGS+=("$arg")
            ;;
    esac
done

BACKEND_PID=""
WEB_PID=""

# Temiz çıkış fonksiyonu (Ctrl+C basıldığında veya script bittiğinde çalışır)
cleanup() {
    trap - SIGINT SIGTERM EXIT
    echo ""
    echo "==============================================="
    echo "[*] Kapatılıyor, servisler sonlandırılıyor..."
    if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
        echo "[*] FastAPI Backend durduruluyor (PID: $BACKEND_PID)..."
        pkill -P "$BACKEND_PID" 2>/dev/null || true
        kill -TERM "$BACKEND_PID" 2>/dev/null || true
    fi
    if [ -n "$WEB_PID" ] && kill -0 "$WEB_PID" 2>/dev/null; then
        echo "[*] Web Prototipi durduruluyor (PID: $WEB_PID)..."
        pkill -P "$WEB_PID" 2>/dev/null || true
        kill -TERM "$WEB_PID" 2>/dev/null || true
    fi
    wait "$BACKEND_PID" 2>/dev/null || true
    wait "$WEB_PID" 2>/dev/null || true
    echo "[*] Tüm servisler durduruldu."
    echo "==============================================="
}

# Backend ortam kontrolü
setup_backend() {
    cd "$PROJECT_ROOT/backend"
    if [ ! -d "venv" ]; then
        echo "[!] Backend virtualenv bulunamadı, oluşturuluyor..."
        python3 -m venv venv
        ./venv/bin/pip install --upgrade pip
        ./venv/bin/pip install -r requirements.txt
    fi
}

# Mobil ortam kontrolü
setup_mobile() {
    cd "$PROJECT_ROOT/mobile"
    if [ ! -d "node_modules" ]; then
        echo "[!] Mobil bağımlılıklar (node_modules) bulunamadı, kuruluyor..."
        npm install
    fi
}

# Web prototip ortam kontrolü
setup_web() {
    cd "$PROJECT_ROOT/web-prototype"
    if [ ! -d "node_modules" ]; then
        echo "[!] Web prototip bağımlılıkları (node_modules) bulunamadı, kuruluyor..."
        npm install
    fi
}

# Port kontrolü ve otomatik temizlik
# (NOT: 8000 ve 8081 diğer projenize ait olduğu için bu script onlara ASLA dokunmaz)
cleanup_port() {
    local port=$1
    if command -v lsof >/dev/null 2>&1; then
        local pids
        pids=$(lsof -ti :"$port" 2>/dev/null || true)
        if [ -n "$pids" ]; then
            echo "[*] Port $port üzerinde eski bir süreç bulundu, temizleniyor..."
            for pid in $pids; do
                kill -TERM "$pid" 2>/dev/null || true
            done
            sleep 0.4
            pids=$(lsof -ti :"$port" 2>/dev/null || true)
            if [ -n "$pids" ]; then
                kill -9 $pids 2>/dev/null || true
            fi
        fi
    fi
}

check_and_free_ports() {
    case "$MODE" in
        backend)
            cleanup_port 8001
            ;;
        web)
            cleanup_port 8080
            ;;
        mobile)
            cleanup_port 8082
            ;;
        no-mobile)
            cleanup_port 8001
            cleanup_port 8080
            ;;
        no-web)
            cleanup_port 8001
            cleanup_port 8082
            ;;
        all)
            cleanup_port 8001
            cleanup_port 8080
            cleanup_port 8082
            ;;
    esac
}

# Aktif yerel ağ (LAN) IP adresini bul (Docker bridge 172.17.x.x hariç)
get_lan_ip() {
    local ip=""
    if command -v ip >/dev/null 2>&1; then
        ip=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") {print $(i+1); exit}}' || true)
    fi
    if [ -z "$ip" ] && command -v hostname >/dev/null 2>&1; then
        ip=$(hostname -I 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | grep -v '^172\.17\.' | head -n1 || true)
    fi
    echo "$ip"
}

LAN_IP="$(get_lan_ip)"

# Sadece Backend modu
if [ "$MODE" = "backend" ]; then
    check_and_free_ports
    setup_backend
    echo "[*] Yalnızca FastAPI Backend başlatılıyor (Port 8001)..."
    echo "[*] API Dokümantasyonu : http://localhost:8001/docs"
    if [ -n "$LAN_IP" ]; then
        echo "[*] Telefon Bağlantısı : http://${LAN_IP}:8001"
    fi
    cd "$PROJECT_ROOT/backend"
    exec ./venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
fi

# Sadece Web modu (Hızlı Bakış - 8080)
if [ "$MODE" = "web" ]; then
    check_and_free_ports
    setup_web
    echo "[*] Yalnızca Web Arayüz Prototipi başlatılıyor (Port 8080)..."
    echo "[*] Web Adresi: http://localhost:8080"
    cd "$PROJECT_ROOT/web-prototype"
    exec npm run dev
fi

# Sadece Mobil modu
if [ "$MODE" = "mobile" ]; then
    check_and_free_ports
    setup_mobile
    echo "[*] Yalnızca Expo Mobil Uygulaması başlatılıyor (Port 8082)..."
    cd "$PROJECT_ROOT/mobile"
    exec npx expo start --port 8082 "${EXPO_ARGS[@]}"
fi

# Sadece Backend + Web modu (Mobil olmadan)
if [ "$MODE" = "no-mobile" ]; then
    trap cleanup SIGINT SIGTERM EXIT
    check_and_free_ports
    setup_backend
    setup_web

    echo "==============================================="
    echo "🎵 Music App: Backend + Web Başlatılıyor"
    echo "==============================================="
    echo "[1/2] FastAPI Backend başlatılıyor (http://localhost:8001)..."
    if [ -n "$LAN_IP" ]; then
        echo "      Telefon (LAN)      : http://${LAN_IP}:8001"
    fi
    cd "$PROJECT_ROOT/backend"
    ./venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload &
    BACKEND_PID=$!
    sleep 1

    echo ""
    echo "[2/2] Web Arayüzü başlatılıyor (http://localhost:8080)..."
    echo "      Durdurmak için: Ctrl + C"
    echo "==============================================="
    cd "$PROJECT_ROOT/web-prototype"
    npm run dev
    exit 0
fi

# Birlikte Çalıştırma Modu (Varsayılan: Backend + Web + Mobil)
trap cleanup SIGINT SIGTERM EXIT

check_and_free_ports
setup_backend
if [ "$MODE" != "no-web" ]; then
    setup_web
fi
setup_mobile

echo "==============================================="
echo "🎵 Music App: Tam Sistem Başlatılıyor"
echo "==============================================="
echo "[1/3] FastAPI Backend başlatılıyor..."
echo "      Backend API        : http://localhost:8001"
echo "      API Dokümantasyonu : http://localhost:8001/docs"
if [ -n "$LAN_IP" ]; then
    echo "      Telefon (LAN)      : http://${LAN_IP}:8001"
fi

cd "$PROJECT_ROOT/backend"
./venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload &
BACKEND_PID=$!
sleep 1

if [ "$MODE" != "no-web" ]; then
    echo ""
    echo "[2/3] Web Arayüzü (Hızlı Bakış) başlatılıyor..."
    echo "      Web Localhost      : http://localhost:8080"
    cd "$PROJECT_ROOT/web-prototype"
    npm run dev &
    WEB_PID=$!
    sleep 1
fi

echo ""
echo "[3/3] Expo Mobil Uygulaması başlatılıyor..."
echo "      Expo Port          : 8082"
echo "      Kısayollar         : [a] Android, [r] Reload, [c] QR Kod"
echo "      Durdurmak için     : Ctrl + C"
echo "==============================================="
echo ""

cd "$PROJECT_ROOT/mobile"
npx expo start --port 8082 "${EXPO_ARGS[@]}"
