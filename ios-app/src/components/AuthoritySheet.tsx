import React from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors, Radii } from '../theme/tokens';
import { PrimarySource } from '../types/api';

interface AuthoritySheetProps {
  visible: boolean;
  citations: PrimarySource[];
  onClose: () => void;
}

export const AuthoritySheet: React.FC<AuthoritySheetProps> = ({
  visible,
  citations,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>🛡 权威科学依据</Text>
              <Text style={styles.sub}>所有建议均源自国际猫科指南或同行评审研究</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {citations.map((src) => {
              const isA = src.evidence_level === 'A';
              return (
                <View key={src.source_id} style={styles.citeCard}>
                  <View style={styles.rowTop}>
                    <View
                      style={[
                        styles.lvlTag,
                        { backgroundColor: isA ? Colors.trustSoft : Colors.successSoft },
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.lvlText,
                          { color: isA ? Colors.trust : Colors.success },
                        ]}
                      >
                        {isA ? '国际权威指南' : '同行评审论文'}
                      </Text>
                    </View>
                    <Text style={styles.meta} numberOfLines={1}>
                      {src.year} · {src.organization_or_journal}
                    </Text>
                  </View>
                  <Text style={styles.citeTitle}>{src.title}</Text>
                  <Text style={styles.finding}>{src.key_finding_zh}</Text>
                  <TouchableOpacity onPress={() => Linking.openURL(src.url)} activeOpacity={0.7}>
                    <Text style={styles.doiLink}>查看原始文献 DOI: {src.doi} ↗</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(34, 28, 24, 0.45)',
    justifyContent: 'flex-end',
  },
  panel: {
    maxHeight: '78%',
    backgroundColor: Colors.canvas,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#DCD3C8',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.trust,
  },
  sub: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EEE7DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  body: {
    gap: 10,
    paddingBottom: 16,
  },
  citeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.inner,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 13,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  lvlTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    flexShrink: 0,
  },
  lvlText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  meta: {
    fontSize: 11,
    color: Colors.muted,
    flex: 1,
    textAlign: 'right',
  },
  citeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
    lineHeight: 18,
  },
  finding: {
    fontSize: 12.5,
    color: Colors.inkSoft,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 8,
  },
  doiLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.trust,
  },
});
