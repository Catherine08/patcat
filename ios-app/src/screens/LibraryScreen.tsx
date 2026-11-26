import React from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors, Radii, Spacing, TopicPalettes } from '../theme/tokens';
import {
  CatProfile,
  MethodologyCard,
  PrimarySource,
  TimelineEvent,
} from '../types/api';

interface LibraryScreenProps {
  cat: CatProfile;
  cards: MethodologyCard[];
  sources: PrimarySource[];
  timeline: TimelineEvent[];
  onPickTopic: (card: MethodologyCard) => void;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  } catch {
    return '刚刚';
  }
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  cat,
  cards,
  sources,
  timeline,
  onPickTopic,
}) => {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* 6 P0 Visual Topic Cards */}
      <View style={styles.card}>
        <Text style={styles.title}>✨ 科学养猫主题宝典</Text>
        <Text style={styles.sub}>新手前 90 天最高频问题，点一下直接看方案</Text>

        <View style={styles.topicGrid}>
          {cards.map((c, idx) => {
            const pal = TopicPalettes[idx % TopicPalettes.length];
            return (
              <TouchableOpacity
                key={c.card_id}
                style={[styles.topicTile, { backgroundColor: pal.bg }]}
                activeOpacity={0.82}
                onPress={() => onPickTopic(c)}
              >
                <Text style={styles.topicEmoji}>{c.emoji}</Text>
                <View>
                  <Text style={[styles.topicName, { color: pal.fg }]}>{c.title_zh}</Text>
                  <Text style={[styles.topicMeta, { color: pal.fg }]}>
                    {c.expected_timeline_zh} · {c.steps.length}步
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Painless Auto-Logged Growth Timeline (CP-04) */}
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>🌱 {cat.name}的无痛成长记录</Text>
            <Text style={styles.sub}>无需手动填表，每次提问与打卡自动沉淀</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{timeline.length} 条</Text>
          </View>
        </View>

        {timeline.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              去「问管家」提问一次，或在「练一练」完成打卡，这里就会自动记录{cat.name}的成长足迹啦～
            </Text>
          </View>
        ) : (
          <View style={styles.timelineList}>
            {timeline.slice(0, 8).map((ev) => (
              <View key={ev.event_id} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={{ flex: 1 }}>
                  <View style={styles.timelineHead}>
                    <Text numberOfLines={1} style={styles.timelineTitle}>
                      {ev.title_zh}
                    </Text>
                    <Text style={styles.timelineTime}>{formatTime(ev.created_at)}</Text>
                  </View>
                  <Text numberOfLines={2} style={styles.timelineSummary}>
                    {ev.summary_zh}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Authoritative Research Shelf */}
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>🛡 权威一手文献书架</Text>
            <Text style={styles.sub}>过滤二手伪科学，每篇均可直达原文核验</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{sources.length} 篇</Text>
          </View>
        </View>

        <View style={styles.sourceList}>
          {sources.map((src) => {
            const isA = src.evidence_level === 'A';
            return (
              <TouchableOpacity
                key={src.source_id}
                style={styles.sourceRow}
                activeOpacity={0.75}
                onPress={() => Linking.openURL(src.url)}
              >
                <View style={styles.sourceTop}>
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
                  <Text style={styles.sourceYear}>{src.year} · 原文 ↗</Text>
                </View>
                <Text style={styles.sourceTitle}>{src.title}</Text>
                <Text numberOfLines={2} style={styles.sourceFinding}>
                  {src.key_finding_zh}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.pageX,
    paddingTop: 4,
    paddingBottom: 28,
    gap: Spacing.cardGap,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Spacing.cardPad,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  sub: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
    marginBottom: 10,
  },
  countPill: {
    backgroundColor: Colors.trustSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  countPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.trust,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  topicTile: {
    width: '48%',
    borderRadius: 18,
    padding: 14,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  topicEmoji: {
    fontSize: 25,
  },
  topicName: {
    fontSize: 13.5,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 8,
  },
  topicMeta: {
    fontSize: 11,
    opacity: 0.78,
    marginTop: 3,
  },
  emptyBox: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radii.tile,
    padding: 14,
  },
  emptyText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.muted,
  },
  timelineList: {
    gap: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FAF8F4',
    borderRadius: Radii.tile,
    padding: 11,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.brand,
    marginTop: 5,
  },
  timelineHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  timelineTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  timelineTime: {
    fontSize: 11,
    color: Colors.muted,
  },
  timelineSummary: {
    fontSize: 12,
    color: Colors.muted,
    lineHeight: 17,
    marginTop: 3,
  },
  sourceList: {
    gap: 8,
  },
  sourceRow: {
    backgroundColor: '#FAF8F4',
    borderRadius: Radii.tile,
    borderWidth: 1,
    borderColor: Colors.line,
    padding: 12,
  },
  sourceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  lvlTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  lvlText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  sourceYear: {
    fontSize: 11,
    color: Colors.trust,
    fontWeight: '700',
  },
  sourceTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ink,
    lineHeight: 18,
  },
  sourceFinding: {
    fontSize: 11.5,
    color: Colors.muted,
    lineHeight: 17,
    marginTop: 4,
  },
});
