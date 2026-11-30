import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getApiBaseUrl, setApiBaseUrl } from '../services/api';
import { Colors, Radii } from '../theme/tokens';
import { HealthResponse } from '../types/api';

interface ServerModalProps {
  visible: boolean;
  health: HealthResponse | null;
  errorText: string | null;
  onClose: () => void;
  onReconnect: () => void;
}

export const ServerModal: React.FC<ServerModalProps> = ({
  visible,
  health,
  errorText,
  onClose,
  onReconnect,
}) => {
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());

  const handleSave = () => {
    setApiBaseUrl(urlInput);
    onReconnect();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>⚙️ 连接与多模态 AI 设置</Text>
          <Text style={styles.sub}>
            手机与电脑在同一 Wi-Fi 下会自动发现电脑地址；如未自动连上，请填入电脑局域网 IP（端口 18888）。
          </Text>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: health ? Colors.successSoft : Colors.dangerSoft },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: health ? Colors.success : Colors.danger }}>
              {health
                ? `已连接 · ${health.live_multimodal ? `实时多模态 (${health.ai_mode})` : '本地循证模式（配置 .env 可开启真视频识别）'}`
                : `未连接：${errorText || '请检查后端服务'}`}
            </Text>
          </View>

          <Text style={styles.label}>后端服务地址</Text>
          <TextInput
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="http://192.168.x.x:18888"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>保存并重连</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(34, 28, 24, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: 18,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  sub: {
    fontSize: 12.5,
    color: Colors.muted,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  statusPill: {
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: Colors.ink,
    backgroundColor: Colors.surfaceSoft,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: '#F3ECE4',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ink,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.brand,
  },
  saveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
