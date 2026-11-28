import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  getServerUrl,
  setServerUrl,
  checkServerHealth,
  getDetectedExpoBackendUrl,
} from "../services/api";

interface ServerSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const ServerSettingsModal: React.FC<ServerSettingsModalProps> = ({
  visible,
  onClose,
  onSaved,
}) => {
  const [urlInput, setUrlInput] = useState("");
  const [detectedUrl, setDetectedUrl] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; activeDb?: string } | null>(null);

  useEffect(() => {
    if (visible) {
      setDetectedUrl(getDetectedExpoBackendUrl());
      getServerUrl().then(url => {
        setUrlInput(url);
        setTestResult(null);
      });
    }
  }, [visible]);

  const handleUseDetected = async () => {
    if (!detectedUrl) return;
    setUrlInput(detectedUrl);
    setTesting(true);
    setTestResult(null);
    try {
      await setServerUrl(detectedUrl);
      const res = await checkServerHealth();
      setTestResult(res);
    } catch (e: any) {
      setTestResult({ ok: false, message: e.message });
    } finally {
      setTesting(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      await setServerUrl(urlInput);
      const res = await checkServerHealth();
      setTestResult(res);
    } catch (e: any) {
      setTestResult({ ok: false, message: e.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    await setServerUrl(urlInput);
    onSaved();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Sunucu & Veritabanı Ayarları</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#AAAAAA" />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Backend API Adresi</Text>
          <Text style={styles.helperText}>
            Bilgisayarınızın yerel IP adresi veya bulut sunucu URL'inizi girin (Örn: http://192.168.1.35:8001)
          </Text>

          <TextInput
            style={styles.input}
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="http://192.168.1.X:8001"
            placeholderTextColor="#666666"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {detectedUrl && (
            <TouchableOpacity style={styles.detectedBox} onPress={handleUseDetected}>
              <Ionicons name="flash" size={16} color="#22C55E" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.detectedTitle}>Algılanan Bilgisayar (Expo)</Text>
                <Text style={styles.detectedUrl}>{detectedUrl}</Text>
              </View>
              <Text style={styles.detectedAction}>Kullan</Text>
            </TouchableOpacity>
          )}

          {testResult && (
            <View style={[styles.resultBox, testResult.ok ? styles.successBox : styles.errorBox]}>
              <Ionicons
                name={testResult.ok ? "checkmark-circle" : "alert-circle"}
                size={20}
                color={testResult.ok ? "#4CAF50" : "#F44336"}
              />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <Text style={styles.resultText}>{testResult.message}</Text>
                {testResult.activeDb && (
                  <Text style={styles.dbInfoText}>
                    Aktif Veritabanı: <Text style={{ fontWeight: "bold", color: "#FFFFFF" }}>{testResult.activeDb.toUpperCase()}</Text>
                  </Text>
                )}
              </View>
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.testButton}
              onPress={handleTest}
              disabled={testing}
            >
              {testing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.testButtonText}>Bağlantıyı Test Et</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Kaydet</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#1C1C1C",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#333333",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  helperText: {
    color: "#888888",
    fontSize: 12,
    marginBottom: 12,
    lineHeight: 16,
  },
  input: {
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: "#333333",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#FFFFFF",
    fontSize: 14,
    marginBottom: 12,
  },
  detectedBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.35)",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  detectedTitle: {
    color: "#22C55E",
    fontSize: 11,
    fontWeight: "700",
  },
  detectedUrl: {
    color: "#FFFFFF",
    fontSize: 13,
    marginTop: 1,
  },
  detectedAction: {
    color: "#22C55E",
    fontSize: 12,
    fontWeight: "700",
    marginLeft: 8,
  },
  resultBox: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
  },
  successBox: {
    backgroundColor: "rgba(76, 175, 80, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(76, 175, 80, 0.4)",
  },
  errorBox: {
    backgroundColor: "rgba(244, 67, 54, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(244, 67, 54, 0.4)",
  },
  resultText: {
    color: "#FFFFFF",
    fontSize: 13,
  },
  dbInfoText: {
    color: "#BBBBBB",
    fontSize: 12,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  testButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#333333",
    alignItems: "center",
    justifyContent: "center",
  },
  testButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#FF0A3D",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
